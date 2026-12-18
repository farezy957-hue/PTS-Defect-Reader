import Badge from '@/Components/Badge';
import SisaWaktu from '@/Components/SisaWaktu';
import { fmt, persen, rupiah, tanggal } from '@/lib/format';

// Pembuat isi popup detail (lihat components/DetailModal.jsx).

const WARNA_PR = { 'PR RAISED': 'blue', 'WAITING APPROVAL': 'amber', APPROVED: 'green' };
const teks = (v) => (v === null || v === undefined || v === '' ? '-' : v);
const dok = (d, ya = 'Sudah') =>
    !d?.on ? <Badge warna="na">N/A</Badge> : <Badge warna={d.ada ? 'green' : 'amber'}>{d.ada ? ya : 'Belum'}</Badge>;

// Satu PO (atau PR yang belum punya PO). Bentuk `r` sama dengan baris PR & PO.
export function detailPo(r) {
    const totalPr = r.pr_totals?.length ? r.pr_totals.map((t) => `${t.currency} ${fmt(t.total)}`).join(' + ') : '-';

    const bagian = [
        {
            judul: 'Pembelian',
            isi: [
                ['PR', r.pr_no],
                ['PO', r.po_no ?? 'Belum ada PO'],
                ['Pembelian', r.name],
                ['Buyer', teks(r.buyer)],
                ['Project', teks(r.project)],
                ['Sub project', teks(r.sub)],
                ['CAPEX', teks(r.capex_no)],
                ['SOW / Quotation', teks(r.sow)],
            ],
        },
        {
            judul: 'Nilai',
            isi: [
                ['Total PR', totalPr],
                ['Actual PO (IDR)', rupiah(r.actual)],
                ...(r.po_no && r.currency ? [['Nilai PO asli', `${r.currency} ${fmt(r.actual_amount)}`]] : []),
            ],
        },
        {
            judul: 'Status',
            isi: [
                ['Status PR', <Badge warna={WARNA_PR[r.pr_status] ?? 'blue'}>{r.pr_status}</Badge>],
                ['Status PO', <Badge warna={!r.po_no ? 'na' : r.done ? 'green' : 'amber'}>{r.status}</Badge>],
            ],
        },
    ];

    if (r.docs) {
        bagian.push({
            judul: 'Dokumen',
            isi: [
                ['RFC', <>{dok(r.docs.rfc)}{r.rfc_no ? <span className="ml-2">{r.rfc_no}</span> : null}</>],
                [
                    'Kontrak',
                    r.docs.ctr?.on ? (
                        r.contract_no ? r.contract_no : <Badge warna="amber">Belum</Badge>
                    ) : (
                        <Badge warna="na">N/A</Badge>
                    ),
                ],
                ['GR', dok(r.docs.gr)],
                ['Invoice', dok(r.docs.inv)],
                ['SES', <>{dok(r.docs.ses)}{r.ses_date ? <span className="ml-2">{tanggal(r.ses_date)}</span> : null}</>],
            ],
        });
    }

    if (r.contract_no && (r.contract_start || r.contract_end)) {
        bagian.push({
            judul: 'Kontrak',
            isi: [
                ['Nomor kontrak', r.contract_no],
                ['Mulai', tanggal(r.contract_start)],
                ['Berakhir', tanggal(r.contract_end)],
            ],
        });
    }

    if (r.validity_end) {
        bagian.push({
            judul: 'Masa berlaku PO',
            isi: [
                ['Jenis', r.validity_kind || 'Lisensi'],
                ['Mulai', tanggal(r.validity_start)],
                ['Berakhir', tanggal(r.validity_end)],
                ['Sisa waktu', <SisaWaktu akhir={r.validity_end} />],
            ],
        });
    }

    if (r.remark) bagian.push({ judul: 'Catatan', isi: [['Remark', r.remark]] });

    return { judul: r.po_no ? `PO ${r.po_no}` : `PR ${r.pr_no}`, sub: r.name, bagian };
}

// Satu baris Lisensi & Garansi.
export function detailLisensi(r) {
    return {
        judul: r.item,
        sub: `${r.jenis} · ${r.melekat}`,
        bagian: [
            {
                judul: 'Item',
                isi: [
                    ['Item', r.item],
                    ['Jenis', r.jenis],
                    ['Melekat di', r.melekat],
                    ['Project / Sub project', r.lokasi],
                ],
            },
            {
                judul: 'Masa berlaku',
                isi: [
                    ['Mulai', r.mulai ? tanggal(r.mulai) : '-'],
                    ['Berakhir', tanggal(r.berakhir)],
                    ['Sisa waktu', <SisaWaktu akhir={r.berakhir} />],
                ],
            },
        ],
    };
}

const sisaTeks = (budget, actual) => {
    const s = budget - actual;
    return <span className={s >= 0 ? 'text-green-ink' : 'text-red-ink'}>{rupiah(s)}</span>;
};

// Satu project (tabel penyerapan di Dashboard).
export function detailProject(p) {
    return {
        judul: p.name,
        sub: (p.types ?? []).join(' + '),
        bagian: [
            {
                judul: 'Anggaran',
                isi: [
                    ['Budget', rupiah(p.budget)],
                    ['Actual (PO)', rupiah(p.actual)],
                    ['Sisa', sisaTeks(p.budget, p.actual)],
                    ['Terserap', `${persen(p.actual, p.budget)}%`],
                ],
            },
            {
                judul: 'Isi project',
                isi: [
                    ['Sub project', p.sub_projects.length],
                    ['Dokumen PR', p.pr_count],
                ],
            },
        ],
    };
}

// Satu sub project.
export function detailSub(s, p) {
    return {
        judul: `${s.kind} ${s.code}`,
        sub: p.name,
        bagian: [
            {
                judul: 'Anggaran',
                isi: [
                    ['Tipe anggaran', s.budget_type],
                    ['Budget', rupiah(s.budget)],
                    ['Actual (PO)', rupiah(s.actual)],
                    ['Sisa', sisaTeks(s.budget, s.actual)],
                    ['Terserap', `${persen(s.actual, s.budget)}%`],
                ],
            },
        ],
    };
}