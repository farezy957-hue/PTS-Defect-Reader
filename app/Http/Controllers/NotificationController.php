<?php

namespace App\Http\Controllers;

use App\Models\PurchaseOrder;
use App\Models\SubProject;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

/**
 * Notifikasi (lonceng di bar atas).
 * Semuanya dihitung langsung dari data yang sudah ada, jadi tidak perlu tabel baru.
 *
 * Tiga jenis:
 *  1. budget   – sisa budget sub project <= 25% (waspada) / <= 10% atau terlampaui (mendesak)
 *  2. po       – PO yang dokumennya menggantung lebih dari 14 hari
 *  3. lisensi  – lisensi / garansi berakhir <= 30 hari (atau baru lewat <= 30 hari)
 */
class NotificationController extends Controller
{
    private const URGENSI = ['critical' => 0, 'warning' => 1, 'info' => 2];

    public function index(): JsonResponse
    {
        $items = collect()
            ->concat($this->budget())
            ->concat($this->poMenggantung())
            ->concat($this->lisensi())
            ->sort(function ($a, $b) {
                return [self::URGENSI[$a['level']], $a['order']] <=> [self::URGENSI[$b['level']], $b['order']];
            })
            ->take(60)
            ->map(fn ($n) => collect($n)->except('order')->all())
            ->values();

        return response()->json(['items' => $items]);
    }

    /* ───────── 1. budget ───────── */

    private function budget()
    {
        return SubProject::with(['project', 'purchaseRequests.purchaseOrders'])
            ->get()
            ->map(function ($s) {
                $budget = (float) $s->budget;
                if ($budget <= 0) {
                    return null;
                }

                $rate = (float) ($s->usd_rate ?: 15500);
                $actual = 0.0;

                foreach ($s->purchaseRequests as $pr) {
                    foreach ($pr->purchaseOrders as $po) {
                        $actual += $po->currency === 'USD'
                            ? (float) $po->actual_amount * $rate
                            : (float) $po->actual_amount;
                    }
                }

                $sisa = (int) round((($budget - $actual) / $budget) * 100);
                if ($sisa > 25) {
                    return null;
                }

                $lewat = $actual > $budget;
                $kritis = $sisa <= 10;
                $nama = ($s->project?->name ?? 'Project').' · '.$s->kind.' '.$s->code;

                return [
                    'key' => 'budget:'.$s->id.':'.($lewat ? 'lewat' : ($kritis ? 'kritis' : 'waspada')),
                    'type' => 'budget',
                    'level' => $kritis ? 'critical' : 'warning',
                    'title' => $lewat ? 'Budget terlampaui' : ($kritis ? 'Budget hampir habis' : 'Sisa budget menipis'),
                    'detail' => $nama.' — '.($lewat
                        ? 'melebihi Rp '.number_format($actual - $budget, 0, ',', '.')
                        : 'sisa '.$sisa.'%'),
                    'url' => route('project.index'),
                    'order' => $lewat ? -1000 : $sisa,
                ];
            })
            ->filter()
            ->values();
    }

    /* ───────── 2. PO menggantung ───────── */

    private function poMenggantung()
    {
        return PurchaseOrder::with(['purchaseRequest.subProject.project'])
            ->get()
            ->map(function ($po) {
                $pr = $po->purchaseRequest;
                if (! $pr) {
                    return null;
                }

                $r = $pr->docRules();
                $docs = [
                    'rfc' => ['on' => $r['rfc'], 'ada' => (bool) $po->rfc, 'label' => 'RFC'],
                    'ctr' => ['on' => $r['ctr'], 'ada' => filled($po->contract_no), 'label' => 'kontrak'],
                    'gr' => ['on' => $r['gr'], 'ada' => (bool) $po->gr, 'label' => 'GR'],
                    'inv' => ['on' => $r['inv'], 'ada' => (bool) $po->invoice, 'label' => 'invoice'],
                    'ses' => ['on' => $r['ses'], 'ada' => (bool) $po->ses, 'label' => 'SES'],
                ];

                $kurang = collect($docs)->filter(fn ($d) => $d['on'] && ! $d['ada']);
                if ($kurang->isEmpty()) {
                    return null;
                }

                $tanggal = $pr->pr_date ?? $po->created_at;
                if (! $tanggal) {
                    return null;
                }

                $hari = (int) floor(Carbon::parse($tanggal)->startOfDay()->diffInDays(now()->startOfDay(), false));
                if ($hari < 14) {
                    return null;
                }

                $kunci = $kurang->keys()->first();
                $proj = $pr->subProject?->project?->name;

                return [
                    'key' => 'po:'.$po->id.':'.$kunci,
                    'type' => 'po',
                    'level' => $hari >= 30 ? 'critical' : 'warning',
                    'title' => 'PO menunggu '.$kurang->first()['label'],
                    'detail' => 'PO '.$po->po_no.($proj ? ' · '.$proj : '').' — sudah '.$hari.' hari',
                    'url' => route('prpo.index'),
                    'order' => -$hari,
                ];
            })
            ->filter()
            ->values();
    }

    /* ───────── 3. lisensi & garansi ───────── */

    private function lisensi()
    {
        $hariIni = now()->startOfDay();
        $out = collect();

        $pos = PurchaseOrder::with(['items', 'purchaseRequest.items', 'purchaseRequest.subProject.project'])
            ->whereNotNull('validity_end')
            ->get();

        foreach ($pos as $po) {
            $n = $this->notifLisensi(
                'po-'.$po->id,
                $po->validity_kind ?: 'Lisensi',
                $this->namaPo($po),
                $po->validity_end,
                $hariIni
            );
            if ($n) {
                $out->push($n);
            }
        }

        foreach (SubProject::whereNotNull('warranty_end')->get() as $s) {
            $n = $this->notifLisensi(
                'sub-'.$s->id,
                $s->warranty_kind ?: 'Garansi',
                $s->kind.' '.$s->code,
                $s->warranty_end,
                $hariIni
            );
            if ($n) {
                $out->push($n);
            }
        }

        return $out;
    }

    private function notifLisensi(string $id, string $jenis, string $item, $berakhir, Carbon $hariIni): ?array
    {
        $hari = (int) floor($hariIni->diffInDays(Carbon::parse($berakhir)->startOfDay(), false));

        if ($hari > 30 || $hari < -30) {
            return null;
        }

        $tahap = $hari < 0 ? 'lewat' : ($hari <= 7 ? '7' : '30');

        return [
            'key' => 'lis:'.$id.':'.$tahap,
            'type' => 'lisensi',
            'level' => $hari <= 7 ? 'critical' : 'warning',
            'title' => $jenis.($hari < 0 ? ' sudah berakhir' : ' segera berakhir'),
            'detail' => $item.' — '.($hari < 0
                ? abs($hari).' hari yang lalu'
                : ($hari === 0 ? 'berakhir hari ini' : 'dalam '.$hari.' hari')),
            'url' => route('lisensi.index'),
            'order' => $hari,
        ];
    }

    private function namaPo(PurchaseOrder $po): string
    {
        $pr = $po->purchaseRequest;

        return $po->items->pluck('description')->filter()->implode(' / ')
            ?: ($pr->items->first()?->description ?: ($pr->description ?: 'PO '.$po->po_no));
    }
}