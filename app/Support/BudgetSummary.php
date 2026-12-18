<?php

namespace App\Support;

use App\Models\SubProject;

class BudgetSummary
{
    /**
     * Budget yang sudah "terikat" pada satu sub project (dalam IDR):
     *  - actual semua PO, ditambah
     *  - estimasi (qty x harga) item PR yang belum dipakai PO.
     * Item yang di-reject tidak dihitung. Item pada PR draft ikut dihitung.
     * $kecualiPrId: estimasi item milik PR ini diabaikan (dipakai saat PR itu sedang diedit);
     * actual PO-nya tetap dihitung.
     */
    public static function komitSub(SubProject $s, ?int $kecualiPrId = null): float
    {
        $rate = (float) ($s->usd_rate ?: 15500);
        $idr = fn ($jumlah, $cur) => $cur === 'USD' ? (float) $jumlah * $rate : (float) $jumlah;
        $total = 0.0;

        $s->loadMissing('purchaseRequests.items', 'purchaseRequests.purchaseOrders.items');

        foreach ($s->purchaseRequests as $pr) {
            foreach ($pr->purchaseOrders as $po) {
                $total += $idr($po->actual_amount, $po->currency);
            }

            if ($kecualiPrId && $pr->id === $kecualiPrId) {
                continue;
            }

            $dipakaiPo = $pr->purchaseOrders->flatMap(fn ($po) => $po->items->pluck('id'))->all();

            foreach ($pr->items as $i) {
                if ($i->status === 'REJECTED' || in_array($i->id, $dipakaiPo, true)) {
                    continue;
                }
                $total += $idr((float) $i->qty * (float) $i->price, $i->currency);
            }
        }

        return $total;
    }

    public static function total(): array
    {
        $budget = 0.0;
        $actual = 0.0;

        $subs = SubProject::with('purchaseRequests.purchaseOrders')->get();

        foreach ($subs as $s) {
            $rate = (float) ($s->usd_rate ?: 15500);
            $budget += (float) $s->budget;

            foreach ($s->purchaseRequests as $pr) {
                foreach ($pr->purchaseOrders as $po) {
                    $actual += $po->currency === 'USD'
                        ? (float) $po->actual_amount * $rate
                        : (float) $po->actual_amount;
                }
            }
        }

        $sisa = $budget - $actual;

        return [
            'budget' => $budget,
            'actual' => $actual,
            'sisa' => $sisa,
            'persen_sisa' => $budget > 0 ? (int) round($sisa / $budget * 100) : 0,
        ];
    }
}