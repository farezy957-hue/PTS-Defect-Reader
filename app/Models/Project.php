<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Project extends Model
{
    protected $fillable = ['name', 'type', 'created_by'];

    public function subProjects()
    {
        return $this->hasMany(SubProject::class)->orderByDesc('id');
    }

        public function budgetTypes()
    {
        return $this->hasMany(ProjectBudgetType::class);
    }
}