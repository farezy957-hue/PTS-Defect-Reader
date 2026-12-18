<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('project_budget_types', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('type', 10);
            $table->timestamps();

            $table->unique(['project_id', 'type']);
        });

        Schema::table('sub_projects', function (Blueprint $table) {
            $table->string('budget_type', 10)->default('CAPEX')->after('project_id');
        });

        // Data lama: tipe awal project menjadi budget type pertamanya,
        // dan semua sub project-nya ikut tipe itu.
        foreach (DB::table('projects')->get() as $p) {
            DB::table('project_budget_types')->insert([
                'project_id' => $p->id,
                'type' => $p->type,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('sub_projects')
                ->where('project_id', $p->id)
                ->update(['budget_type' => $p->type]);
        }
    }

    public function down(): void
    {
        Schema::table('sub_projects', function (Blueprint $table) {
            $table->dropColumn('budget_type');
        });

        Schema::dropIfExists('project_budget_types');
    }
};