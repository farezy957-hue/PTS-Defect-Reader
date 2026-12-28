<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SubProject extends Model
{
    protected $fillable = [
        'project_id', 'budget_type', 'kind', 'code', 'capex_no', 'cost_center',
        'budget', 'usd_rate', 'warranty_kind', 'warranty_start', 'warranty_end', 'created_by',
    ];

    protected $casts = [
        'budget' => 'decimal:2',
        'usd_rate' => 'decimal:2',
        'warranty_start' => 'date',
        'warranty_end' => 'date',
    ];

    public function project()
    {
        return $this->belongsTo(Project::class);
    }
        public function purchaseRequests()
    {
        return $this->hasMany(PurchaseRequest::class)->orderByDesc('id');
    }

    public function budgetAdditions()
    {
        return $this->hasMany(SubProjectBudgetAddition::class)->latest('id');
    }
}