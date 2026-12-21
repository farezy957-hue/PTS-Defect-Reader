<?php

namespace App\Http\Controllers;

use App\Models\PrItem;
use App\Models\PrItemBudgetSwapLine;
use App\Models\SubProject;
use App\Models\SubProjectBudgetTransfer;
use App\Support\BudgetSummary;
use App\Support\BudgetSwap;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class BudgetSwapController extends Controller
{
    private function rp(float $n): string
    {
        return 'Rp '.number_format(max($n, 0), 0, '.', ',');
    }

    // Swap antar item dalam satu source of fund: item yang actual PO-nya lebih murah "dikurangi",
    // item yang butuh dana "ditambah". Total estimasi tetap sama.
    public function item(Request $request, SubProject $subProject)
    {
        $data = $request->validate([
            'lines' => ['required', 'array', 'min:2'],
            'lines.*.item_id' => ['required', 'integer', 'distinct'],
            'lines.*.arah' => ['required', Rule::in(['+', '-'])],
            'lines.*.amount' => ['required', 'numeric', 'gt:0'],
            'note' => ['nullable', 'string', 'max:255'],
        ], [
            'lines.required' => 'Isi nominal pada minimal dua item.',
            'lines.min' => 'Pilih minimal satu item yang diambil dan satu item yang ditambah.',
        ]);

        $lines = collect($data['lines']);
        $diambil = (float) $lines->where('arah', '-')->sum(fn ($l) => (float) $l['amount']);
        $ditambah = (float) $lines->where('arah', '+')->sum(fn ($l) => (float) $l['amount']);

        if ($diambil <= 0 || $ditambah <= 0) {
            throw ValidationException::withMessages(['lines' => 'Pilih minimal satu item yang diambil dan satu item yang ditambah.']);
        }

        if (abs($diambil - $ditambah) > 0.5) {
            throw ValidationException::withMessages([
                'lines' => 'Total yang diambil dan yang ditambahkan harus sama. Diambil '.$this->rp($diambil).', ditambah '.$this->rp($ditambah).'.',
            ]);
        }

        DB::transaction(function () use ($data, $subProject, $request) {
            $sub = SubProject::whereKey($subProject->id)->lockForUpdate()->firstOrFail();
            $rate = (float) ($sub->usd_rate ?: 15500);
            $posisi = BudgetSwap::posisi($sub);
            $komitSebelum = BudgetSummary::komitSub(SubProject::find($sub->id));
            $ref = (string) Str::uuid();

            foreach ($data['lines'] as $i => $l) {
                $salah = fn (string $pesan) => ValidationException::withMessages(["lines.$i.amount" => $pesan]);

                $item = PrItem::whereKey($l['item_id'])
                    ->whereHas('purchaseRequest', fn ($q) => $q->where('sub_project_id', $sub->id))
                    ->lockForUpdate()
                    ->first();
                $p = $item ? ($posisi[$item->id] ?? null) : null;

                if (! $item || ! $p) {
                    throw $salah('Item tidak tersedia. Muat ulang halaman lalu coba lagi.');
                }

                $amount = (float) $l['amount'];

                if ($l['arah'] === '-') {
                    if (! $p['ada_po'] || $amount > $p['hemat'] + 0.5) {
                        throw $salah('Maksimal yang bisa diambil dari item ini '.$this->rp($p['hemat']).' (hemat actual PO).');
                    }
                } elseif ($p['ada_po'] && $amount > $p['boros'] + 0.5) {
                    throw $salah('Maksimal yang bisa ditambahkan ke item ini '.$this->rp($p['boros']).' (kekurangan terhadap actual PO).');
                }

                $qty = (float) $item->qty;
                if ($qty <= 0) {
                    throw $salah('Qty item ini 0, jadi harganya tidak bisa disesuaikan.');
                }

                $kurs = $item->currency === 'USD' ? $rate : 1.0;
                $hargaLama = (float) $item->price;
                $selisih = $amount / $kurs / $qty;
                $hargaBaru = round($l['arah'] === '-' ? $hargaLama - $selisih : $hargaLama + $selisih, 2);
                $hargaBaru = max($hargaBaru, 0.0);

                $item->update(['price' => $hargaBaru]);

                PrItemBudgetSwapLine::create([
                    'swap_ref' => $ref,
                    'sub_project_id' => $sub->id,
                    'pr_item_id' => $item->id,
                    'item_label' => trim(($item->mc ? $item->mc.' ' : '').($item->description ?? '')) ?: 'Item #'.$item->id,
                    'arah' => $l['arah'],
                    'currency' => $item->currency,
                    'amount_idr' => $amount,
                    'price_before' => $hargaLama,
                    'price_after' => $hargaBaru,
                    'note' => $data['note'] ?? null,
                    'taken_by' => $request->user()?->name,
                ]);
            }

            // Menambah item yang belum ber-PO ikut menambah budget terikat. Tolak kalau jadi melebihi budget.
            $komitSesudah = BudgetSummary::komitSub(SubProject::find($sub->id));
            $budget = (float) $sub->budget;

            if ($komitSesudah > $budget + 0.5 && $komitSesudah > $komitSebelum + 0.5) {
                throw ValidationException::withMessages([
                    'lines' => 'Sisa budget '.$this->rp($budget - $komitSebelum).' tidak cukup untuk menambah item yang belum ber-PO. '
                        .'Ambil dari project lain atau tambah anggaran dulu.',
                ]);
            }
        });

        return back();
    }

    // Ambil budget dari source of fund lain (project mana pun, tipe budget sama) ke $subProject.
    // Budget sumber berkurang, budget $subProject bertambah sebesar nominal yang sama.
    public function project(Request $request, SubProject $subProject)
    {
        $data = $request->validate([
            'takes' => ['required', 'array', 'min:1'],
            'takes.*.sub_project_id' => ['required', 'integer', 'distinct'],
            'takes.*.amount' => ['required', 'numeric', 'gt:0'],
            'note' => ['nullable', 'string', 'max:255'],
        ], [
            'takes.required' => 'Isi nominal pada minimal satu source of fund.',
        ]);

        DB::transaction(function () use ($data, $subProject, $request) {
            $total = 0.0;

            foreach ($data['takes'] as $i => $row) {
                $salah = fn (string $pesan) => ValidationException::withMessages(["takes.$i.amount" => $pesan]);

                $sumber = SubProject::whereKey($row['sub_project_id'])
                    ->where('id', '!=', $subProject->id)
                    ->where('budget_type', $subProject->budget_type)
                    ->lockForUpdate()
                    ->first();

                if (! $sumber) {
                    throw $salah('Source of fund tidak tersedia atau beda tipe budget. Muat ulang halaman lalu coba lagi.');
                }

                $amount = round((float) $row['amount'], 2);
                $sisa = (float) $sumber->budget - BudgetSummary::komitSub($sumber);

                if ($amount > $sisa + 0.005) {
                    throw $salah('Nominal melebihi sisa budget '.$sumber->code.' ('.$this->rp($sisa).').');
                }

                $sumber->decrement('budget', $amount);
                $total += $amount;

                SubProjectBudgetTransfer::create([
                    'from_sub_project_id' => $sumber->id,
                    'to_sub_project_id' => $subProject->id,
                    'amount' => $amount,
                    'note' => $data['note'] ?? null,
                    'taken_by' => $request->user()?->name,
                ]);
            }

            $subProject->increment('budget', $total);
        });

        return back();
    }
}