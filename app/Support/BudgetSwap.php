<?php

namespace App\Support;

use App\Models\SubProject;

class BudgetSwap
{
    /**
     * Actual PO per item untuk satu PR (IDR): actual PO dibagi ke item-itemnya sebanding estimasi.
     * Mengembalikan [actual per id item, total actual PO yang tidak punya item].
     * PR harus sudah memuat purchaseOrders.items.
     *
     * @return array{0: array<int, float>, 1: float}
     */
    public static function actualPerItem($pr, float $rate): array
    {
        $idr = fn ($jumlah, $cur) => $cur === 'USD' ? (float) $jumlah * $rate : (float) $jumlah;
        $actualItem = [];
        $tanpaItem = 0.0;

        foreach ($pr->purchaseOrders as $po) {
            $items = $po->items;
            $actual = $idr($po->actual_amount, $po->currency);

            if ($items->isEmpty()) {
                $tanpaItem += $actual;

                continue;
            }

            $est = [];
            foreach ($items as $i) {
                $est[$i->id] = $idr((float) $i->qty * (float) $i->price, $i->currency);
            }
            $jumlah = array_sum($est);

            foreach ($items as $i) {
                $bagian = $jumlah > 0 ? $actual * $est[$i->id] / $jumlah : $actual / $items->count();
                $actualItem[$i->id] = ($actualItem[$i->id] ?? 0.0) + $bagian;
            }
        }

        return [$actualItem, $tanpaItem];
    }

    /**
     * Posisi tiap item (non-REJECTED) sebuah source of fund, dalam IDR:
     *  - estimasi = qty x harga
     *  - item yang sudah ber-PO: actual PO dibagi ke item-itemnya sebanding estimasi
     *  - hemat = estimasi - actual (kalau lebih murah), boros = actual - estimasi (kalau lebih mahal)
     *
     * @return array<int, array{estimasi: float, ada_po: bool, actual: float, hemat: float, boros: float}>
     */
    public static function posisi(SubProject $s): array
    {
        $rate = (float) ($s->usd_rate ?: 15500);
        $idr = fn ($jumlah, $cur) => $cur === 'USD' ? (float) $jumlah * $rate : (float) $jumlah;

        $s->unsetRelation('purchaseRequests');
        $s->load('purchaseRequests.items', 'purchaseRequests.purchaseOrders.items');

        $hasil = [];

        foreach ($s->purchaseRequests as $pr) {
            $actualItem = [];

            foreach ($pr->purchaseOrders as $po) {
                $items = $po->items;
                if ($items->isEmpty()) {
                    continue;
                }

                $est = [];
                foreach ($items as $i) {
                    $est[$i->id] = $idr((float) $i->qty * (float) $i->price, $i->currency);
                }
                $jumlah = array_sum($est);
                $actual = $idr($po->actual_amount, $po->currency);

                foreach ($items as $i) {
                    $bagian = $jumlah > 0 ? $actual * $est[$i->id] / $jumlah : $actual / $items->count();
                    $actualItem[$i->id] = ($actualItem[$i->id] ?? 0.0) + $bagian;
                }
            }

            foreach ($pr->items as $i) {
                if ($i->status === 'REJECTED') {
                    continue;
                }

                $estimasi = $idr((float) $i->qty * (float) $i->price, $i->currency);
                $adaPo = array_key_exists($i->id, $actualItem);
                $actual = $adaPo ? $actualItem[$i->id] : 0.0;
                $hemat = $adaPo ? max($estimasi - $actual, 0.0) : 0.0;
                $boros = $adaPo ? max($actual - $estimasi, 0.0) : 0.0;

                $hasil[$i->id] = [
                    'estimasi' => $estimasi,
                    'ada_po' => $adaPo,
                    'actual' => $actual,
                    'hemat' => $hemat < 1 ? 0.0 : $hemat,
                    'boros' => $boros < 1 ? 0.0 : $boros,
                ];
            }
        }

        return $hasil;
    }
}