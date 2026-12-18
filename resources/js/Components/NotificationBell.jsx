import { Link } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

/* ───────── pengaturan ───────── */
const KUNCI = 'notif-dibaca'; // daftar notifikasi yang sudah dibaca (disimpan di browser)
const SEGAR_MS = 60 * 1000; // data dianggap masih baru selama 1 menit (supaya tidak minta server tiap pindah halaman)
const MUAT_ULANG_MS = 5 * 60 * 1000; // muat ulang otomatis tiap 5 menit

let cache = { data: null, waktu: 0 };

const bacaDibaca = () => {
    try {
        return new Set(JSON.parse(localStorage.getItem(KUNCI) || '[]'));
    } catch {
        return new Set();
    }
};
const simpanDibaca = (set) => {
    try {
        localStorage.setItem(KUNCI, JSON.stringify([...set]));
    } catch {
        /* abaikan */
    }
};

const LEVEL = {
    critical: { dot: 'bg-[#e5584d]', soft: 'bg-[#fde8e6] text-[#b42318]', label: 'Mendesak' },
    warning: { dot: 'bg-[#e0a21b]', soft: 'bg-[#fef3c7] text-[#92400e]', label: 'Waspada' },
    info: { dot: 'bg-[#2457d6]', soft: 'bg-[#e8eefb] text-[#1f5fbf]', label: 'Info' },
};

const IKON = {
    bell: 'M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0',
    budget: 'M3 7h16a2 2 0 012 2v10H3zM3 7l3-3h12M16 14h2',
    po: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
    lisensi: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
    cek: 'M5 13l4 4L19 7',
};

