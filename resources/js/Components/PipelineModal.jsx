import Badge from '@/Components/Badge';
import DetailModal from '@/Components/DetailModal';
import { BarisKosong, tbl } from '@/Components/Table';
import { detailPo } from '@/lib/detail';
import { fmt, rupiah } from '@/lib/format';
import { Link } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';

const UKURAN = 20;
const WARNA_PR = { 'PR RAISED': 'blue', 'WAITING APPROVAL': 'amber', APPROVED: 'green' };

const totalPrTeks = (r) =>
    r.pr_totals.length ? r.pr_totals.map((t) => `${t.currency} ${fmt(t.total)}`).join(' + ') : '-';

// 1 2 3 … 9 10  → daftar nomor halaman dengan titik-titik
function halaman(aktif, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const set = new Set([1, total, aktif - 1, aktif, aktif + 1]);
    const urut = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
    const hasil = [];
    urut.forEach((n, i) => {
        if (i > 0 && n - urut[i - 1] > 1) hasil.push('…');
        hasil.push(n);
    });
    return hasil;
}

// Jendela daftar detail untuk kotak pipeline: cari, export CSV, dan halaman 20 baris.
export default function PipelineModal({ open, onClose, chips = [], judul = '', rows = [], extra = null }) {
    const ref = useRef(null);
    const [q, setQ] = useState('');
    const [hal, setHal] = useState(1);
    const [detail, setDetail] = useState(null);

    useEffect(() => {
        const d = ref.current;
        if (!d) return;
        if (open && !d.open) d.showModal();
        if (!open && d.open) d.close();
    }, [open]);

    useEffect(() => {
        setQ('');
        setHal(1);
    }, [open, judul]);

    const cari = q.trim().toLowerCase();
    const tampil = useMemo(
        () =>
            !cari
                ? rows
                : rows.filter((r) =>
                      [r.pr_no, r.po_no, r.name, r.project, r.sub, r.pr_status, r.status].some((v) =>
                          String(v ?? '').toLowerCase().includes(cari),
                      ),
                  ),
        [rows, cari],
    );

    const jumlahHal = Math.max(1, Math.ceil(tampil.length / UKURAN));
    const aktif = Math.min(hal, jumlahHal);
    const mulai = (aktif - 1) * UKURAN;
    const potong = tampil.slice(mulai, mulai + UKURAN);
    const kolom = 9 + (extra ? 1 : 0);

    const ekspor = () => {
        const kepala = ['PR', 'PO', 'Pembelian', 'Project', 'Sub project', 'Total PR', 'Actual PO', 'Status PR', 'Status PO'];
        if (extra) kepala.push(extra.label);
        const baris = tampil.map((r) => {
            const b = [r.pr_no, r.po_no ?? '', r.name, r.project, r.sub, totalPrTeks(r), Math.round(r.actual), r.pr_status, r.status];
            if (extra) b.push(extra.nilai(r));
            return b;
        });
        const csv = [kepala, ...baris]
            .map((b) => b.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
            .join('\r\n');
        const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `pipeline-${judul}.csv`.replace(/[^\w.-]+/g, '-');
        a.click();
        URL.revokeObjectURL(a.href);
    };

    const chipKelas = ['bg-[#eef1f6] text-[#4a5668]', 'bg-[#e1eafd] text-[#1d4f9c]', 'bg-[#fdf0cf] text-[#8a5a05]'];

    return (
        <>
        <dialog
            ref={ref}
            onClose={onClose}
            onClick={(e) => e.target === ref.current && onClose()}
            className="m-auto max-h-[90vh] w-[min(1100px,95vw)] flex-col overflow-hidden rounded-2xl border border-line bg-white p-0 text-ink shadow-2xl open:flex backdrop:bg-black/45"
        >
            <div className="flex flex-none items-start justify-between gap-4 px-6 pt-5">
                <div>
                    <div className="mb-2 flex flex-wrap gap-1.5">
                        {chips.map((c, i) => (
                            <span key={c + i} className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${chipKelas[i % 3]}`}>
                                {c}
                            </span>
                        ))}
                    </div>
                    <h2 className="text-lg font-bold text-[#0f2547]">
                        {judul} <span className="font-semibold text-mut">({tampil.length} ditemukan)</span>
                    </h2>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup"
                    className="grid h-8 w-8 flex-none place-items-center rounded-lg text-mut hover:bg-surface hover:text-ink"
                >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                </button>
            </div>

            <div className="flex flex-none flex-wrap items-center justify-between gap-3 px-6 py-3.5">
                <input
                    type="search"
                    value={q}
                    onChange={(e) => {
                        setQ(e.target.value);
                        setHal(1);
                    }}
                    placeholder="Cari PR, PO, pembelian, project…"
                    autoFocus
                    className="min-h-[40px] w-full max-w-[340px] rounded-lg border border-line bg-white px-3 text-sm placeholder:text-[#9aa5b5] focus:border-acc focus:outline-none focus:ring-[3px] focus:ring-acc/15"
                />
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={ekspor}
                        disabled={tampil.length === 0}
                        className="min-h-[36px] rounded-lg border border-line bg-white px-3 text-[13px] font-medium hover:bg-surface disabled:opacity-50"
                    >
                        ⬇ Export
                    </button>
                    <span className="rounded-lg border border-line bg-surface px-3 py-2 text-xs text-mut">
                        {tampil.length} records
                    </span>
                </div>
            </div>

            <div className="mx-6 min-h-0 flex-1 overflow-auto rounded-xl border border-line">
                <table className={`${tbl.table} min-w-[980px]`}>
                    <thead className={`${tbl.thead} sticky top-0 z-10`}>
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
                            {extra && <th className={tbl.th}>{extra.label}</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {potong.length === 0 && <BarisKosong span={kolom}>Belum ada data.</BarisKosong>}
                        {potong.map((r) => (
                            <tr key={r.key} className={`${tbl.tr} cursor-pointer`} onClick={() => setDetail(detailPo(r))} title="Klik untuk lihat detail">
                                <td className={`${tbl.td} whitespace-nowrap font-medium`}>{r.pr_no}</td>
                                <td className={`${tbl.td} font-medium`}>{r.po_no ?? '-'}</td>
                                <td className={tbl.td}>
                                    <Link href={route('project.index', { project: r.project_id })} onClick={(e) => e.stopPropagation()} className="font-semibold text-lnk hover:underline">
                                        {r.name}
                                    </Link>
                                </td>
                                <td className={tbl.td}>{r.project}</td>
                                <td className={`${tbl.td} whitespace-nowrap`}>{r.sub}</td>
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
                                    <Badge warna={WARNA_PR[r.pr_status] ?? 'blue'}>{r.pr_status}</Badge>
                                </td>
                                <td className={tbl.td}>
                                    <Badge warna={!r.po_no ? 'na' : r.done ? 'green' : 'amber'}>{r.status}</Badge>
                                </td>
                                {extra && (
                                    <td className={tbl.td}>
                                        <Badge warna={extra.nilai(r) === 'Sudah' ? 'green' : 'amber'}>{extra.nilai(r)}</Badge>
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex flex-none flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-[13px] text-mut">
                <span>
                    Showing{' '}
                    <b className="text-ink">
                        {tampil.length === 0 ? 0 : mulai + 1}–{Math.min(mulai + UKURAN, tampil.length)}
                    </b>{' '}
                    of <b className="text-ink">{tampil.length}</b>
                </span>
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        disabled={aktif <= 1}
                        onClick={() => setHal(aktif - 1)}
                        className="h-8 w-8 rounded-md border border-line bg-white text-ink disabled:opacity-40"
                        aria-label="Halaman sebelumnya"
                    >
                        ‹
                    </button>
                    {halaman(aktif, jumlahHal).map((n, i) =>
                        n === '…' ? (
                            <span key={'t' + i} className="px-1">
                                …
                            </span>
                        ) : (
                            <button
                                key={n}
                                type="button"
                                onClick={() => setHal(n)}
                                className={
                                    'h-8 min-w-8 rounded-md border px-2 font-medium ' +
                                    (n === aktif ? 'border-[#0f2547] bg-[#0f2547] text-white' : 'border-line bg-white text-ink')
                                }
                            >
                                {n}
                            </button>
                        ),
                    )}
                    <button
                        type="button"
                        disabled={aktif >= jumlahHal}
                        onClick={() => setHal(aktif + 1)}
                        className="h-8 w-8 rounded-md border border-line bg-white text-ink disabled:opacity-40"
                        aria-label="Halaman berikutnya"
                    >
                        ›
                    </button>
                </div>
            </div>

            <div className="flex flex-none justify-end border-t border-line px-6 py-3.5">
                <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[40px] rounded-lg border border-line bg-white px-5 text-sm font-semibold hover:bg-surface"
                >
                    Close
                </button>
            </div>
        </dialog>
        <DetailModal data={detail} onClose={() => setDetail(null)} />
        </>
    );
}