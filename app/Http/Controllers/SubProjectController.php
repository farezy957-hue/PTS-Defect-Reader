<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\SubProject;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\DB;
use App\Models\SubProjectBudgetAddition;
use Illuminate\Validation\ValidationException;

class SubProjectController extends Controller
{
    public function store(Request $request, Project $project)
    {
        $project->subProjects()->create($this->validated($request, $project->id) + ['created_by' => $request->user()?->name]);

        return back();
    }

    public function update(Request $request, SubProject $subProject)
    {
        $subProject->update($this->validated($request, $subProject->project_id, $subProject));

        return back();
    }

    // Tambah anggaran: total budget dinaikkan, dan riwayatnya dicatat.
    public function tambahAnggaran(Request $request, SubProject $subProject)
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        DB::transaction(function () use ($subProject, $data) {
            $subProject->budgetAdditions()->create($data);
            $subProject->increment('budget', $data['amount']);
        });

        return back();
    }


    // Batalkan satu tambahan anggaran: budget dikurangi sebesar nominalnya, riwayatnya dihapus.
    public function hapusAnggaran(SubProjectBudgetAddition $addition)
    {
        $sub = $addition->subProject;

        if ((float) $sub->budget - (float) $addition->amount < 0) {
            throw ValidationException::withMessages([
                'amount' => 'Tambahan ini tidak bisa dihapus karena budget akan menjadi minus.',
            ]);
        }

        DB::transaction(function () use ($sub, $addition) {
            $sub->decrement('budget', $addition->amount);
            $addition->delete();
        });

        return back();
    }
    public function destroy(SubProject $subProject)
    {
        $subProject->delete();

        return back();
    }

    private function validated(Request $request, int $projectId, ?SubProject $sub = null): array
    {
        // OPEX: Jenis, Kode, dan Nomor CAPEX tidak diisi. Nama sub project diambil dari Cost Center.
        $opex = $request->input('budget_type') === 'OPEX';

        $rules = [
            'budget_type' => [
                'required',
                Rule::exists('project_budget_types', 'type')->where('project_id', $projectId),
            ],
            'capex_no' => [$opex ? 'nullable' : 'required', 'string', 'max:100'],
            'cost_center' => ['required', 'string', 'max:100'],
            'budget' => ['required', 'numeric', 'min:0'],
            'usd_rate' => ['nullable', 'numeric', 'min:0'],
            'warranty_kind' => ['nullable', 'in:Garansi,Lisensi'],
            'warranty_start' => ['nullable', 'date'],
            'warranty_end' => ['nullable', 'date'],
        ];

        // Jenis & Kode hanya divalidasi untuk CAPEX (untuk OPEX isiannya disembunyikan dan diabaikan).
        if (! $opex) {
            $rules['kind'] = ['required', 'in:IO,Aset'];
            $rules['code'] = ['required', 'string', 'max:100'];
        }

        $data = $request->validate($rules);

        if ($opex) {
            $data['capex_no'] = null;

            if ($sub && in_array($sub->kind, ['IO', 'Aset'], true)) {
                // Data lama (OPEX yang dulu diisi IO/Aset) tidak diubah, supaya nama di tabel tetap.
                $data['kind'] = $sub->kind;
                $data['code'] = $sub->code;
            } else {
                // Cost Center wajib diisi, dan dipakai sebagai nama sub project OPEX.
                $data['kind'] = 'Cost Center';
                $data['code'] = trim($data['cost_center']);
            }
        }

        return $data;
    }

    // Cost Center kosong: beri nama otomatis OPEX-1, OPEX-2, ... yang belum terpakai di project itu.
    private function kodeOpexBerikut(int $projectId): string
    {
        $n = SubProject::where('project_id', $projectId)->where('code', 'like', 'OPEX-%')->count() + 1;

        while (SubProject::where('project_id', $projectId)->where('code', 'OPEX-'.$n)->exists()) {
            $n++;
        }

        return 'OPEX-'.$n;
    }
}