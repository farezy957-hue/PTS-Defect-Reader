<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Password yang sudah lewat 30 hari: semua halaman diarahkan ke form ganti password wajib.
 */
class EnsurePasswordFresh
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $user->passwordKedaluwarsa() && ! $request->routeIs('password.expired', 'password.expired.update', 'logout')) {
            return redirect()->route('password.expired');
        }

        return $next($request);
    }
}