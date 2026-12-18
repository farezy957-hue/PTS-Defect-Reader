<?php

namespace App\Http\Controllers;

use App\Models\Project;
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

        foreach ($projects as $p) {
            foreach ($p->subProjects as $s) {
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

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', 'in:CAPEX,OPEX'],
        ]);

        $project = Project::create($data);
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