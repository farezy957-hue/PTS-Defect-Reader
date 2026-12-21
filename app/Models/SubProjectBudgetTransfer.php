<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SubProjectBudgetTransfer extends Model
{
    protected $fillable = ['from_sub_project_id', 'to_sub_project_id', 'amount', 'note', 'taken_by'];

    protected $casts = ['amount' => 'decimal:2'];

    public function dari()
    {
        return $this->belongsTo(SubProject::class, 'from_sub_project_id');
    }

    public function ke()
    {
        return $this->belongsTo(SubProject::class, 'to_sub_project_id');
    }
}