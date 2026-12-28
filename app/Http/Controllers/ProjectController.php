<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\SubProjectBudgetTransfer;
use App\Support\BudgetSummary;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ProjectController extends Controller
{
    private const URUTAN_TIPE = ['CAPEX', 'OPEX'];

    public function index()
    {
        $projects = Project::with([
            'budgetTypes',
            'subProjects.budgetAdditions',
            'subProjects.purchaseRequests.items',
            'subProjects.purchaseRequests.purchaseOrders.items',
        ])
            ->latest()
            ->get();

        $riwayatSwap = $this->riwayatSwap($projects);

        foreach ($projects as $p) {
            foreach ($p->subProjects as $s) {
                $s->setAttribute('riwayat_swap', $riwayatSwap[$s->id] ?? []);
                $actual = 0;
                $rate = (float) ($s->usd_rate ?: 15500);

                foreach ($s->purchaseRequests as $pr) {
                    foreach ($pr->purchaseOrders as $po) {
                        $actual += $po->currency === 'USD'
                            ? (float) $po->actual_amount * $rate
                            : (float) $po->actual_amount;
                    }
                }

                $s->setAttribute('actual', $actual);
                // Budget yang sudah terikat (actual PO + estimasi item PR yang belum ber-PO), untuk cek sisa budget di form.
                $s->setAttribute('komit', BudgetSummary::komitSub($s));
            }

            $types = collect(self::URUTAN_TIPE)
                ->filter(fn ($t) => $p->budgetTypes->contains('type', $t))
                ->values();

            $p->setAttribute('types', $types);
            $p->setAttribute('rincian_tipe', $types->map(function ($t) use ($p) {
                $subs = $p->subProjects->where('budget_type', $t);

                return [
                    'type' => $t,
                    'jumlah_sub' => $subs->count(),
                    'budget' => $subs->sum(fn ($s) => (float) $s->budget),
                                       'actual' => $subs->sum('actual'),
                    'tambahan' => $subs->sum(fn ($s) => (float) $s->budgetAdditions->sum('amount')),
                ];
            })->values());

            $p->setAttribute('budget', $p->subProjects->sum(fn ($s) => (float) $s->budget));
            $p->setAttribute('actual', $p->subProjects->sum('actual'));
        }

        return Inertia::render('Project/Index', ['projects' => $projects]);
    }

    // Riwayat swap budget per source of fund: budget yang masuk dari / keluar ke source of fund lain.
    // Hasil: [id source of fund => [entri terbaru dulu]].
    private function riwayatSwap($projects): array
    {
        $nama = [];
        foreach ($projects as $p) {
            foreach ($p->subProjects as $s) {
                $nama[$s->id] = [
                    'label' => trim($s->kind.' '.$s->code),
                    'project' => $p->name,
                    'project_id' => $p->id,
                    'kind' => $s->kind,
                ];
            }
        }

        $hasil = [];

        $transfer = SubProjectBudgetTransfer::query()
            ->whereIn('from_sub_project_id', array_keys($nama))
            ->orWhereIn('to_sub_project_id', array_keys($nama))
            ->orderByDesc('id')
            ->get();

        foreach ($transfer as $t) {
            $dari = $nama[$t->from_sub_project_id] ?? null;
            $ke = $nama[$t->to_sub_project_id] ?? null;

            $entri = fn (string $arah, ?array $lawan, ?array $diri) => [
                'key' => $t->id.'-'.$arah,
                'arah' => $arah,
                'jalur' => $lawan && $diri && $lawan['project_id'] === $diri['project_id'] ? 'jenis' : 'project',
                'lawan' => $lawan ? $lawan['label'] : '(sudah dihapus)',
                'lawan_project' => $lawan['project'] ?? null,
                'amount' => (float) $t->amount,
                'catatan' => $t->note,
                'oleh' => $t->taken_by,
                'waktu' => $t->created_at,
            ];

            if ($ke) {
                $hasil[$t->to_sub_project_id][] = $entri('masuk', $dari, $ke);
            }
            if ($dari) {
                $hasil[$t->from_sub_project_id][] = $entri('keluar', $ke, $dari);
            }
        }

        return $hasil;
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', 'in:CAPEX,OPEX'],
        ]);

        $project = Project::create($data + ['created_by' => $request->user()?->name]);
        $project->budgetTypes()->create(['type' => $data['type']]);

        return back();
    }

    public function update(Request $request, Project $project)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        $project->update($data);

        return back();
    }

    public function destroy(Project $project)
    {
        $project->delete();

        return back();
    }
}