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
        Schema::create('pr_items', function (Blueprint $table) {
    $table->id();
    $table->foreignId('purchase_request_id')->constrained()->cascadeOnDelete();
    $table->string('mc')->nullable();
    $table->string('description')->nullable();
    $table->decimal('qty', 18, 2)->default(0);
    $table->string('uom')->nullable();
    $table->decimal('price', 18, 2)->default(0);
    $table->string('currency', 3)->default('IDR');
    $table->text('remark')->nullable();
    $table->timestamps();
});
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pr_items');
    }
};
