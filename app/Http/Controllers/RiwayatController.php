<?php

namespace App\Http\Controllers;

use App\Models\PrItemBudgetSwapLine;
use App\Models\Project;
use App\Models\SubProject;
use App\Models\SubProjectBudgetTransfer;
use App\Support\BudgetSummary;
use Inertia\Inertia;

class RiwayatController extends Controller
{
    private function actualSub(SubProject $s): float
    {
        $rate = (float) ($s->usd_rate ?: 15500);
        $total = 0.0;

        foreach ($s->purchaseRequests as $pr) {
            foreach ($pr->purchaseOrders as $po) {
                $total += $po->currency === 'USD' ? (float) $po->actual_amount * $rate : (float) $po->actual_amount;
            }
        }

        return $total;
    }

    // Riwayat pembuatan project dan source of fund: kapan dibuat dan oleh siapa (terbaru dulu).
    // Tiap baris membawa `detail` untuk popup saat baris diklik.
    public function index()
    {
        $swapItem = PrItemBudgetSwapLine::query()
            ->selectRaw('sub_project_id, count(distinct swap_ref) as n')
            ->groupBy('sub_project_id')
            ->pluck('n', 'sub_project_id');

        $transfer = collect();
        foreach (SubProjectBudgetTransfer::all() as $t) {
            foreach ([$t->from_sub_project_id, $t->to_sub_project_id] as $id) {
                $transfer[$id] = ($transfer[$id] ?? 0) + 1;
            }
        }

        $projects = Project::with(['budgetTypes', 'subProjects.project', 'subProjects.purchaseRequests.purchaseOrders', 'subProjects.budgetAdditions'])->get();
        $rows = collect();

        foreach ($projects as $p) {
            $budget = (float) $p->subProjects->sum(fn ($s) => (float) $s->budget);
            $actual = (float) $p->subProjects->sum(fn ($s) => $this->actualSub($s));

            $rows->push([
                'key' => 'p-'.$p->id,
                'jenis' => 'Project',
                'nama' => $p->name,
                'induk' => null,
                'tipe' => $p->type,
                'oleh' => $p->created_by,
                'waktu' => $p->created_at,
                'detail' => [
                    'tipe_budget' => $p->budgetTypes->pluck('type')->values(),
                    'budget' => $budget,
                    'actual' => $actual,
                    'jumlah_pr' => $p->subProjects->sum(fn ($s) => $s->purchaseRequests->count()),
                    'jumlah_po' => $p->subProjects->sum(fn ($s) => $s->purchaseRequests->sum(fn ($pr) => $pr->purchaseOrders->count())),
                    'diubah' => $p->updated_at,
                    'subs' => $p->subProjects->sortBy('id')->map(fn ($s) => [
                        'nama' => trim($s->kind.' '.$s->code),
                        'tipe' => $s->budget_type,
                        'budget' => (float) $s->budget,
                        'waktu' => $s->created_at,
                        'oleh' => $s->created_by,
                    ])->values(),
                ],
            ]);

            foreach ($p->subProjects as $s) {
                $budgetS = (float) $s->budget;

                $rows->push([
                    'key' => 's-'.$s->id,
                    'jenis' => 'Source of fund',
                    'nama' => trim($s->kind.' '.$s->code),
                    'induk' => $p->name,
                    'tipe' => $s->budget_type,
                    'oleh' => $s->created_by,
                    'waktu' => $s->created_at,
                    'detail' => [
                        'kind' => $s->kind,
                        'code' => $s->code,
                        'capex_no' => $s->capex_no,
                        'cost_center' => $s->cost_center,
                        'budget' => $budgetS,
                        'actual' => $this->actualSub($s),
                        'komit' => BudgetSummary::komitSub($s),
                        'usd_rate' => $s->usd_rate ? (float) $s->usd_rate : null,
                        'tambahan' => (float) $s->budgetAdditions->sum('amount'),
                        'jumlah_tambahan' => $s->budgetAdditions->count(),
                        'swap_item' => (int) ($swapItem[$s->id] ?? 0),
                        'swap_project' => (int) ($transfer[$s->id] ?? 0),
                        'jumlah_pr' => $s->purchaseRequests->count(),
                        'jumlah_po' => $s->purchaseRequests->sum(fn ($pr) => $pr->purchaseOrders->count()),
                        'warranty_kind' => $s->warranty_kind,
                        'warranty_start' => $s->warranty_start,
                        'warranty_end' => $s->warranty_end,
                        'diubah' => $s->updated_at,
                    ],
                ]);
            }
        }

        $rows = $rows
            ->sortByDesc(fn ($r) => (string) $r['waktu'].'|'.$r['key'])
            ->values();

        return Inertia::render('Riwayat/Index', ['rows' => $rows]);
    }
}