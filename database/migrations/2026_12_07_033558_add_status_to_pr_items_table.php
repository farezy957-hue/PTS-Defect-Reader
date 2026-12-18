<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pr_items', function (Blueprint $table) {
            $table->string('status', 30)->default('PR RAISED')->after('purchase_request_id');
        });

        // Data lama: item mengikuti status PR-nya, dan item yang sudah dipakai PO dianggap APPROVED.
        DB::table('pr_items')->update([
            'status' => DB::raw('(select status from purchase_requests where purchase_requests.id = pr_items.purchase_request_id)'),
        ]);

        DB::table('pr_items')
            ->whereIn('id', DB::table('pr_item_purchase_order')->select('pr_item_id'))
            ->update(['status' => 'APPROVED']);
    }

    public function down(): void
    {
        Schema::table('pr_items', function (Blueprint $table) {
            $table->dropColumn('status');
        });
    }
};