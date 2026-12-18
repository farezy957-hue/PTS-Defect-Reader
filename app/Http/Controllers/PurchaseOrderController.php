<?php

namespace App\Http\Controllers;

use App\Models\PurchaseOrder;
use App\Models\PurchaseRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class PurchaseOrderController extends Controller
{
    public function store(Request $request, PurchaseRequest $purchaseRequest)
    {
        if ($purchaseRequest->isDraft()) {
            throw ValidationException::withMessages([
                'po_no' => 'PR ini masih DRAFT. Lengkapi PR type dan Nomor PR lewat Edit PR dulu.',
            ]);
        }

        if (! $purchaseRequest->bisaTambahPo()) {
            throw ValidationException::withMessages([
                'po_no' => 'PO hanya bisa ditambahkan untuk item PR yang sudah APPROVED dan belum dipakai PO lain.',
            ]);
        }

        [$data, $itemIds] = $this->prepare($request, $purchaseRequest);

        if (empty($itemIds)) {
            throw ValidationException::withMessages([
                'item_ids' => 'Pilih minimal satu item PR yang sudah APPROVED.',
            ]);
        }

        $po = $purchaseRequest->purchaseOrders()->create($data);
        $po->items()->sync($itemIds);

        return back();
    }

    public function update(Request $request, PurchaseOrder $purchaseOrder)
    {
        [$data, $itemIds] = $this->prepare($request, $purchaseOrder->purchaseRequest, $purchaseOrder);

        $purchaseOrder->update($data);
        $purchaseOrder->items()->sync($itemIds);

        return back();
    }

    public function destroy(PurchaseOrder $purchaseOrder)
    {
        $purchaseOrder->delete();

        return back();
    }

    private function prepare(Request $request, PurchaseRequest $pr, ?PurchaseOrder $currentPo = null): array
    {
        $r = $pr->docRules();

        $data = $request->validate([
            'po_no' => ['required', 'string', 'max:100'],
            'buyer' => ['nullable', 'string', 'max:255'],
            'currency' => ['required', 'in:IDR,USD'],
            'actual_amount' => ['required', 'numeric', 'min:0'],
            'item_ids' => ['array'],
            'item_ids.*' => ['integer'],
            'validity_kind' => ['nullable', 'in:Lisensi,Garansi'],
            'validity_start' => ['nullable', 'date'],
            'validity_end' => ['nullable', 'date', 'required_with:validity_kind'],
            'rfc_no' => ['nullable', 'string', 'max:100'],
            'contract_no' => ['nullable', 'string', 'max:100'],
            'contract_start' => ['nullable', 'date'],
            'contract_end' => ['nullable', 'date'],
            'ses_date' => [
                'nullable',
                'date',
                Rule::requiredIf(fn () => $r['ses'] && $request->boolean('ses')),
            ],
            'remark' => ['nullable', 'string'],
        ]);

        // Item yang sudah dipakai PO lain pada PR ini tidak boleh ikut lagi.
        $dipakaiLain = DB::table('pr_item_purchase_order')
            ->join('purchase_orders', 'purchase_orders.id', '=', 'pr_item_purchase_order.purchase_order_id')
            ->where('purchase_orders.purchase_request_id', $pr->id)
            ->when($currentPo, fn ($q) => $q->where('purchase_orders.id', '!=', $currentPo->id))
            ->pluck('pr_item_purchase_order.pr_item_id')
            ->all();

        $itemIds = $pr->items()
            ->where('status', 'APPROVED')
            ->whereIn('id', $data['item_ids'] ?? [])
            ->whereNotIn('id', $dipakaiLain)
            ->pluck('id')
            ->all();
        unset($data['item_ids']);

        $data['rfc'] = $r['rfc'] && $request->boolean('rfc');
        $data['rfc_no'] = $r['rfc'] ? ($data['rfc_no'] ?? null) : null;

        if ($r['ctr']) {
            $data['contract_no'] = $data['contract_no'] ?? null;
            $data['contract_start'] = $data['contract_start'] ?? null;
            $data['contract_end'] = $data['contract_end'] ?? null;
        } else {
            $data['contract_no'] = null;
            $data['contract_start'] = null;
            $data['contract_end'] = null;
        }

        $data['gr'] = $r['gr'] && $request->boolean('gr');
        $data['invoice'] = $r['inv'] && $request->boolean('invoice');
        $data['ses'] = $r['ses'] && $request->boolean('ses');
        $data['ses_date'] = $data['ses'] ? ($data['ses_date'] ?? null) : null;

        if (empty($data['validity_kind'])) {
            $data['validity_kind'] = null;
            $data['validity_start'] = null;
            $data['validity_end'] = null;
        }

        return [$data, $itemIds];
    }
}