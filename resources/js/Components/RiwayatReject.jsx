import Badge from '@/Components/Badge';
import { fmt, tanggal } from '@/lib/format';
import { useIzin } from '@/lib/izin';
import { useState } from 'react';

const dasar = 'min-h-[30px] rounded-md border border-line bg-white px-2.5 text-xs font-medium hover:bg-surface';

// Riwayat item PR yang di-reject untuk satu project (semua sub project).
// `daftar` = [{ item, pr, sub }] urut terbaru dulu.
export default function RiwayatReject({ daftar, onHapus }) {
    const { kelola } = useIzin();
    const [buka, setBuka] = useState(false);

    if (daftar.length === 0) return null;

    return (
        <div className="mt-3 rounded-xl border border-red-ink/20 bg-red-soft/40 p-3.5">
            <button
                type="button"
                onClick={() => setBuka(!buka)}
                className="flex w-full items-center justify-between gap-3 text-left"
            >
                <span className="flex items-center gap-2 text-[13px] font-semibold text-red-ink">
                    Riwayat item yang di-reject
                    <Badge warna="red">{daftar.length}</Badge>
                </span>
                <span className="text-xs font-medium text-mut">{buka ? 'Tutup' : 'Lihat'}</span>
            </button>

            {buka && (
                <div className="mt-3 space-y-2">
                    {daftar.map(({ item, pr, sub }) => (
                        <div key={item.id} className="rounded-lg border border-line bg-white p-3">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <b>PR {pr.no}</b>
                                        <Badge warna="red">REJECTED</Badge>
                                        <span className="text-ink">{item.description || '-'}</span>
                                    </div>
                                    <div className="mt-1 text-xs text-mut">
                                        {sub.kind} {sub.code} · {fmt(item.qty)} {item.uom || ''} × {fmt(item.price)} {item.currency} ={' '}
                                        {item.currency} {fmt(Number(item.qty) * Number(item.price))}
                                    </div>
                                    <div className="mt-1.5 text-[13px] text-ink">
                                        <span className="font-semibold">Alasan:</span> {item.reject_reason || '-'}
                                    </div>
                                    <div className="mt-0.5 text-xs text-mut">
                                        Di-reject {tanggal(item.rejected_at)}
                                        {item.rejected_by ? ` oleh ${item.rejected_by}` : ''}
                                    </div>
                                </div>
                                {kelola && (
                                    <div className="flex gap-1.5">
                                        <button className={`${dasar} text-red-ink`} onClick={() => onHapus(item)}>
                                            Hapus
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                    <div className="px-1 text-xs text-mut">
                        Untuk menaikkan lagi, buat PR baru dengan nomor yang berbeda.
                    </div>
                </div>
            )}
        </div>
    );
}