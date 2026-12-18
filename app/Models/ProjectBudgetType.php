<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProjectBudgetType extends Model
{
    protected $fillable = ['project_id', 'type'];

    public function project()
    {
        return $this->belongsTo(Project::class);
    }
}