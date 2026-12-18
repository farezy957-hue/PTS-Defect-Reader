<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Email peringatan password (H-7, H-3, H-1, hari terakhir), setiap pagi.
Illuminate\Support\Facades\Schedule::command('password:ingatkan')->dailyAt('08:00')->timezone('Asia/Jakarta');