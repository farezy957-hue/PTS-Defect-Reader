<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class PasswordExpiredController extends Controller
{
    public function show(Request $request): Response|RedirectResponse
    {
        // Kalau password masih berlaku, tidak perlu di sini.
        if (! $request->user()->passwordKedaluwarsa()) {
            return redirect()->route('dashboard');
        }

        return Inertia::render('Auth/PasswordExpired', [
            'username' => $request->user()->email,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', Password::defaults(), 'confirmed', 'different:current_password'],
        ], [
            'password.different' => 'The new password must be different from the old password.',
        ]);

        $request->user()->update(['password' => Hash::make($data['password'])]);

        return redirect()->route('dashboard');
    }
}