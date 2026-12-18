<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PurchaseOrder extends Model
{
    protected $fillable = [
        'purchase_request_id', 'po_no', 'buyer', 'currency', 'actual_amount',
        'validity_kind', 'validity_start', 'validity_end',
        'rfc', 'rfc_no', 'contract_no', 'contract_start', 'contract_end',
        'gr', 'invoice', 'ses', 'ses_date', 'remark',
    ];

    protected $casts = [
        'actual_amount' => 'decimal:2',
        'validity_start' => 'date',
        'validity_end' => 'date',
        'contract_start' => 'date',
        'contract_end' => 'date',
        'ses_date' => 'date',
        'rfc' => 'boolean',
        'gr' => 'boolean',
        'invoice' => 'boolean',
        'ses' => 'boolean',
    ];

    public function purchaseRequest()
    {
        return $this->belongsTo(PurchaseRequest::class);
    }

    public function items()
    {
        return $this->belongsToMany(PrItem::class);
    }
}