import Badge from '@/Components/Badge';
import { fmt, rupiah } from '@/lib/format';
import { useState } from 'react';

const waktu = (d) =>
    d
        ? new Date(d).toLocaleString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : '-';

function BarisItem({ b }) {
    const ambil = b.arah === '-';

    return (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-white px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
                <Badge warna={ambil ? 'red' : 'green'}>{ambil ? 'Diambil' : 'Ditambah'}</Badge>
                <span className="min-w-0 truncate text-[13px] font-medium text-ink">{b.label}</span>
            </div>
            <div className="text-right text-xs text-mut">
                <div className={`text-[13px] font-semibold ${ambil ? 'text-red-ink' : 'text-green-ink'}`}>
                    {ambil ? '−' : '+'} {rupiah(b.amount)}
                </div>
                <div>
                    Harga/item {b.currency} {fmt(b.harga_sebelum)} → {fmt(b.harga_sesudah)}
                </div>
            </div>
        </div>
    );
}

function Entri({ e }) {
    const [buka, setBuka] = useState(false);
    const item = e.tipe === 'item';
    const masuk = e.arah === 'masuk';

    const badge = item ? (
        <Badge warna="amber">Swap antar item</Badge>
    ) : masuk ? (
        <Badge warna="green">Budget masuk</Badge>
    ) : (
        <Badge warna="red">Budget keluar</Badge>
    );

    const ringkas = item
        ? e.baris.some((b) => b.arah === '+')
          ? `${e.baris.filter((b) => b.arah === '-').length} item dikurangi → ${e.baris.filter((b) => b.arah === '+').length} item ditambah`
          : `${e.baris.length} item dikurangi → dikembalikan ke sisa budget`
        : masuk
          ? `Dari ${e.dari}`
          : `Ke ${e.ke}`;

    return (
        <div className="rounded-lg border border-line bg-white">
            <button
                type="button"
                onClick={() => setBuka(!buka)}
                className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-left"
            >
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                    {badge}
                    <span className="text-[13px] font-semibold text-ink">{rupiah(item ? e.total : e.amount)}</span>
                    <span className="text-xs text-mut">{ringkas}</span>
                </span>
                <span className="flex items-center gap-2 text-xs text-mut">
                    {waktu(e.waktu)}
                    <span className="font-medium">{buka ? 'Tutup' : 'Detail'}</span>
                </span>
            </button>

            {buka && (
                <div className="space-y-1.5 border-t border-line px-3 py-2.5">
                    {item ? (
                        <>
                            {[...e.baris]
                                .sort((a, b) => (a.arah === b.arah ? 0 : a.arah === '-' ? -1 : 1))
                                .map((b, i) => (
                                    <BarisItem key={i} b={b} />
                                ))}
                        </>
                    ) : (
                        <div className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-[13px]">
                            <b className="text-ink">{e.dari}</b>
                            <span className="text-mut">→</span>
                            <b className="text-ink">{e.ke}</b>
                            <span className="ml-auto font-semibold text-ink">{rupiah(e.amount)}</span>
                        </div>
                    )}
                    <div className="pt-1 text-xs text-mut">
                        Oleh {e.oleh || '-'}
                        {e.catatan ? ` · Catatan: ${e.catatan}` : ''}
                    </div>
                </div>
            )}
        </div>
    );
}

// Riwayat swap budget satu source of fund: swap antar item dan perpindahan budget dari/ke source of fund lain.
// `daftar` = entri dari backend (terbaru dulu).
export default function RiwayatSwap({ daftar }) {
    const [buka, setBuka] = useState(false);

    if (daftar.length === 0) return null;

    return (
        <div className="rounded-lg border border-line bg-surface/60 p-3">
            <button
                type="button"
                onClick={() => setBuka(!buka)}
                className="flex w-full items-center justify-between gap-3 text-left"
            >
                <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                    Riwayat swap budget
                    <Badge warna="blue">{daftar.length}</Badge>
                </span>
                <span className="text-xs font-medium text-mut">{buka ? 'Tutup' : 'Lihat'}</span>
            </button>

            {buka && (
                <div className="mt-3 space-y-2">
                    {daftar.map((e) => (
                        <Entri key={e.key} e={e} />
                    ))}
                </div>
            )}
        </div>
    );
}