import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Badge from '@/Components/Badge';
import DetailModal from '@/Components/DetailModal';
import TombolEkspor from '@/Components/TombolEkspor';
import FilterChips from '@/Components/FilterChips';
import { BarisKosong, tbl } from '@/Components/Table';
import { detailPo } from '@/lib/detail';
import { fmt, rupiah } from '@/lib/format';
import { kolomPo } from '@/lib/kolom';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { cocok, useQuery } from '@/lib/search';

const STATUS_PR = ['PR RAISED', 'WAITING APPROVAL', 'APPROVED'];
const WARNA_PR = { 'PR RAISED': 'blue', 'WAITING APPROVAL': 'amber', APPROVED: 'green' };

// Status PR; berkedip kalau PR belum APPROVED supaya mudah terlihat.
function StatusPr({ status }) {
    const belum = status !== 'APPROVED';
    return (
        <span className={`inline-flex items-center gap-1.5 ${belum ? 'animate-pulse' : ''}`}>
            {belum && <span className="h-2 w-2 rounded-full bg-amber-ink" />}
            <Badge warna={WARNA_PR[status] ?? 'blue'}>{status}</Badge>
        </span>
    );
}

// Filter status PR berbentuk dropdown, tampilannya sama dengan chip filter lain.
function FilterStatusPr({ value, onChange, rows }) {
    const opsi = [
        ['all', 'Semua status PR', rows.length],
        ...STATUS_PR.map((s) => [s, s, rows.filter((r) => r.pr_status === s).length]),
    ];
    const aktif = value !== 'all';

    return (
        <div className="relative">
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                aria-label="Filter status PR"
                className={
                    'min-h-[40px] cursor-pointer appearance-none rounded-full border bg-none py-0 pl-4 pr-9 text-sm font-medium focus:ring-2 focus:ring-acc/20 ' +
                    (aktif ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink')
                }
            >
                {opsi.map(([k, label, jumlah]) => (
                    <option key={k} value={k}>
                        {label} ({jumlah})
                    </option>
                ))}
            </select>
            <svg
                viewBox="0 0 24 24"
                className={`pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${aktif ? 'text-white' : 'text-ink'}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M6 9l6 6 6-6" />
            </svg>
        </div>
    );
}

export default function Index({ rows }) {
    const [filter, setFilter] = useState('all');
    const [filterPr, setFilterPr] = useState('all');
    const [detail, setDetail] = useState(null);

    const q = useQuery();

    const tampil = rows.filter(
        (r) =>
            (filter === 'all' || (filter === 'done' ? r.done : !r.done)) &&
            (filterPr === 'all' || r.pr_status === filterPr) &&
            cocok(q, r.pr_no, r.pr_status, r.po_no, r.name, r.sub, r.project, r.sow, r.capex_no),
    );
    return (
        <AuthenticatedLayout title="PR & PO">
            <Head title="PR & PO" />

            <FilterChips
                value={filter}
                onChange={setFilter}
                kanan={<TombolEkspor judul="PR & PO" kolom={kolomPo} rows={tampil} />}
            >
                <FilterStatusPr value={filterPr} onChange={setFilterPr} rows={rows} />
            </FilterChips>

            <div className={tbl.wrap}>
                <table className={`${tbl.table} text-[12.5px] [&_td]:px-2.5 [&_td]:py-2.5 [&_th]:px-2.5 [&_th]:py-2.5`}>
                    <thead className={tbl.thead}>
                        <tr>
                            <th className={tbl.th}>PR</th>
                            <th className={tbl.th}>PO</th>
                            <th className={tbl.th}>Pembelian</th>
                            <th className={tbl.th}>Project</th>
                            <th className={tbl.th}>Sub project</th>
                            <th className={tbl.thR}>Total PR</th>
                            <th className={tbl.thR}>Actual PO</th>
                            <th className={tbl.th}>Status PR</th>
                            <th className={tbl.th}>Status PO</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tampil.length === 0 && <BarisKosong span={9}>Belum ada data.</BarisKosong>}
                        {tampil.map((r) => (
                            <tr key={r.key} className={`${tbl.tr} cursor-pointer`} onClick={() => setDetail(detailPo(r))} title="Klik untuk lihat detail">
                                <td className={`${tbl.td} whitespace-nowrap font-medium`}>{r.pr_no}</td>
                                <td className={`${tbl.td} whitespace-nowrap font-medium`}>{r.po_no ?? '-'}</td>
                                <td className={tbl.td}>
                                    <Link href={route('project.index', { project: r.project_id })} onClick={(e) => e.stopPropagation()} className="font-semibold text-lnk hover:underline">
                                        {r.name}
                                    </Link>
                                </td>
                                <td className={tbl.td}>{r.project}</td>
                                <td className={tbl.td}>{r.sub}</td>
                                <td className={tbl.tdR}>
                                    {r.pr_totals.length
                                        ? r.pr_totals.map((t) => (
                                              <div key={t.currency}>
                                                  {t.currency} {fmt(t.total)}
                                              </div>
                                          ))
                                        : '-'}
                                </td>
                                <td className={`${tbl.tdR} font-semibold`}>{rupiah(r.actual)}</td>
                                <td className={tbl.td}>
                                    <StatusPr status={r.pr_status} />
                                </td>
                                <td className={tbl.td}>
                                    <Badge warna={!r.po_no ? 'na' : r.done ? 'green' : 'amber'}>{r.status}</Badge>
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