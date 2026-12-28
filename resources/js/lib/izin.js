import { usePage } from '@inertiajs/react';

export const LABEL_ROLE = {
    super_admin: 'Super Admin',
    admin: 'Admin',
    manager: 'Manager',
};

// Hak akses dari server (HandleInertiaRequests). kelola = boleh tambah/ubah/hapus data.
export function useIzin() {
    const { user, can } = usePage().props.auth;
    return { role: user?.role, kelola: !!can?.kelola, pengguna: !!can?.pengguna };
}