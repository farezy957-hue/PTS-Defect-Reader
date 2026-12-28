<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password', 'role'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    public const SUPER_ADMIN = 'super_admin';
    public const ADMIN = 'admin';
    public const MANAGER = 'manager';

    public const ROLES = [self::SUPER_ADMIN, self::ADMIN, self::MANAGER];

    /** Password berlaku 30 hari; peringatan muncul 7 hari sebelum habis. */
    public const PASSWORD_MAX_DAYS = 30;
    public const PASSWORD_WARN_DAYS = 7;

    protected static function booted(): void
    {
        // Setiap kali password berubah (ganti sendiri, reset Super Admin, lupa password), hitungan 30 hari diulang.
        static::saving(function (User $user) {
            if ($user->isDirty('password') && ! $user->isDirty('password_changed_at')) {
                $user->password_changed_at = now();
            }
        });
    }

    public function passwordBerakhir(): \Illuminate\Support\Carbon
    {
        return ($this->password_changed_at ?? $this->created_at ?? now())->copy()->addDays(self::PASSWORD_MAX_DAYS);
    }

    public function passwordKedaluwarsa(): bool
    {
        return now()->greaterThanOrEqualTo($this->passwordBerakhir());
    }

    /** Sisa hari (dibulatkan ke atas). 0 = berakhir hari ini. */
    public function passwordSisaHari(): int
    {
        return max(0, (int) ceil(now()->floatDiffInDays($this->passwordBerakhir(), false)));
    }

    public function isSuperAdmin(): bool
    {
        return $this->role === self::SUPER_ADMIN;
    }

    /** Boleh menambah/ubah/hapus project, anggaran, PR, dan PO. */
    public function bisaKelola(): bool
    {
        return in_array($this->role, [self::SUPER_ADMIN, self::ADMIN], true);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'password_changed_at' => 'datetime',
        ];
    }
}