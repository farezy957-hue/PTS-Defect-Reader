<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('purchase_requests', function (Blueprint $table) {
            $table->string('status', 30)->default('PR RAISED')->after('type');
        });

        // PR yang sudah punya PO dianggap APPROVED supaya data lama tidak terkunci.
        DB::table('purchase_requests')
            ->whereIn('id', DB::table('purchase_orders')->select('purchase_request_id'))
            ->update(['status' => 'APPROVED']);
    }

    public function down(): void
    {
        Schema::table('purchase_requests', function (Blueprint $table) {
            $table->dropColumn('status');
        });
    }
};