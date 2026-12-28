<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\PurchaseOrder;
use App\Models\SubProject;
use Inertia\Inertia;
use App\Models\PurchaseRequest;

class MonitoringController extends Controller
{
    public function dashboard()
    {
        $projects = Project::with(['budgetTypes', 'subProjects.purchaseRequests.purchaseOrders'])
            ->orderByDesc('id')
            ->get()
            ->map(function ($p) {
                // Draft (nomor PR belum diisi) belum dihitung sebagai PR.
                $prs = $p->subProjects->flatMap(fn ($s) => $s->purchaseRequests)->reject(fn ($pr) => $pr->isDraft());
                $jumlahStatus = fn ($st) => $prs->filter(fn ($pr) => ($pr->status ?: 'PR RAISED') === $st)->count();

                $subs = $p->subProjects->map(function ($s) {
                    $rate = (float) ($s->usd_rate ?: 15500);
                    $actual = 0;

                    foreach ($s->purchaseRequests as $pr) {
                        foreach ($pr->purchaseOrders as $po) {
                            $actual += $po->currency === 'USD'
                                ? (float) $po->actual_amount * $rate
                                : (float) $po->actual_amount;
                        }
                    }

                    return [
                        'id' => $s->id,
                        'kind' => $s->kind,
                        'budget_type' => $s->budget_type,
                        'code' => $s->code,
                        'budget' => (float) $s->budget,
                        'actual' => $actual,
                    ];
                })->values();

                return [
                    'id' => $p->id,
                    'name' => $p->name,
                    'type' => $p->type,
                    'types' => collect(['CAPEX', 'OPEX'])
                    ->filter(fn ($t) => $p->budgetTypes->contains('type', $t))
                    ->values(),
                    'budget' => $subs->sum('budget'),
                    'actual' => $subs->sum('actual'),
                    'pr_count' => $prs->count(),
                    'pr_raised' => $jumlahStatus('PR RAISED'),
                    'pr_waiting' => $jumlahStatus('WAITING APPROVAL'),
                    'pr_approved' => $jumlahStatus('APPROVED'),
                    'pr_tanpa_po' => $prs->filter(fn ($pr) => $pr->purchaseOrders->isEmpty())->count(),
                    'sub_projects' => $subs,
                ];
            })
            ->values();

        return Inertia::render('Dashboard', [
            'projects' => $projects,
            'po_rows' => $this->poRows(),
            'pr_rows' => $this->prRows(),
            'lisensi' => $this->lisensiRows(),
        ]);
    }

    public function prpo()
    {
        // Yang terbaru di atas: PR terbaru dulu, lalu PO terbaru di dalam PR yang sama.
        $rows = $this->prRows()->sort(function ($a, $b) {
            return [$b['pr_id'], $b['id'] ?? 0] <=> [$a['pr_id'], $a['id'] ?? 0];
        })->values();

        return Inertia::render('PrPo/Index', ['rows' => $rows]);
    }

    public function invoice()
    {
        return Inertia::render('InvoiceSes/Index', ['rows' => $this->poRows()->sortByDesc('id')->values()]);
    }

    public function lisensi()
    {
        // Yang terbaru dibuat di atas (Dashboard tetap urut yang paling cepat berakhir).
        $rows = $this->lisensiRows()->sortByDesc('dibuat')->values();

        return Inertia::render('Lisensi/Index', ['rows' => $rows]);
    }

