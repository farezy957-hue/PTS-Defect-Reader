<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Mencatat nama pengguna yang membuat project / source of fund (data lama dibiarkan kosong).
    public function up(): void
    {
        foreach (['projects', 'sub_projects'] as $tabel) {
            if (! Schema::hasColumn($tabel, 'created_by')) {
                Schema::table($tabel, function (Blueprint $table) {
                    $table->string('created_by')->nullable();
                });
            }
        }
    }

    public function down(): void
    {
        foreach (['projects', 'sub_projects'] as $tabel) {
            if (Schema::hasColumn($tabel, 'created_by')) {
                Schema::table($tabel, function (Blueprint $table) {
                    $table->dropColumn('created_by');
                });
            }
        }
    }
};