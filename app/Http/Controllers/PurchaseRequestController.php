<?php

namespace App\Http\Controllers;

use App\Models\PrItem;
use App\Models\PurchaseRequest;
use App\Models\SubProject;
use App\Support\BudgetSummary;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class PurchaseRequestController extends Controller
{
    private const TYPES = ['Material (1170)', 'Direct (1171)', 'Service (1174)', 'Asset (1172)'];

    public function store(Request $request, SubProject $subProject)
    {
        $data = $this->validated($request);
        $items = Arr::pull($data, 'items');

        $this->pastikanBudgetCukup($subProject, $this->estimasiItem($items, $subProject));

        $pr = $subProject->purchaseRequests()->create($data);
        $this->syncItems($pr, $items);

        return back();
    }

    // Tambah item tanpa PR: disimpan di PR draft (tanpa nomor) milik sub project ini.
    public function tambahItem(Request $request, SubProject $subProject)
    {
        $data = $request->validate([
            'mc' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:255'],
            'qty' => ['required', 'numeric', 'min:0'],
            'uom' => ['nullable', 'string', 'max:50'],
            'price' => ['required', 'numeric', 'min:0'],
            'currency' => ['required', 'string', 'size:3'],
            'remark' => ['nullable', 'string'],
        ]);

        $this->pastikanBudgetCukup($subProject, $this->estimasiItem([$data], $subProject));

        $draft = $subProject->purchaseRequests()->whereNull('no')->orderBy('id')->first()
            ?? $subProject->purchaseRequests()->create([]);

        $draft->items()->create($data);

        return back();
    }

    // Gabungkan item-item yang belum ada PR menjadi satu PR bernomor.
    public function buatPr(Request $request, SubProject $subProject)
    {
        $data = $request->validate([
            'no' => ['required', 'string', 'max:100', Rule::unique('purchase_requests', 'no')],
            'type' => ['required', Rule::in(self::TYPES)],
            'sow' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:255'],
            'remark' => ['nullable', 'string'],
            'item_ids' => ['required', 'array', 'min:1'],
            'item_ids.*' => ['integer'],
        ], [
            'no.required' => 'Nomor PR wajib diisi.',
            'no.unique' => 'Nomor PR ini sudah dipakai. Gunakan nomor PR yang berbeda.',
            'type.required' => 'PR type wajib dipilih.',
            'item_ids.required' => 'Pilih minimal satu item.',
        ]);

        $ids = array_unique($data['item_ids']);

        $items = PrItem::whereIn('id', $ids)
            ->where('status', '!=', 'REJECTED')
            ->whereHas('purchaseRequest', fn ($q) => $q->where('sub_project_id', $subProject->id)->whereNull('no'))
            ->get();

        if ($items->count() !== count($ids)) {
            throw ValidationException::withMessages([
                'item_ids' => 'Ada item yang sudah tidak tersedia. Muat ulang halaman lalu pilih lagi.',
            ]);
        }

        if (preg_match('/1170|1171|1172/', $data['type']) === 1 && $items->contains(fn ($i) => blank($i->mc))) {
            throw ValidationException::withMessages([
                'item_ids' => 'MC wajib diisi untuk PR type Material, Direct, dan Asset. Lengkapi MC item dulu (tombol Edit).',
            ]);
        }

        DB::transaction(function () use ($subProject, $data, $items) {
            $pr = $subProject->purchaseRequests()->create(Arr::except($data, ['item_ids']));

            PrItem::whereIn('id', $items->pluck('id'))->update(['purchase_request_id' => $pr->id]);

            // Draft yang sudah kosong dibuang.
            $subProject->purchaseRequests()->whereNull('no')->doesntHave('items')->delete();
        });

        return back();
    }

    public function update(Request $request, PurchaseRequest $purchaseRequest)
    {
        $data = $this->validated($request, $purchaseRequest);
        $items = Arr::pull($data, 'items');

        $this->pastikanBudgetCukup(
            $purchaseRequest->subProject,
            $this->estimasiItem($items, $purchaseRequest->subProject, $purchaseRequest),
            $purchaseRequest,
        );

        $purchaseRequest->update($data);
        $this->syncItems($purchaseRequest, $items);

        return back();
    }

    public function destroy(PurchaseRequest $purchaseRequest)
    {
        $purchaseRequest->delete();

        return back();
    }

    // Tolak satu item PR. Nomor PR tetap tersimpan sebagai riwayat, jadi PR pengganti harus pakai nomor baru.
    public function rejectItem(Request $request, PrItem $prItem)
    {
        $data = $request->validate(
            ['reason' => ['required', 'string', 'max:500']],
            ['reason.required' => 'Alasan reject wajib diisi.'],
        );

        if ($prItem->purchaseOrders()->exists()) {
            throw ValidationException::withMessages([
                'reason' => 'Item ini sudah dipakai PO. Hapus PO-nya dulu sebelum di-reject.',
            ]);
        }

        $prItem->forceFill([
            'status' => 'REJECTED',
            'reject_reason' => trim($data['reason']),
            'rejected_at' => now(),
            'rejected_by' => $request->user()?->name,
        ])->save();

        return back();
    }

    public function hapusItem(PrItem $prItem)
    {
        if ($prItem->purchaseOrders()->exists()) {
            throw ValidationException::withMessages([
                'item' => 'Item ini sudah dipakai PO. Hapus PO-nya dulu.',
            ]);
        }

        $prItem->delete();

        return back();
    }

    public function ubahStatusItem(Request $request, PrItem $prItem)
    {
        // REJECTED hanya lewat rejectItem() karena butuh alasan.
        $baru = $request->validate([
            'status' => ['required', Rule::in(PurchaseRequest::STATUS)],
        ])['status'];

        $this->pastikanBolehTurun($prItem, $baru, 'status');

        // Keluar dari REJECTED (batalkan reject): hapus catatan reject-nya.
        $prItem->forceFill([
            'status' => $baru,
            'reject_reason' => null,
            'rejected_at' => null,
            'rejected_by' => null,
        ])->save();

        return back();
    }

    // Item yang sudah dipakai PO tidak boleh keluar dari APPROVED.
    private function pastikanBolehTurun(PrItem $item, string $statusBaru, string $key): void
    {
        if ($statusBaru !== 'APPROVED' && $item->status === 'APPROVED' && $item->purchaseOrders()->exists()) {
            throw ValidationException::withMessages([
                $key => 'Item ini sudah dipakai PO, statusnya tidak bisa diturunkan. Hapus PO-nya dulu.',
            ]);
        }
    }

    // Estimasi (IDR) item yang dikirim form. Item REJECTED dan item yang sudah dipakai PO tidak dihitung.
    private function estimasiItem(array $items, SubProject $sub, ?PurchaseRequest $pr = null): float
    {
        $rate = (float) ($sub->usd_rate ?: 15500);
        $dipakaiPo = $pr
            ? $pr->purchaseOrders()->with('items')->get()->flatMap(fn ($po) => $po->items->pluck('id'))->all()
            : [];
        $total = 0.0;

        foreach ($items as $row) {
            if (($row['status'] ?? null) === 'REJECTED') {
                continue;
            }
            if (! empty($row['id']) && in_array((int) $row['id'], $dipakaiPo, true)) {
                continue;
            }

            $nilai = (float) ($row['qty'] ?? 0) * (float) ($row['price'] ?? 0);
            $total += ($row['currency'] ?? 'IDR') === 'USD' ? $nilai * $rate : $nilai;
        }

        return $total;
    }

    // Tolak kalau penambahan membuat kebutuhan melebihi budget sub project.
    private function pastikanBudgetCukup(SubProject $sub, float $estimasiBaru, ?PurchaseRequest $pr = null): void
    {
        $dasar = BudgetSummary::komitSub($sub, $pr?->id);
        $sesudah = $dasar + $estimasiBaru;
        $sebelum = $pr ? BudgetSummary::komitSub($sub) : $dasar;
        $budget = (float) $sub->budget;

        // Hanya diblokir kalau melebihi budget DAN kebutuhannya bertambah (PR lama yang sudah kelebihan tetap boleh diedit/dikurangi).
        if ($sesudah > $budget + 0.005 && $sesudah > $sebelum + 0.005) {
            $sisa = max($budget - $dasar, 0);
            $fmt = fn ($n) => 'Rp '.number_format($n, 0, '.', ',');

            throw ValidationException::withMessages([
                'budget' => 'Budget tidak cukup. Sisa budget '.$fmt($sisa).', kebutuhan baru '.$fmt($estimasiBaru)
                    .', kurang '.$fmt($estimasiBaru - $sisa).'. Tambah anggaran dulu.',
            ]);
        }
    }

    private function dataPrTerisi(Request $request): bool
    {
        return filled($request->input('type')) || filled($request->input('no')) || filled($request->input('sow'));
    }

    private function validated(Request $request, ?PurchaseRequest $pr = null): array
    {
        return $request->validate([
            // Data PR boleh kosong semua (draft). Kalau salah satu diisi (type / nomor / SOW), type dan nomor jadi wajib.
            'no' => [
                Rule::requiredIf($this->dataPrTerisi($request)),
                'nullable', 'string', 'max:100',
                Rule::unique('purchase_requests', 'no')->ignore($pr?->id),
            ],
            'type' => [Rule::requiredIf($this->dataPrTerisi($request)), 'nullable', Rule::in(self::TYPES)],
            'sow' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:255'],
            'remark' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['nullable', 'integer'],
            'items.*.status' => ['nullable', Rule::in(PurchaseRequest::STATUS_ITEM)],
            'items.*.mc' => [
                Rule::requiredIf(fn () => preg_match('/1170|1171|1172/', (string) $request->input('type')) === 1),
                'nullable', 'string', 'max:100',
            ],
            'items.*.description' => ['nullable', 'string', 'max:255'],
            'items.*.qty' => ['required', 'numeric', 'min:0'],
            'items.*.uom' => ['nullable', 'string', 'max:50'],
            'items.*.price' => ['required', 'numeric', 'min:0'],
            'items.*.currency' => ['required', 'string', 'size:3'],
            'items.*.remark' => ['nullable', 'string'],
        ], [
            'no.required' => 'Nomor PR wajib diisi karena data PR sudah diisi.',
            'type.required' => 'PR type wajib dipilih karena data PR sudah diisi.',
            'items.*.mc.required' => 'MC wajib diisi untuk PR type Material, Direct, dan Asset.',
            'no.unique' => 'Nomor PR ini sudah dipakai. Gunakan nomor PR yang berbeda.',
        ]);
    }

    private function syncItems(PurchaseRequest $pr, array $items): void
    {
        foreach ($items as $row) {
            $lama = ! empty($row['id']) ? $pr->items()->find($row['id']) : null;

            if ($lama && ! empty($row['status'])) {
                $this->pastikanBolehTurun($lama, $row['status'], 'items');
            }
        }

        $keep = [];

        foreach ($items as $row) {
            $item = ! empty($row['id']) ? $pr->items()->find($row['id']) : null;
            $attrs = Arr::except($row, ['id']);

            if (empty($attrs['status'])) {
                unset($attrs['status']);
            }

            // Status dipindah dari REJECTED lewat form: catatan reject ikut dibersihkan.
            if (($attrs['status'] ?? null) !== null && $attrs['status'] !== 'REJECTED') {
                $attrs += ['reject_reason' => null, 'rejected_at' => null, 'rejected_by' => null];
            }

            if ($item) {
                $item->update($attrs);
            } else {
                $item = $pr->items()->create($attrs);
            }

            $keep[] = $item->id;
        }

        $pr->items()->whereNotIn('id', $keep)->delete();
    }
}