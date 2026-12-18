<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SubProjectBudgetAddition extends Model
{
    protected $fillable = ['sub_project_id', 'amount', 'note'];

    protected $casts = ['amount' => 'decimal:2'];

    public function subProject()
    {
        return $this->belongsTo(SubProject::class);
    }
}