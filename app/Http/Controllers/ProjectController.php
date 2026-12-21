<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\PrItemBudgetSwapLine;
use App\Models\SubProjectBudgetTransfer;
use App\Support\BudgetSummary;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ProjectController extends Controller
{
    private const URUTAN_TIPE = ['CAPEX', 'OPEX'];

    // Riwayat swap budget per source of fund (id sub project => daftar, terbaru dulu):
    //  - 'item'   : swap antar item dalam satu source of fund (beberapa baris dengan swap_ref sama)
    //  - 'project': budget ditarik dari / diberikan ke source of fund lain
    private function riwayatSwap(): array
    {
        $peta = [];

        PrItemBudgetSwapLine::orderBy('id')->get()->groupBy('swap_ref')->each(function ($baris) use (&$peta) {
            $f = $baris->first();
            $peta[$f->sub_project_id][] = [
                'tipe' => 'item',
                'key' => 'i-'.$f->swap_ref,
                'waktu' => $f->created_at,
                'oleh' => $f->taken_by,
                'catatan' => $f->note,
                'total' => (float) $baris->where('arah', '+')->sum(fn ($l) => (float) $l->amount_idr),
                'baris' => $baris->map(fn ($l) => [
                    'label' => $l->item_label,
                    'arah' => $l->arah,
                    'currency' => $l->currency,
                    'amount' => (float) $l->amount_idr,
                    'harga_sebelum' => (float) $l->price_before,
                    'harga_sesudah' => (float) $l->price_after,
                ])->values()->all(),
            ];
        });

        $nama = fn ($s) => $s ? trim(($s->project?->name ?? '').' · '.$s->kind.' '.$s->code, ' ·') : '-';

        SubProjectBudgetTransfer::with('dari.project', 'ke.project')->orderBy('id')->get()->each(function ($t) use (&$peta, $nama) {
            $dasar = [
                'tipe' => 'project',
                'waktu' => $t->created_at,
                'oleh' => $t->taken_by,
                'catatan' => $t->note,
                'amount' => (float) $t->amount,
                'dari' => $nama($t->dari),
                'ke' => $nama($t->ke),
            ];
            $peta[$t->from_sub_project_id][] = $dasar + ['key' => 'p-'.$t->id.'-k', 'arah' => 'keluar'];
            $peta[$t->to_sub_project_id][] = $dasar + ['key' => 'p-'.$t->id.'-m', 'arah' => 'masuk'];
        });

        foreach ($peta as $id => $daftar) {
            usort($daftar, fn ($a, $b) => [$b['waktu'], $b['key']] <=> [$a['waktu'], $a['key']]);
            $peta[$id] = $daftar;
        }

        return $peta;
    }

    public function index()
    {
        $riwayatSwap = $this->riwayatSwap();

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
                $s->setAttribute('riwayat_swap', $riwayatSwap[$s->id] ?? []);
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