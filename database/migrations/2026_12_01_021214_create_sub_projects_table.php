<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {      Schema::create('sub_projects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->enum('kind', ['IO', 'Aset', 'Cost Center']);
            $table->string('code');
            $table->string('capex_no')->nullable();
            $table->string('cost_center')->nullable();
            $table->decimal('budget', 18, 2)->default(0);
            $table->decimal('usd_rate', 12, 2)->nullable();
            $table->string('warranty_kind')->nullable();
            $table->date('warranty_end')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sub_projects');
    }
};
