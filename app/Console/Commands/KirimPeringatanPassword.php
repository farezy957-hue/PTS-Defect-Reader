<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Notifications\PasswordAkanKedaluwarsa;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;

class KirimPeringatanPassword extends Command
{
    protected $signature = 'password:ingatkan {--paksa : Kirim ke semua yang masuk masa peringatan (untuk percobaan)} {--email= : Batasi ke satu alamat email}';

    protected $description = 'Kirim email peringatan ke pengguna yang password-nya segera kedaluwarsa.';

    // Email dikirim pada H-7, H-3, H-1, dan hari terakhir.
    private const HARI_KIRIM = [7, 3, 1, 0];

    public function handle(): int
    {
        $paksa = (bool) $this->option('paksa');
        $kirim = 0;

        $users = User::query()
            ->when($this->option('email'), fn ($q, $e) => $q->where('email', $e))
            ->get();

        foreach ($users as $user) {
            if ($user->passwordKedaluwarsa()) {
                continue;
            }

            $berakhir = $user->passwordBerakhir();
            // Selisih hari kalender (bukan jam), supaya konsisten walau dijalankan jam berapa pun.
            $hari = (int) now()->startOfDay()->diffInDays($berakhir->copy()->startOfDay(), false);

            $layak = $paksa ? ($hari >= 0 && $hari <= User::PASSWORD_WARN_DAYS) : in_array($hari, self::HARI_KIRIM, true);

            if (! $layak) {
                continue;
            }

            // Satu email per pengguna per tahap per hari (mencegah dobel kalau command jalan dua kali).
            $kunci = 'pwmail:'.$user->id.':'.$berakhir->toDateString().':'.$hari.':'.now()->toDateString();

            if (! $paksa && ! Cache::add($kunci, 1, now()->addDays(2))) {
                continue;
            }

            $user->notify(new PasswordAkanKedaluwarsa($hari, $berakhir->translatedFormat('d F Y')));
            $kirim++;
            $this->line("Terkirim ke {$user->email} (sisa {$hari} hari)");
        }

        $this->info("Selesai. {$kirim} email dikirim.");

        return self::SUCCESS;
    }
}