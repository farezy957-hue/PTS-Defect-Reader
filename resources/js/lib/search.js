import { useSyncExternalStore } from 'react';

let q = '';
const pendengar = new Set();

const langganan = (cb) => {
    pendengar.add(cb);
    return () => pendengar.delete(cb);
};
const ambil = () => q;

// Dipakai agar kotak pencarian kembali fokus setelah pindah halaman dari Dashboard.
export const minta = { fokus: false };

export const setQuery = (v) => {
    q = v;
    pendengar.forEach((f) => f());
};

export const useQuery = () => useSyncExternalStore(langganan, ambil);

export const cocok = (query, ...bagian) => {
    const k = query.trim().toLowerCase();
    return !k || bagian.filter(Boolean).join(' ').toLowerCase().includes(k);
};