import Badge from '@/Components/Badge';
import { rupiah } from '@/lib/format';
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

function Baris({ e }) {
    const masuk = e.arah === 'masuk';

    return (
        <li className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-white px-3 py-2">
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                    <Badge warna={masuk ? 'green' : 'red'}>{masuk ? 'Budget masuk' : 'Budget keluar'}</Badge>
                    <Badge warna={e.jalur === 'jenis' ? 'blue' : 'amber'}>{e.jalur === 'jenis' ? 'Antar jenis' : 'Antar project'}</Badge>
                    <span className="min-w-0 truncate text-[13px] font-medium text-ink">
                        {masuk ? 'Dari' : 'Ke'} {e.lawan}
                        {e.jalur === 'project' && e.lawan_project ? ` (${e.lawan_project})` : ''}
                    </span>
                </div>
                <div className="mt-1 text-xs text-mut">
                    {waktu(e.waktu)} · oleh {e.oleh || '-'}
                    {e.catatan ? ` · ${e.catatan}` : ''}
                </div>
            </div>
            <b className={`text-[13px] ${masuk ? 'text-green-ink' : 'text-red-ink'}`}>
                {masuk ? '+' : '−'} {rupiah(e.amount)}
            </b>
        </li>
    );
}

// Riwayat swap budget satu source of fund (terbaru dulu): budget yang masuk dari / keluar ke source of fund lain.
export default function RiwayatSwap({ daftar = [] }) {
    const [buka, setBuka] = useState(false);

    if (daftar.length === 0) return null;

    return (
        <div className="mt-2 rounded-lg border border-line bg-white p-3">
            <button type="button" onClick={() => setBuka(!buka)} className="flex w-full items-center justify-between gap-3 text-left">
                <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                    Riwayat swap budget
                    <Badge warna="blue">{daftar.length}</Badge>
                </span>
                <span className="text-xs font-medium text-mut">{buka ? 'Tutup' : 'Lihat'}</span>
            </button>

            {buka && (
                <ul className="mt-3 space-y-2">
                    {daftar.map((e) => (
                        <Baris key={e.key} e={e} />
                    ))}
                </ul>
            )}
        </div>
    );
}