<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Pengguna/Index', [
            'users' => User::orderByDesc('id')->get(['id', 'name', 'email', 'role', 'created_at']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'role' => ['required', Rule::in(User::ROLES)],
            'password' => ['required', Password::defaults()],
        ]);

        User::create($data);

        return back();
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'role' => ['required', Rule::in(User::ROLES)],
            // Kosongkan kalau tidak mau mengganti password. Isi = reset password pengguna itu.
            'password' => ['nullable', Password::defaults()],
        ]);

        if ($user->isSuperAdmin() && $data['role'] !== User::SUPER_ADMIN && $this->superAdminTerakhir($user)) {
            return back()->withErrors(['role' => 'Tidak bisa menurunkan Super Admin terakhir.']);
        }

        if (blank($data['password'] ?? null)) {
            unset($data['password']);
        }

        $user->update($data);

        return back();
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()->id) {
            return back()->withErrors(['hapus' => 'Anda tidak bisa menghapus akun Anda sendiri.']);
        }

        if ($user->isSuperAdmin() && $this->superAdminTerakhir($user)) {
            return back()->withErrors(['hapus' => 'Tidak bisa menghapus Super Admin terakhir.']);
        }

        $user->delete();

        return back();
    }

    private function superAdminTerakhir(User $user): bool
    {
        return User::where('role', User::SUPER_ADMIN)->where('id', '!=', $user->id)->doesntExist();
    }
}