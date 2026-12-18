import { Link, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const KUNCI = 'password-popup-seen';

const IKON = 'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z';

function Ikon({ className }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={IKON} />
        </svg>
    );
}

function info() {
    const p = usePage().props.auth?.password;
    if (!p?.peringatan) return null;
    const sisa = p.sisa_hari;
    return {
        sisa,
        kritis: sisa <= 2,
        kapan: sisa <= 0 ? 'today' : sisa === 1 ? 'tomorrow' : `in ${sisa} days`,
        tgl: new Date(p.berakhir).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    };
}

// Popup besar: muncul sekali setiap login (per sesi browser).
function Popup({ d }) {
    const ref = useRef(null);
    const sudah = (() => {
        try {
            return sessionStorage.getItem(KUNCI) === '1';
        } catch {
            return false;
        }
    })();
    const [buka, setBuka] = useState(!sudah && !route().current('profile.*'));

    useEffect(() => {
        const el = ref.current;
        if (el && buka && !el.open) el.showModal();
    }, [buka]);

    const tutup = () => {
        setBuka(false);
        try {
            sessionStorage.setItem(KUNCI, '1');
        } catch {
            /* abaikan */
        }
        ref.current?.open && ref.current.close();
    };

    if (!buka) return null;

    const warna = d.kritis ? { bulat: 'bg-red-100 text-red-600', angka: 'text-red-600' } : { bulat: 'bg-amber-100 text-amber-600', angka: 'text-amber-600' };

    return (
        <dialog ref={ref} onClose={tutup} className="m-auto w-[min(440px,92vw)] overflow-hidden rounded-2xl border-0 bg-white p-0 text-center shadow-2xl backdrop:bg-black/55">
            <div className="px-7 pb-6 pt-8">
                <div className={`mx-auto grid h-16 w-16 place-items-center rounded-full ${warna.bulat}`}>
                    <Ikon className="h-8 w-8" />
                </div>
                <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7a8798]">Password expiry notice</p>
                <div className={`mt-1 text-[44px] font-extrabold leading-none ${warna.angka}`}>
                    {d.sisa <= 0 ? 'Today' : d.sisa === 1 ? '1 day left' : `${d.sisa} days left`}
                </div>
                <p className="mt-4 text-[15px] leading-relaxed text-[#16202e]">
                    Your password will expire <b>{d.kapan}</b> ({d.tgl}). Please change it before then. After it expires, you will be
                    forced to change it before you can use the system.
                </p>
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                    <Link
                        href={route('profile.edit')}
                        onClick={tutup}
                        className="rounded-lg bg-[#0f2547] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1b3a6b]"
                    >
                        Change password now
                    </Link>
                    <button
                        type="button"
                        onClick={tutup}
                        className="rounded-lg border border-[#d5dce7] bg-white px-6 py-3 text-sm font-semibold text-[#4a5668] hover:bg-[#f4f6fa]"
                    >
                        Remind me later
                    </button>
                </div>
            </div>
        </dialog>
    );
}

export default function PasswordBanner() {
    const d = info();
    if (!d) return null;

    const kelas = d.kritis
        ? 'border-red-300 bg-red-50 text-red-900 [&_.pita]:bg-red-600'
        : 'border-amber-300 bg-amber-50 text-amber-900 [&_.pita]:bg-amber-500';

    return (
        <>
            <Popup d={d} />
            <div className={`relative mb-5 flex items-center gap-4 overflow-hidden rounded-xl border py-4 pl-6 pr-5 shadow-sm ${kelas}`}>
                <span className="pita absolute inset-y-0 left-0 w-1.5" />
                <Ikon className={`h-8 w-8 flex-none ${d.kritis ? 'animate-pulse text-red-600' : 'text-amber-600'}`} />
                <div className="flex-1 text-[15px] leading-snug">
                    <div className="text-base font-extrabold">Your password will expire {d.kapan} ({d.tgl})</div>
                    <div className="mt-0.5">Please change it before then. Otherwise you will be locked into the change-password screen.</div>
                </div>
                <Link
                    href={route('profile.edit')}
                    className={`flex-none rounded-lg px-4 py-2.5 text-sm font-bold text-white ${d.kritis ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700'}`}
                >
                    Change password now
                </Link>
            </div>
        </>
    );
}