function Ico({ d, className = 'h-[18px] w-[18px]' }) {
    return (
        <svg viewBox="0 0 24 24" className={`flex-none ${className}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={d} />
        </svg>
    );
}

export default function NotificationBell() {
    const [items, setItems] = useState(cache.data ?? []);
    const [dibaca, setDibaca] = useState(bacaDibaca);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(!cache.data);
    const [gagal, setGagal] = useState(false);
    const ref = useRef(null);

    const muat = useCallback(async (paksa = false) => {
        if (!paksa && cache.data && Date.now() - cache.waktu < SEGAR_MS) {
            setItems(cache.data);
            setLoading(false);
            return;
        }
        try {
            const r = await fetch(route('notifications.index'), {
                headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                credentials: 'same-origin',
            });
            if (!r.ok) throw new Error(String(r.status));
            const d = await r.json();
            cache = { data: d.items, waktu: Date.now() };
            setItems(d.items);
            setGagal(false);

            // buang catatan "sudah dibaca" untuk notifikasi yang sudah tidak ada lagi
            const ada = new Set(d.items.map((n) => n.key));
            const lama = bacaDibaca();
            const baru = new Set([...lama].filter((k) => ada.has(k)));
            if (baru.size !== lama.size) simpanDibaca(baru);
            setDibaca(baru);
        } catch {
            setGagal(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        muat();
        const t = setInterval(() => muat(true), MUAT_ULANG_MS);
        return () => clearInterval(t);
    }, [muat]);

    // tutup kalau klik di luar / tekan Esc
    useEffect(() => {
        const luar = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
        const esc = (e) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('mousedown', luar);
        document.addEventListener('keydown', esc);
        return () => {
            document.removeEventListener('mousedown', luar);
            document.removeEventListener('keydown', esc);
        };
    }, []);

    const belum = items.filter((n) => !dibaca.has(n.key));
    const adaMendesak = belum.some((n) => n.level === 'critical');

    const tandai = (keys) => {
        const s = new Set(bacaDibaca());
        keys.forEach((k) => s.add(k));
        simpanDibaca(s);
        setDibaca(s);
    };

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => {
                    setOpen(!open);
                    if (!open) muat();
                }}
                aria-label={belum.length ? `Notifikasi, ${belum.length} belum dibaca` : 'Notifikasi'}
                aria-expanded={open}
                className={`relative grid h-9 w-9 place-items-center rounded-lg border text-[#4a5668] transition-colors hover:bg-[#f4f6fa] ${open ? 'border-[#2f9bd8] bg-[#f4f6fa]' : 'border-[#e2e7ef] bg-white'}`}
            >
                <Ico d={IKON.bell} />
                {belum.length > 0 && (
                    <span
                        className={`absolute -right-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold text-white ring-2 ring-white ${adaMendesak ? 'bg-[#e5484d]' : 'bg-[#e0a21b]'}`}
                    >
                        {belum.length > 9 ? '9+' : belum.length}
                    </span>
                )}
            </button>

            {open && (
                <div className="absolute right-0 top-full z-50 mt-2 w-[min(390px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-[#e2e7ef] bg-white shadow-xl">
                    <div className="flex items-center justify-between gap-3 border-b border-[#e2e7ef] px-4 py-3">
                        <div>
                            <div className="text-sm font-semibold text-[#0f2547]">Notifikasi</div>
                            <div className="text-xs text-[#5f6b7c]">{belum.length > 0 ? `${belum.length} belum dibaca` : 'Semua sudah dibaca'}</div>
                        </div>
                        <button
                            type="button"
                            disabled={belum.length === 0}
                            onClick={() => tandai(items.map((n) => n.key))}
                            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#1f5fbf] hover:bg-[#eef2fb] disabled:cursor-default disabled:text-[#9aa5b5] disabled:hover:bg-transparent"
                        >
                            <Ico d={IKON.cek} className="h-3.5 w-3.5" />
                            Tandai semua dibaca
                        </button>
                    </div>

                    <div className="max-h-[min(440px,60vh)] overflow-y-auto">
                        {loading && <div className="px-4 py-8 text-center text-[13px] text-[#5f6b7c]">Memuat…</div>}

                        {!loading && gagal && items.length === 0 && (
                            <div className="px-4 py-8 text-center text-[13px] text-[#b42318]">Notifikasi belum bisa dimuat. Coba lagi sebentar.</div>
                        )}

                        {!loading && !gagal && items.length === 0 && (
                            <div className="px-4 py-9 text-center">
                                <div className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-full bg-[#e6f6ec] text-[#0b7a43]">
                                    <Ico d={IKON.cek} />
                                </div>
                                <div className="text-sm font-semibold text-[#16202e]">Semua aman</div>
                                <div className="mt-0.5 text-xs text-[#5f6b7c]">Tidak ada budget, PO, atau lisensi yang perlu diperhatikan.</div>
                            </div>
                        )}

                        {items.map((n) => {
                            const lv = LEVEL[n.level] ?? LEVEL.info;
                            const baru = !dibaca.has(n.key);
                            return (
                                <Link
                                    key={n.key}
                                    href={n.url}
                                    onClick={() => {
                                        tandai([n.key]);
                                        setOpen(false);
                                    }}
                                    className={`flex gap-3 border-b border-[#eef1f6] px-4 py-3 last:border-0 hover:bg-[#f4f6fa] ${baru ? 'bg-[#f8faff]' : ''}`}
                                >
                                    <span className={`mt-0.5 grid h-8 w-8 flex-none place-items-center rounded-full ${lv.soft}`}>
                                        <Ico d={IKON[n.type] ?? IKON.bell} className="h-4 w-4" />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-start justify-between gap-2">
                                            <span className={`text-[13px] leading-snug text-[#16202e] ${baru ? 'font-semibold' : 'font-medium text-[#4a5668]'}`}>{n.title}</span>
                                            {baru && <i className={`mt-1.5 h-2 w-2 flex-none rounded-full ${lv.dot}`} />}
                                        </span>
                                        <span className="mt-0.5 block text-xs leading-snug text-[#5f6b7c]">{n.detail}</span>
                                        <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${lv.soft}`}>{lv.label}</span>
                                    </span>
                                </Link>
                            );
                        })}
                    </div>

                    <div className="flex items-center justify-between border-t border-[#e2e7ef] bg-[#fafbfd] px-4 py-2 text-xs text-[#5f6b7c]">
                        <span>Budget · PO menggantung · Lisensi</span>
                        <button type="button" onClick={() => muat(true)} className="font-medium text-[#1f5fbf] hover:underline">
                            Perbarui
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}