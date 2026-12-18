<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Data PR (type & nomor) boleh kosong dulu: item bisa dicatat sebelum PR-nya diajukan (DRAFT).
// Index unique pada `no` tetap ada; MySQL mengizinkan banyak nilai NULL.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('purchase_requests', function (Blueprint $table) {
            $table->string('no')->nullable()->change();
            $table->string('type')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('purchase_requests', function (Blueprint $table) {
            $table->string('no')->nullable(false)->change();
            $table->string('type')->nullable(false)->change();
        });
    }
};