import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Badge from '@/Components/Badge';
import DetailModal from '@/Components/DetailModal';
import { rupiah, tanggal } from '@/lib/format';
import { BarisKosong, tbl } from '@/Components/Table';
import { cocok, useQuery } from '@/lib/search';
import { Head } from '@inertiajs/react';
import { useState } from 'react';

const FILTER = [
    ['all', 'Semua'],
    ['Project', 'Project'],
    ['Source of fund', 'Source of fund'],
];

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

const teks = (v) => (v === null || v === undefined || v === '' ? '-' : v);
const oleh = (v) => v || 'Tidak tercatat';

// Isi popup saat baris diklik (bentuk sama dengan lib/detail.jsx).
function detailBaris(r) {
    const d = r.detail;
    const umum = {
        judul: 'Pencatatan',
        isi: [
            ['Dibuat pada', waktu(r.waktu)],
            ['Dibuat oleh', oleh(r.oleh)],
            ['Terakhir diubah', waktu(d.diubah)],
        ],
    };

    if (r.jenis === 'Project') {
        return {
            judul: r.nama,
            sub: `Project · ${(d.tipe_budget ?? []).join(' + ') || '-'}`,
            bagian: [
                umum,
                {
                    judul: 'Anggaran (semua source of fund)',
                    isi: [
                        ['Budget', rupiah(d.budget)],
                        ['Actual (PO)', rupiah(d.actual)],
                        ['Sisa', rupiah(d.budget - d.actual)],
                        ['Jumlah source of fund', d.subs.length],
                        ['Jumlah PR', d.jumlah_pr],
                        ['Jumlah PO', d.jumlah_po],
                    ],
                },
                ...(d.subs.length
                    ? [
                          {
                              judul: 'Source of fund di project ini',
                              isi: d.subs.map((s) => [
                                  `${s.nama} (${s.tipe})`,
                                  `${rupiah(s.budget)} · dibuat ${waktu(s.waktu)} oleh ${oleh(s.oleh)}`,
                              ]),
                          },
                      ]
                    : []),
            ],
        };
    }

    return {
        judul: r.nama,
        sub: `Source of fund · Project ${r.induk} · ${r.tipe}`,
        bagian: [
            umum,
            {
                judul: 'Identitas',
                isi: [
                    ['Jenis', teks(d.kind)],
                    ['Kode', teks(d.code)],
                    ['No. CAPEX', teks(d.capex_no)],
                    ['Cost center', teks(d.cost_center)],
                    ['Kurs USD', d.usd_rate ? rupiah(d.usd_rate) : '-'],
                ],
            },
            {
                judul: 'Anggaran',
                isi: [
                    ['Budget', rupiah(d.budget)],
                    ['Actual (PO)', rupiah(d.actual)],
                    ['Terikat (actual + estimasi item belum ber-PO)', rupiah(d.komit)],
                    ['Sisa budget', rupiah(d.budget - d.komit)],
                    ['Total tambahan anggaran', `${rupiah(d.tambahan)} (${d.jumlah_tambahan}x)`],
                ],
            },
            {
                judul: 'Aktivitas',
                isi: [
                    ['Jumlah PR', d.jumlah_pr],
                    ['Jumlah PO', d.jumlah_po],
                    ['Swap antar item', `${d.swap_item}x`],
                    ['Budget masuk/keluar (antar source of fund)', `${d.swap_project}x`],
                ],
            },
            ...(d.warranty_kind || d.warranty_end
                ? [
                      {
                          judul: 'Masa berlaku',
                          isi: [
                              ['Jenis', teks(d.warranty_kind)],
                              ['Mulai', tanggal(d.warranty_start)],
                              ['Berakhir', tanggal(d.warranty_end)],
                          ],
                      },
                  ]
                : []),
        ],
    };
}

export default function Index({ rows }) {
    const q = useQuery();
    const [detail, setDetail] = useState(null);
    const [jenis, setJenis] = useState('all');

    const tampil = rows
        .filter((r) => jenis === 'all' || r.jenis === jenis)
        .filter((r) => cocok(q, r.nama, r.induk, r.tipe, r.oleh, r.jenis));

    return (
        <AuthenticatedLayout title="Riwayat">
            <Head title="Riwayat" />

            <div className="mb-3.5 text-[13px] text-mut">
                Kapan setiap project dan source of fund dibuat, dan oleh siapa.
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
                {FILTER.map(([k, label]) => (
                    <button
                        key={k}
                        onClick={() => setJenis(k)}
                        className={
                            'min-h-[40px] rounded-full border px-4 text-sm font-medium ' +
                            (jenis === k ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink')
                        }
                    >
                        {label}
                    </button>
                ))}
            </div>

            <div className={tbl.wrap}>
                <table className={`${tbl.table} min-w-[760px]`}>
                    <thead className={tbl.thead}>
                        <tr>
                            <th className={tbl.th}>Tanggal dibuat</th>
                            <th className={tbl.th}>Jenis</th>
                            <th className={tbl.th}>Nama</th>
                            <th className={tbl.th}>Tipe budget</th>
                            <th className={tbl.th}>Dibuat oleh</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tampil.length === 0 ? (
                            <BarisKosong span={5}>Belum ada data.</BarisKosong>
                        ) : (
                            tampil.map((r) => (
                                <tr
                                    key={r.key}
                                    className={`${tbl.tr} cursor-pointer`}
                                    onClick={() => setDetail(detailBaris(r))}
                                >
                                    <td className={`${tbl.td} whitespace-nowrap`}>{waktu(r.waktu)}</td>
                                    <td className={tbl.td}>
                                        <Badge warna={r.jenis === 'Project' ? 'blue' : 'amber'}>{r.jenis}</Badge>
                                    </td>
                                    <td className={tbl.td}>
                                        <b>{r.nama}</b>
                                        {r.induk && <div className={tbl.sub}>Project {r.induk}</div>}
                                    </td>
                                    <td className={tbl.td}>{r.tipe || '-'}</td>
                                    <td className={tbl.td}>
                                        {r.oleh || <span className="text-mut">Tidak tercatat</span>}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <DetailModal data={detail} onClose={() => setDetail(null)} />
        </AuthenticatedLayout>
    );
}