<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user(),
                'password' => $request->user() ? [
                    'sisa_hari' => $request->user()->passwordSisaHari(),
                    'berakhir' => $request->user()->passwordBerakhir()->toDateString(),
                    'peringatan' => ! $request->user()->passwordKedaluwarsa()
                        && $request->user()->passwordSisaHari() <= \App\Models\User::PASSWORD_WARN_DAYS,
                ] : null,
                'can' => [
                    'kelola' => (bool) $request->user()?->bisaKelola(),
                    'pengguna' => (bool) $request->user()?->isSuperAdmin(),
                ],
                            'flash' => [
                'import' => fn () => $request->session()->get('import'),
            ],
            ],
        ];
    }
}