<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Riwayat budget yang diambil dari satu source of fund (sub project) untuk menutup kekurangan source of fund lain.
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

    public function down(): void
    {
        Schema::dropIfExists('sub_project_budget_transfers');
    }
};