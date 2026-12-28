<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PurchaseRequest extends Model
{
  protected $fillable = [
        'sub_project_id', 'no', 'type', 'pr_date', 'mc', 'sow', 'description', 'remark',
    ];

    protected $casts = ['pr_date' => 'date'];
    

    public const STATUS = ['PR RAISED', 'WAITING APPROVAL', 'APPROVED'];

    // Status item: sama seperti di atas, ditambah REJECTED (ditolak, masuk riwayat).
    public const STATUS_ITEM = ['PR RAISED', 'WAITING APPROVAL', 'APPROVED', 'REJECTED'];


    // Draft = data PR (nomor) belum diisi; item sudah dicatat tapi PR belum diajukan.
    public function isDraft(): bool
    {
        return blank($this->no);
    }

    // Status PR diturunkan dari status itemnya: APPROVED hanya jika semua item APPROVED.
    public function getStatusAttribute($value = null): string
    {
        if ($this->isDraft()) {
            return 'DRAFT';
        }

        $semua = $this->items;

        if ($semua->isEmpty()) {
            return 'PR RAISED';
        }

        // Item yang di-reject tidak ikut menentukan status PR.
        $items = $semua->filter(fn ($i) => $i->status !== 'REJECTED')->values();

        if ($items->isEmpty()) {
            return 'REJECTED';
        }

        if ($items->every(fn ($i) => $i->status === 'APPROVED')) {
            return 'APPROVED';
        }

        return $items->contains(fn ($i) => $i->status !== 'PR RAISED') ? 'WAITING APPROVAL' : 'PR RAISED';
    }

    // PO hanya bisa dibuat bila ada item APPROVED yang belum dipakai PO lain.
    public function bisaTambahPo(): bool
    {
        if ($this->isDraft()) {
            return false;
        }

        return $this->items()
            ->where('status', 'APPROVED')
            ->whereDoesntHave('purchaseOrders')
            ->exists();
    }
    public function subProject()
    {
        return $this->belongsTo(SubProject::class);
    }

    public function items()
    {
        return $this->hasMany(PrItem::class)->orderByDesc('id');
    }

    public function purchaseOrders()
    {
        return $this->hasMany(PurchaseOrder::class)->orderByDesc('id');
    }

    public function docRules(): array
{
    $t = (string) $this->type;

    if (preg_match('/1170|1171/', $t)) {
        return ['rfc' => false, 'ctr' => false, 'gr' => true, 'inv' => false, 'ses' => false];
    }
    if (str_contains($t, '1172')) {
        return ['rfc' => false, 'ctr' => false, 'gr' => true, 'inv' => true, 'ses' => false];
    }
    if (str_contains($t, '1174')) {
        return ['rfc' => true, 'ctr' => true, 'gr' => true, 'inv' => true, 'ses' => true];
    }

    return ['rfc' => false, 'ctr' => false, 'gr' => true, 'inv' => true, 'ses' => true];
}
}