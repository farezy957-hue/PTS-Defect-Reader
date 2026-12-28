<?php

namespace App\Http\Controllers;

use App\Models\SubProject;
use App\Models\SubProjectBudgetTransfer;
use App\Support\BudgetSummary;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BudgetSwapController extends Controller
{
    private function rp(float $n): string
    {
        return 'Rp '.number_format(max($n, 0), 0, '.', ',');
    }

    // Swap budget = memindahkan budget dari source of fund lain ke $subProject.
    // Hanya ada dua jalur:
    //  1. Antar jenis: source of fund di project yang SAMA tetapi jenisnya beda (IO <-> Aset <-> Cost Center).
    //  2. Antar project: source of fund di project LAIN.
    // Tipe budget (CAPEX/OPEX) harus sama. Budget sumber berkurang, budget $subProject bertambah sebesar nominal yang sama,
    // jadi total budget tidak berubah. Harga item tidak diubah.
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

                // Satu project: hanya boleh antar jenis yang berbeda (IO <-> Aset, dst), bukan sesama jenis.
                if ($sumber->project_id === $subProject->project_id && $sumber->kind === $subProject->kind) {
                    throw $salah('Dalam satu project, swap hanya antar jenis yang berbeda (misalnya IO dan Aset).');
                }

                $amount = round((float) $row['amount'], 2);
                $sisa = (float) $sumber->budget - BudgetSummary::komitSub($sumber);

                if ($amount > $sisa + 0.005) {
                    throw $salah('Nominal melebihi sisa budget '.$sumber->kind.' '.$sumber->code.' ('.$this->rp($sisa).').');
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