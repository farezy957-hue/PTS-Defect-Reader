import { fmt } from '@/lib/format';

// Kotak merah "budget tidak cukup" + tombol Tambah anggaran.
// kebutuhan = tambahan kebutuhan (IDR) dari form ini, sisa = sisa budget sub project saat ini (IDR).
export default function PeringatanBudget({ kebutuhan, sisa, pesanServer, onTambah }) {
    const sisaPositif = Math.max(sisa, 0);
    const kurang = kebutuhan > 0 && kebutuhan > sisa ? kebutuhan - sisaPositif : 0;

    if (kurang <= 0 && !pesanServer) return null;

    return (
        <div
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-lg border border-red-ink/30 bg-red-soft px-3 py-1.5 text-[13px] text-red-ink"
            role="alert"
        >
            <span className="min-w-0">
                {kurang > 0 ? (
                    <>
                        <b>Budget kurang Rp {fmt(kurang)}</b>
                        <span className="text-red-ink/80">
                            {' '}
                            · sisa Rp {fmt(sisaPositif)} · kebutuhan Rp {fmt(kebutuhan)}
                        </span>
                    </>
                ) : (
                    <b>{pesanServer}</b>
                )}
            </span>
            {onTambah && (
                <button
                    type="button"
                    onClick={onTambah}
                    className="min-h-[28px] shrink-0 rounded-md border border-red-ink/40 bg-white px-2.5 text-xs font-semibold text-red-ink hover:bg-red-soft"
                >
                    + Tambah anggaran
                </button>
            )}
        </div>
    );
}

// Kebutuhan (IDR) satu atau banyak item form. Item REJECTED dan item yang sudah dipakai PO tidak dihitung.
export function hitungKebutuhan(items, usdRate, dipakaiPo = new Set()) {
    const rate = Number(usdRate || 15500);
    return items
        .filter((i) => i.status !== 'REJECTED' && !(i.id && dipakaiPo.has(i.id)))
        .reduce((a, i) => a + Number(i.qty || 0) * Number(i.price || 0) * (i.currency === 'USD' ? rate : 1), 0);
}