import { tanggal } from '@/lib/format';
import { useEffect, useRef, useState } from 'react';

const BULAN = Array.from({ length: 12 }, (_, i) =>
    new Intl.DateTimeFormat('en-US', { month: 'long' }).format(new Date(2026, i, 1)),
);
const HARI = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const IKON_KALENDER = 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z';

const pad = (n) => String(n).padStart(2, '0');
const ymd = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const hariDalamBulan = (y, m) => new Date(y, m + 1, 0).getDate();
const geserBulan = ({ y, m }, n) => {
    const t = y * 12 + m + n;
    return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 };
};

function Bulan({ y, m, mulai, akhir, onPilih }) {
    const kosong = new Date(y, m, 1).getDay();
    const total = hariDalamBulan(y, m);
    const now = new Date();
    const hariIni = ymd(now.getFullYear(), now.getMonth(), now.getDate());

    return (
        <div style={{ width: 224 }}>
            <div className="text-center text-[11px] text-mut" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
                {HARI.map((h) => (
                    <span key={h} className="py-1.5">
                        {h}
                    </span>
                ))}
            </div>
            <div className="text-center" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', rowGap: 2 }}>
                {Array.from({ length: kosong }, (_, i) => (
                    <span key={`k${i}`} />
                ))}
                {Array.from({ length: total }, (_, i) => {
                    const tgl = ymd(y, m, i + 1);
                    const ujung = tgl === mulai || tgl === akhir;
                    const dalam = mulai && akhir && tgl > mulai && tgl < akhir;
                    return (
                        <button
                            key={tgl}
                            type="button"
                            onClick={() => onPilih(tgl)}
                            style={{ width: 32, height: 32 }}
                            className={
                                'mx-auto flex items-center justify-center rounded-md text-[13px] transition ' +
                                (ujung
                                    ? 'bg-[#0f2547] font-semibold text-white'
                                    : dalam
                                      ? 'bg-[#e8eefb] text-[#0f2547]'
                                      : 'text-ink hover:bg-surface') +
                                (tgl === hariIni && !ujung ? ' ring-1 ring-[#0f2547]/50' : '')
                            }
                        >
                            {i + 1}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

// Filter periode: "By month" (pilih bulan + tahun) atau "Rentang tanggal" (kalender dua bulan).
export default function PeriodePicker({ dari, sampai, onChange }) {
    const ref = useRef(null);
    const [open, setOpen] = useState(false);
    const [mode, setMode] = useState('bulan');
    const [bulan, setBulan] = useState(new Date().getMonth());
    const [tahun, setTahun] = useState(new Date().getFullYear());
    const [mulai, setMulai] = useState('');
    const [akhir, setAkhir] = useState('');
    const [tampil, setTampil] = useState({ y: new Date().getFullYear(), m: new Date().getMonth() });

    useEffect(() => {
        if (!open) return;
        const tutup = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
        const esc = (e) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('mousedown', tutup);
        document.addEventListener('keydown', esc);
        return () => {
            document.removeEventListener('mousedown', tutup);
            document.removeEventListener('keydown', esc);
        };
    }, [open]);

    const buka = () => {
        if (!open) {
            const acuan = dari ? new Date(dari) : new Date();
            setMulai(dari || '');
            setAkhir(sampai || '');
            setBulan(acuan.getMonth());
            setTahun(acuan.getFullYear());
            setTampil({ y: acuan.getFullYear(), m: acuan.getMonth() });
        }
        setOpen(!open);
    };

    const terapkanBulan = () => {
        onChange({ dari: ymd(tahun, bulan, 1), sampai: ymd(tahun, bulan, hariDalamBulan(tahun, bulan)) });
        setOpen(false);
    };

    const bersihkan = () => {
        onChange({ dari: '', sampai: '' });
        setMulai('');
        setAkhir('');
        setOpen(false);
    };

    const pilihHari = (tgl) => {
        if (!mulai || akhir) {
            setMulai(tgl);
            setAkhir('');
        } else if (tgl < mulai) {
            setMulai(tgl);
        } else {
            setAkhir(tgl);
        }
    };

    const selesai = () => {
        if (mulai) onChange({ dari: mulai, sampai: akhir || mulai });
        setOpen(false);
    };

    const tahunNow = new Date().getFullYear();
    const daftarTahun = Array.from({ length: 6 }, (_, i) => tahunNow - 4 + i);
    const kedua = geserBulan(tampil, 1);
    const label = dari && sampai ? (dari === sampai ? tanggal(dari) : `${tanggal(dari)} – ${tanggal(sampai)}`) : 'Period';
    const tombolMode = (aktif) =>
        'min-h-[32px] flex-1 whitespace-nowrap rounded-lg border px-3 text-[13px] font-medium ' +
        (aktif ? 'border-[#0f2547] bg-[#0f2547] text-white' : 'border-line bg-white text-ink hover:bg-surface');

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={buka}
                className="flex min-h-[38px] items-center gap-2 rounded-lg border border-line bg-white px-3 text-[13px] text-ink hover:bg-surface"
            >
                <span className={dari && sampai ? '' : 'text-mut'}>{label}</span>
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-mut" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={IKON_KALENDER} />
                </svg>
            </button>

            {open && (
                <div
                    className="absolute left-0 top-full z-30 mt-1.5 rounded-xl border border-line bg-white p-3 shadow-lg"
                    style={{ width: mode === 'rentang' ? 'min(520px, 92vw)' : 260, maxWidth: '92vw' }}
                >
                    <div className="mb-2 text-[10.5px] font-bold uppercase tracking-wide text-mut">Period</div>
                    <div className="mb-3 flex gap-2">
                        <button type="button" className={tombolMode(mode === 'bulan')} onClick={() => setMode('bulan')}>
                            By Month
                        </button>
                        <button type="button" className={tombolMode(mode === 'rentang')} onClick={() => setMode('rentang')}>
                            Date Range
                        </button>
                    </div>

                    {mode === 'bulan' ? (
                        <>
                            <div className="flex gap-2">
                                <select
                                    value={bulan}
                                    onChange={(e) => setBulan(Number(e.target.value))}
                                    aria-label="Month"
                                    style={{ paddingRight: 32 }}
                                    className="min-h-[36px] flex-1 rounded-lg border border-line bg-white pl-2.5 text-[13px] capitalize text-ink"
                                >
                                    {BULAN.map((b, i) => (
                                        <option key={b} value={i} className="capitalize">
                                            {b}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    value={tahun}
                                    onChange={(e) => setTahun(Number(e.target.value))}
                                    aria-label="Year"
                                    style={{ width: 96, paddingRight: 32 }}
                                    className="min-h-[36px] rounded-lg border border-line bg-white pl-2.5 text-[13px] text-ink"
                                >
                                    {daftarTahun.map((t) => (
                                        <option key={t} value={t}>
                                            {t}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="mt-3 flex items-center justify-between">
                                <button type="button" onClick={bersihkan} className="px-2 text-[13px] text-mut hover:text-ink">
                                    Clear
                                </button>
                                <button
                                    type="button"
                                    onClick={terapkanBulan}
                                    className="min-h-[34px] rounded-lg bg-[#0f2547] px-4 text-[13px] font-semibold text-white"
                                >
                                    Apply
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="mb-3 flex min-h-[36px] items-center gap-2 whitespace-nowrap rounded-lg border border-line bg-surface px-3 text-[13px] text-mut">
                                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                    <path d={IKON_KALENDER} />
                                </svg>
                                {mulai ? `${tanggal(mulai)} – ${akhir ? tanggal(akhir) : '…'}` : 'Select a date range'}
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 24, rowGap: 12 }}>
                                <div>
                                    <div className="mb-1 flex items-center justify-between">
                                        <button
                                            type="button"
                                            onClick={() => setTampil(geserBulan(tampil, -1))}
                                            aria-label="Previous month"
                                            style={{ width: 28, height: 28 }}
                                            className="flex items-center justify-center rounded-md text-mut hover:bg-surface"
                                        >
                                            ‹
                                        </button>
                                        <span className="whitespace-nowrap text-[13px] font-semibold capitalize text-[#0f2547]">
                                            {BULAN[tampil.m]} {tampil.y}
                                        </span>
                                        <span style={{ width: 28 }} />
                                    </div>
                                    <Bulan y={tampil.y} m={tampil.m} mulai={mulai} akhir={akhir} onPilih={pilihHari} />
                                </div>
                                <div>
                                    <div className="mb-1 flex items-center justify-between">
                                        <span style={{ width: 28 }} />
                                        <span className="whitespace-nowrap text-[13px] font-semibold capitalize text-[#0f2547]">
                                            {BULAN[kedua.m]} {kedua.y}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setTampil(geserBulan(tampil, 1))}
                                            aria-label="Next month"
                                            style={{ width: 28, height: 28 }}
                                            className="flex items-center justify-center rounded-md text-mut hover:bg-surface"
                                        >
                                            ›
                                        </button>
                                    </div>
                                    <Bulan y={kedua.y} m={kedua.m} mulai={mulai} akhir={akhir} onPilih={pilihHari} />
                                </div>
                            </div>

                            <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                                <button type="button" onClick={bersihkan} className="px-2 text-[13px] text-mut hover:text-ink">
                                    Clear
                                </button>
                                <button
                                    type="button"
                                    onClick={selesai}
                                    disabled={!mulai}
                                    className="min-h-[34px] rounded-lg bg-[#0f2547] px-4 text-[13px] font-semibold text-white disabled:opacity-40"
                                >
                                    Done
                                </button>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}