    private function lisensiRows()
    {
        $rows = collect();

        $pos = PurchaseOrder::with(['items', 'purchaseRequest.items', 'purchaseRequest.subProject.project'])
            ->whereNotNull('validity_end')
            ->get();

        foreach ($pos as $po) {
            $sub = $po->purchaseRequest->subProject;

            $rows->push([
                'key' => 'po-'.$po->id,
                'project_id' => $sub->project_id,
                'item' => $this->namaPo($po),
                'jenis' => $po->validity_kind ?: 'Lisensi',
                'mulai' => $po->validity_start?->toDateString(),
                'melekat' => 'PO '.$po->po_no,
                'pr_no' => $po->purchaseRequest->no,
                'po_no' => $po->po_no,
                'lokasi' => $sub->project->name.' · '.$sub->kind.' '.$sub->code,
                'berakhir' => $po->validity_end->toDateString(),
                'dibuat' => $po->created_at?->timestamp ?? 0,
            ]);
        }

        $subs = SubProject::with('project')->whereNotNull('warranty_end')->get();

        foreach ($subs as $s) {
            $rows->push([
                'key' => 'sub-'.$s->id,
                'project_id' => $s->project_id,
                'item' => $s->kind.' '.$s->code,
                'jenis' => $s->warranty_kind ?: 'Garansi',
                'mulai' => $s->warranty_start?->toDateString(),
                'melekat' => 'Sub project',
                'pr_no' => null,
                'po_no' => null,
                'lokasi' => $s->project->name.' · '.$s->kind.' '.$s->code,
                'berakhir' => $s->warranty_end->toDateString(),
                'dibuat' => $s->created_at?->timestamp ?? 0,
            ]);
        }

        return $rows->sortBy('berakhir')->values();
    }
    // Untuk halaman PR & PO: semua PO, ditambah PR yang belum punya PO sama sekali.
    private function prRows()
    {
        $dariPo = $this->poRows()->map(fn ($r) => $r + ['key' => 'po-'.$r['id']]);

        $tanpaPo = PurchaseRequest::with(['items', 'subProject.project'])
            ->whereNotNull('no')
            ->doesntHave('purchaseOrders')
            ->get()
            ->map(function ($pr) {
                $sub = $pr->subProject;

                return [
                    'key' => 'pr-'.$pr->id,
                    'id' => null,
                    'pr_id' => $pr->id,
                    'project_id' => $sub->project_id,
                    'tanggal' => ($pr->pr_date ?? $pr->created_at)?->toDateString(),
                    'po_no' => null,
                    'name' => $pr->description ?: ($pr->items->last()?->description ?: 'PR '.$pr->no),
                    'pr_no' => $pr->no,
                    'pr_status' => $pr->status ?: 'PR RAISED',
                    'sow' => $pr->sow,
                    'capex_no' => $sub->capex_no,
                    'sub' => $sub->kind.' '.$sub->code,
                    'project' => $sub->project->name,
                    'pr_totals' => $pr->items
                        ->where('status', '!=', 'REJECTED')
                        ->groupBy('currency')
                        ->map(fn ($g, $c) => [
                            'currency' => $c,
                            'total' => $g->sum(fn ($i) => (float) $i->qty * (float) $i->price),
                        ])
                        ->values(),
                    'actual' => 0,
                    'status' => 'No PO yet',
                    'done' => false,
                ];
            });

        return $dariPo->concat($tanpaPo)->sortByDesc(fn ($r) => [$r['pr_id'], $r['id'] ?? 0])->values();
    }
    private function poRows()
    {
        return PurchaseOrder::with(['items', 'purchaseRequest.items', 'purchaseRequest.subProject.project'])
            ->orderBy('id')
            ->get()
            ->map(function ($po) {
                $pr = $po->purchaseRequest;
                $sub = $pr->subProject;
                $r = $pr->docRules();
                $rate = (float) ($sub->usd_rate ?: 15500);

                $docs = [
                    'rfc' => ['on' => $r['rfc'], 'ada' => (bool) $po->rfc, 'label' => 'RFC'],
                    'ctr' => ['on' => $r['ctr'], 'ada' => filled($po->contract_no), 'label' => 'contract'],
                    'gr' => ['on' => $r['gr'], 'ada' => (bool) $po->gr, 'label' => 'GR'],
                    'inv' => ['on' => $r['inv'], 'ada' => (bool) $po->invoice, 'label' => 'invoice'],
                    'ses' => ['on' => $r['ses'], 'ada' => (bool) $po->ses, 'label' => 'SES'],
                ];

                $kurang = collect($docs)->first(fn ($d) => $d['on'] && ! $d['ada']);

                return [
                    'id' => $po->id,
                    'project_id' => $sub->project_id,
                    'po_no' => $po->po_no,
                    'tanggal' => ($pr->pr_date ?? $po->created_at)?->toDateString(),
                    'name' => $this->namaPo($po),
                    'pr_no' => $pr->no,
                    'pr_status' => $pr->status ?: 'PR RAISED',
                    'pr_id' => $pr->id,
                    'sow' => $pr->sow,
                    'capex_no' => $sub->capex_no,
                    'sub' => $sub->kind.' '.$sub->code,
                    'project' => $sub->project->name,
                    'buyer' => $po->buyer,
                    'currency' => $po->currency,
                    'actual_amount' => (float) $po->actual_amount,
                    'validity_kind' => $po->validity_kind,
                    'validity_start' => $po->validity_start?->toDateString(),
                    'validity_end' => $po->validity_end?->toDateString(),
                    'rfc_no' => $po->rfc_no,
                    'contract_no' => $po->contract_no,
                    'contract_start' => $po->contract_start?->toDateString(),
                    'contract_end' => $po->contract_end?->toDateString(),
                    'remark' => $po->remark,
                    'pr_totals' => $pr->items
                        ->where('status', '!=', 'REJECTED')
                        ->groupBy('currency')
                        ->map(fn ($g, $c) => [
                            'currency' => $c,
                            'total' => $g->sum(fn ($i) => (float) $i->qty * (float) $i->price),
                        ])
                        ->values(),
                    'actual' => $po->currency === 'USD'
                        ? (float) $po->actual_amount * $rate
                        : (float) $po->actual_amount,
                    'docs' => $docs,
                    'ses_date' => $po->ses_date?->toDateString(),
                    'status' => $kurang ? 'Waiting for '.$kurang['label'] : 'Completed',
                    'done' => $kurang === null,
                ];
            })
            ->values();
    }

    private function namaPo(PurchaseOrder $po): string
    {
        $pr = $po->purchaseRequest;

        return $po->items->pluck('description')->filter()->implode(' / ')
            ?: ($pr->items->last()?->description ?: ($pr->description ?: 'PO '.$po->po_no));
    }
}