import { cetak, unduhXlsx } from '@/lib/ekspor';
import { useEffect, useRef, useState } from 'react';

const Ikon = ({ d }) => (
    <svg viewBox="0 0 24 24" className="h-4 w-4 flex-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
    </svg>
);

const item =
    'flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-medium text-ink hover:bg-surface';

// Satu tombol menu dropdown berisi: Excel, Cetak / PDF, dan (kalau `onImpor` diberikan) Import CSV.
// Yang diekspor = baris yang sedang tampil (sudah kena filter / pencarian).
export default function TombolEkspor({ judul, kolom, rows, info = '', onImpor = null }) {
    const [buka, setBuka] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        if (!buka) return;
        const tutup = (e) => {
            if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) setBuka(false);
        };
        document.addEventListener('mousedown', tutup);
        document.addEventListener('keydown', tutup);
        return () => {
            document.removeEventListener('mousedown', tutup);
            document.removeEventListener('keydown', tutup);
        };
    }, [buka]);

    const jalankan = (fn) => () => {
        setBuka(false);
        fn();
    };

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={buka}
                onClick={() => setBuka(!buka)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-surface"
            >
                <Ikon d="M12 3v12M7 10l5 5 5-5M5 21h14" />
                {onImpor ? 'Ekspor / Impor' : 'Ekspor'}
                <svg viewBox="0 0 24 24" className={`h-4 w-4 transition ${buka ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9l6 6 6-6" />
                </svg>
            </button>

            {buka && (
                <div
                    role="menu"
                    className="absolute right-0 z-30 mt-1.5 w-52 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-xl"
                >
                    <button role="menuitem" type="button" className={item} onClick={jalankan(() => unduhXlsx({ judul, sheet: judul, kolom, rows }))}>
                        <Ikon d="M4 4h16v16H4zM4 10h16M10 4v16" />
                        Unduh Excel (.xlsx)
                    </button>
                    <button role="menuitem" type="button" className={item} onClick={jalankan(() => cetak({ judul, kolom, rows, info }))}>
                        <Ikon d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z" />
                        Cetak / simpan PDF
                    </button>
                    {onImpor && (
                        <>
                            <div className="my-1 border-t border-line" />
                            <button role="menuitem" type="button" className={item} onClick={jalankan(onImpor)}>
                                <Ikon d="M12 21V9M7 14l5-5 5 5M5 3h14" />
                                Import CSV
                            </button>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}