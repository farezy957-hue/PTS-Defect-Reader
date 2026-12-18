<?php

namespace App\Http\Controllers;

use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ProjectBudgetTypeController extends Controller
{
    public function store(Request $request, Project $project)
    {
        $data = $request->validate([
            'type' => [
                'required',
                'in:CAPEX,OPEX',
                Rule::unique('project_budget_types', 'type')->where('project_id', $project->id),
            ],
        ], [
            'type.unique' => 'Project ini sudah memiliki budget type tersebut.',
        ]);

        $project->budgetTypes()->create($data);

        return back();
    }

    public function destroy(Project $project, string $type)
    {
        $budgetType = $project->budgetTypes()->where('type', $type)->firstOrFail();

        if ($project->budgetTypes()->count() <= 1) {
            throw ValidationException::withMessages([
                'type' => 'Project harus memiliki minimal satu budget type.',
            ]);
        }

        if ($project->subProjects()->where('budget_type', $type)->exists()) {
            throw ValidationException::withMessages([
                'type' => "Budget type {$type} masih memiliki sub project. Hapus sub project-nya dulu.",
            ]);
        }

        $budgetType->delete();

        return back();
    }
}