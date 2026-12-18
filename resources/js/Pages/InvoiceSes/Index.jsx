import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Badge from '@/Components/Badge';
import DetailModal from '@/Components/DetailModal';
import TombolEkspor from '@/Components/TombolEkspor';
import FilterChips from '@/Components/FilterChips';
import { BarisKosong, tbl } from '@/Components/Table';
import { detailPo } from '@/lib/detail';
import { tanggal } from '@/lib/format';
import { kolomInvoice } from '@/lib/kolom';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { cocok, useQuery } from '@/lib/search';

function Sel({ d, ya = 'Ya' }) {
    if (!d.on) return <Badge warna="na">N/A</Badge>;
    return <Badge warna={d.ada ? 'green' : 'amber'}>{d.ada ? ya : 'Belum'}</Badge>;
}

export default function Index({ rows }) {
    const [filter, setFilter] = useState('all');
    const [detail, setDetail] = useState(null);

        const q = useQuery();

    const tampil = rows.filter(
        (r) =>
            (filter === 'all' || (filter === 'done' ? r.done : !r.done)) &&
            cocok(q, r.pr_no, r.po_no, r.name, r.sub, r.project, r.sow, r.capex_no),
    );

    return (
        <AuthenticatedLayout title="Invoice & SES">
            <Head title="Invoice & SES" />

            <FilterChips
                value={filter}
                onChange={setFilter}
                kanan={<TombolEkspor judul="Invoice & SES" kolom={kolomInvoice} rows={tampil} />}
            />

            <div className={tbl.wrap}>
                <table className={`${tbl.table} min-w-[1100px]`}>
                    <thead className={tbl.thead}>
                        <tr>
                            <th className={tbl.th}>PO / Pembelian</th>
                            <th className={tbl.th}>Sub project</th>
                            <th className={tbl.th}>PR</th>
                            <th className={tbl.th}>RFC</th>
                            <th className={tbl.th}>Kontrak</th>
                            <th className={tbl.th}>GR</th>
                            <th className={tbl.th}>Invoice</th>
                            <th className={tbl.th}>SES</th>
                            <th className={tbl.th}>Tahap berikutnya</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tampil.length === 0 && <BarisKosong span={9}>Belum ada data.</BarisKosong>}
                        {tampil.map((r) => (
                            <tr key={r.id} className={`${tbl.tr} cursor-pointer`} onClick={() => setDetail(detailPo(r))} title="Klik untuk lihat detail">
                                <td className={tbl.td}>
                                    <Link href={route('project.index', { project: r.project_id })} onClick={(e) => e.stopPropagation()} className="font-semibold text-lnk hover:underline">
                                        {r.name}
                                    </Link>
                                    <div className={tbl.sub}>PO {r.po_no}</div>
                                </td>
                                <td className={`${tbl.td} whitespace-nowrap`}>{r.sub}</td>
                                <td className={`${tbl.td} whitespace-nowrap`}>
                                    <div className="font-medium">{r.pr_no}</div>
                                    <div className={tbl.sub}>{r.pr_status}</div>
                                </td>
                                <td className={tbl.td}>
                                    <Sel d={r.docs.rfc} />
                                </td>
                                <td className={tbl.td}>
                                    <Sel d={r.docs.ctr} />
                                </td>
                                <td className={tbl.td}>
                                    <Sel d={r.docs.gr} />
                                </td>
                                <td className={tbl.td}>
                                    <Sel d={r.docs.inv} />
                                </td>
                                <td className={tbl.td}>
                                    <Sel d={r.docs.ses} ya={r.ses_date ? `Done ${tanggal(r.ses_date)}` : 'Done'} />
                                </td>
                                <td className={tbl.td}>
                                    <Badge warna={r.done ? 'green' : 'amber'}>{r.status}</Badge>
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