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
    {
       Schema::create('purchase_requests', function (Blueprint $table) {
    $table->id();
    $table->foreignId('sub_project_id')->constrained()->cascadeOnDelete();
    $table->string('no')->unique();
    $table->string('type');
    $table->date('pr_date')->nullable();
    $table->string('mc')->nullable();
    $table->string('sow')->nullable();
    $table->string('description')->nullable();
    $table->text('remark')->nullable();
    $table->timestamps();
});
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('purchase_requests');
    }
};
