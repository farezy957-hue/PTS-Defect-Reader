<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Riwayat budget yang "diambil" dari satu item (harga item diturunkan) untuk menutup kekurangan budget.
        Schema::create('pr_item_budget_takes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sub_project_id')->constrained()->cascadeOnDelete();
            $table->foreignId('pr_item_id')->nullable()->constrained()->nullOnDelete();
            $table->string('item_label');
            $table->string('currency', 3)->default('IDR');
            $table->decimal('amount_idr', 18, 2);
            $table->decimal('price_before', 18, 2);
            $table->decimal('price_after', 18, 2);
            $table->string('note')->nullable();
            $table->string('taken_by')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pr_item_budget_takes');
    }
};