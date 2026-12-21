<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Riwayat swap antar item dalam satu source of fund (satu swap = beberapa baris dengan swap_ref sama).
        if (! Schema::hasTable('pr_item_budget_swap_lines')) {
            Schema::create('pr_item_budget_swap_lines', function (Blueprint $table) {
                $table->id();
                $table->string('swap_ref', 36)->index();
                $table->foreignId('sub_project_id')->constrained()->cascadeOnDelete();
                $table->foreignId('pr_item_id')->nullable()->constrained()->nullOnDelete();
                $table->string('item_label');
                $table->string('arah', 1); // '-' diambil, '+' ditambah
                $table->string('currency', 3)->default('IDR');
                $table->decimal('amount_idr', 18, 2);
                $table->decimal('price_before', 18, 2);
                $table->decimal('price_after', 18, 2);
                $table->string('note')->nullable();
                $table->string('taken_by')->nullable();
                $table->timestamps();
            });
        }

        // Riwayat budget yang diambil dari source of fund (project mana pun, tipe sama) ke source of fund lain.
        // Dilewati kalau sudah ada (struktur sama dengan migration versi sebelumnya).
        if (! Schema::hasTable('sub_project_budget_transfers')) {
            Schema::create('sub_project_budget_transfers', function (Blueprint $table) {
                $table->id();
                $table->foreignId('from_sub_project_id')->constrained('sub_projects')->cascadeOnDelete();
                $table->foreignId('to_sub_project_id')->constrained('sub_projects')->cascadeOnDelete();
                $table->decimal('amount', 18, 2);
                $table->string('note')->nullable();
                $table->string('taken_by')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('sub_project_budget_transfers');
        Schema::dropIfExists('pr_item_budget_swap_lines');
    }
};