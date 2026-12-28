import { fmt } from '@/lib/format';

// Kotak peringatan (kuning) "melebihi budget". Hanya peringatan: form tetap bisa disimpan, sisa budget jadi minus.
// kebutuhan = tambahan kebutuhan (IDR) dari form ini, sisa = sisa budget sub project saat ini (IDR).
export default function PeringatanBudget({ kebutuhan, sisa, pesanServer }) {
    const sisaPositif = Math.max(sisa, 0);
    const kurang = kebutuhan > 0 && kebutuhan > sisa ? kebutuhan - sisaPositif : 0;

    if (kurang <= 0 && !pesanServer) return null;

    return (
        <div
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-lg border border-amber-ink/30 bg-amber-soft px-3 py-1.5 text-[13px] text-amber-ink"
            role="alert"
        >
            <span className="min-w-0">
                {kurang > 0 ? (
                    <>
                        <b>Peringatan: melebihi budget Rp {fmt(kurang)}</b>
                        <span className="text-amber-ink/80">
                            {' '}
                            · sisa Rp {fmt(sisaPositif)} · kebutuhan Rp {fmt(kebutuhan)} · saat disimpan akan ditanya dulu, mau tetap lanjut atau tidak
                        </span>
                    </>
                ) : (
                    <b>{pesanServer}</b>
                )}
            </span>
        </div>
    );
}

// Dipanggil sebelum menyimpan. Kalau kebutuhan melebihi sisa budget, tampilkan dialog "Tetap lanjut / Batalkan".
// Mengembalikan true kalau boleh lanjut menyimpan. `konfirmasi` berasal dari useDialog().
export async function lanjutJikaMelebihi(konfirmasi, kebutuhan, sisa) {
    if (!(kebutuhan > 0 && kebutuhan > sisa)) return true;

    const sisaPositif = Math.max(sisa, 0);

    return konfirmasi({
        judul: 'Melebihi budget',
        pesan:
            `Kebutuhan Rp ${fmt(Math.round(kebutuhan))} melebihi sisa budget Rp ${fmt(Math.round(sisaPositif))}. ` +
            `Kurang Rp ${fmt(Math.round(kebutuhan - sisaPositif))}.\n\nKalau dilanjutkan, sisa budget akan minus. Tetap lanjut?`,
        ok: 'Tetap lanjut',
        batal: 'Batalkan',
        bahaya: true,
    });
}

// Kebutuhan (IDR) satu atau banyak item form. Item REJECTED dan item yang sudah dipakai PO tidak dihitung.
export function hitungKebutuhan(items, usdRate, dipakaiPo = new Set()) {
    const rate = Number(usdRate || 15500);
    return items
        .filter((i) => i.status !== 'REJECTED' && !(i.id && dipakaiPo.has(i.id)))
        .reduce((a, i) => a + Number(i.qty || 0) * Number(i.price || 0) * (i.currency === 'USD' ? rate : 1), 0);
}