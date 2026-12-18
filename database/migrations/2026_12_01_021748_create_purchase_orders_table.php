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
       Schema::create('purchase_orders', function (Blueprint $table) {
    $table->id();
    $table->foreignId('purchase_request_id')->constrained()->cascadeOnDelete();
    $table->string('po_no');
    $table->string('buyer')->nullable();
    $table->string('currency', 3)->default('IDR');
    $table->decimal('actual_amount', 18, 2)->default(0);
    $table->string('validity_kind')->nullable();
    $table->date('validity_start')->nullable();
    $table->date('validity_end')->nullable();
    $table->boolean('rfc')->default(false);
    $table->string('rfc_no')->nullable();
    $table->string('contract_no')->nullable();
    $table->date('contract_start')->nullable();
    $table->date('contract_end')->nullable();
    $table->boolean('gr')->default(false);
    $table->boolean('invoice')->default(false);
    $table->boolean('ses')->default(false);
    $table->date('ses_date')->nullable();
    $table->text('remark')->nullable();
    $table->timestamps();
});
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('purchase_orders');
    }
};
