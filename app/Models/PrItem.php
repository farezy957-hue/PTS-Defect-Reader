<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PrItem extends Model
{
    protected $fillable = [
        'purchase_request_id', 'status', 'reject_reason', 'rejected_at', 'rejected_by', 'mc', 'description', 'qty', 'uom', 'price', 'currency', 'remark',
    ];

    protected $casts = ['qty' => 'decimal:2', 'price' => 'decimal:2', 'rejected_at' => 'datetime'];

    public function purchaseRequest()
    {
        return $this->belongsTo(PurchaseRequest::class);
    }

    public function purchaseOrders()
    {
        return $this->belongsToMany(PurchaseOrder::class);
    }
}