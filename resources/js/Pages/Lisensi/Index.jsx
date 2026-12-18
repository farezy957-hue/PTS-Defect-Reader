import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DetailModal from '@/Components/DetailModal';
import TombolEkspor from '@/Components/TombolEkspor';
import SisaWaktu from '@/Components/SisaWaktu';
import { BarisKosong, tbl } from '@/Components/Table';
import { detailLisensi } from '@/lib/detail';
import { tanggal } from '@/lib/format';
import { kolomLisensi } from '@/lib/kolom';
import { Head } from '@inertiajs/react';
import { useState } from 'react';
import { cocok, useQuery } from '@/lib/search';

export default function Index({ rows }) {
    const q = useQuery();
    const [detail, setDetail] = useState(null);
    const tampil = rows.filter((r) => cocok(q, r.item, r.jenis, r.melekat, r.lokasi, r.pr_no, r.po_no));

    return (
        <AuthenticatedLayout title="Lisensi & Garansi">
            <Head title="Lisensi & Garansi" />

            <div className="mb-4 flex justify-end">
                <TombolEkspor judul="Lisensi & Garansi" kolom={kolomLisensi} rows={tampil} />
            </div>

            <div className={tbl.wrap}>
                <table className={`${tbl.table} min-w-[1100px]`}>
                    <thead className={tbl.thead}>
                        <tr>
                            <th className={tbl.th}>Project / Sub project</th>
                            <th className={tbl.th}>PR</th>
                            <th className={tbl.th}>PO</th>
                            <th className={tbl.th}>Item</th>
                            <th className={tbl.th}>Type</th>
                            <th className={tbl.th}>Start</th>
                            <th className={tbl.th}>End</th>
                            <th className={tbl.th}>Remaining time</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tampil.length === 0 && (
                            <BarisKosong span={8}>
                                {rows.length === 0 ? 'Belum ada lisensi atau garansi.' : 'Tidak ada data yang cocok dengan pencarian.'}
                            </BarisKosong>
                        )}
                        {tampil.map((r) => (
                            <tr
                                key={r.key}
                                className={`${tbl.tr} cursor-pointer`}
                                onClick={() => setDetail(detailLisensi(r))}
                                title="Klik untuk lihat detail"
                            >
                                <td className={tbl.td}>{r.lokasi}</td>
                                <td className={`${tbl.td} whitespace-nowrap`}>{r.pr_no || '-'}</td>
                                <td className={`${tbl.td} whitespace-nowrap`}>{r.po_no || '-'}</td>
                                <td className={`${tbl.td} font-semibold`}>{r.item}</td>
                                <td className={tbl.td}>{r.jenis}</td>
                                <td className={`${tbl.td} whitespace-nowrap`}>{r.mulai ? tanggal(r.mulai) : '-'}</td>
                                <td className={`${tbl.td} whitespace-nowrap`}>{tanggal(r.berakhir)}</td>
                                <td className={tbl.td}>
                                    <SisaWaktu akhir={r.berakhir} />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <DetailModal data={detail} onClose={() => setDetail(null)} />
        </AuthenticatedLayout>
    );
}