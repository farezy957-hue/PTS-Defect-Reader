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
        Schema::create('pr_item_purchase_order', function (Blueprint $table) {
    $table->id();
    $table->foreignId('pr_item_id')->constrained()->cascadeOnDelete();
    $table->foreignId('purchase_order_id')->constrained()->cascadeOnDelete();
});
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pr_item_purchase_order');
    }
};
