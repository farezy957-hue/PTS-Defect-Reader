<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

// Jalankan: php artisan db:seed --class=RoleUserSeeder
// Aman dijalankan berulang: akun yang sudah ada hanya di-update (role & password di-reset).
class RoleUserSeeder extends Seeder
{
    public function run(): void
    {
        $akun = [
            ['name' => 'Super Admin', 'email' => 'superadmin@ptsi.test', 'password' => 'SuperAdmin#2026', 'role' => User::SUPER_ADMIN],
            ['name' => 'Admin', 'email' => 'admin@ptsi.test', 'password' => 'Admin#2026', 'role' => User::ADMIN],
            ['name' => 'Manager', 'email' => 'spv@ptsi.test', 'password' => 'Spv#2026', 'role' => User::MANAGER],
        ];

        foreach ($akun as $a) {
            User::updateOrCreate(
                ['email' => $a['email']],
                ['name' => $a['name'], 'password' => $a['password'], 'role' => $a['role'], 'email_verified_at' => now()],
            );
        }
    }
}