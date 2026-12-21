<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PrItemBudgetSwapLine extends Model
{
    protected $fillable = [
        'swap_ref', 'sub_project_id', 'pr_item_id', 'item_label', 'arah', 'currency',
        'amount_idr', 'price_before', 'price_after', 'note', 'taken_by',
    ];

    protected $casts = ['amount_idr' => 'decimal:2', 'price_before' => 'decimal:2', 'price_after' => 'decimal:2'];

    public function subProject()
    {
        return $this->belongsTo(SubProject::class);
    }

    public function item()
    {
        return $this->belongsTo(PrItem::class, 'pr_item_id');
    }
}