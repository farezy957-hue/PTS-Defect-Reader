<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pr_items', function (Blueprint $table) {
            $table->string('reject_reason', 500)->nullable()->after('status');
            $table->timestamp('rejected_at')->nullable()->after('reject_reason');
            $table->string('rejected_by')->nullable()->after('rejected_at');
        });
    }

    public function down(): void
    {
        Schema::table('pr_items', function (Blueprint $table) {
            $table->dropColumn(['reject_reason', 'rejected_at', 'rejected_by']);
        });
    }
};