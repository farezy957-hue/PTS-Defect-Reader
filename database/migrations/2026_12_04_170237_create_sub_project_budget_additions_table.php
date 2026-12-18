<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sub_project_budget_additions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sub_project_id')->constrained()->cascadeOnDelete();
            $table->decimal('amount', 18, 2);
            $table->string('note')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sub_project_budget_additions');
    }
};