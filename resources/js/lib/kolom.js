import { fmt, hariKe, persen, tanggal } from '@/lib/format';
import { LABEL_ROLE } from '@/lib/izin';

// Definisi kolom untuk ekspor Excel / PDF tiap halaman (lihat lib/ekspor.js).

const dok = (d, ya = 'Ya') => (!d?.on ? 'N/A' : d.ada ? ya : 'Belum');

export const kolomPo = [
    { label: 'PR', nilai: (r) => r.pr_no },
    { label: 'PO', nilai: (r) => r.po_no ?? '-' },
    { label: 'Pembelian', nilai: (r) => r.name, lebar: 38 },
    { label: 'Project', nilai: (r) => r.project },
    { label: 'Sub project', nilai: (r) => r.sub },
    { label: 'Total PR', nilai: (r) => (r.pr_totals ?? []).map((t) => `${t.currency} ${fmt(t.total)}`).join(' + ') || '-' },
    { label: 'Actual PO (IDR)', nilai: (r) => r.actual, angka: true },
    { label: 'Status PR', nilai: (r) => r.pr_status },
    { label: 'Status PO', nilai: (r) => r.status },
];

export const kolomInvoice = [
    { label: 'PO', nilai: (r) => r.po_no },
    { label: 'Pembelian', nilai: (r) => r.name, lebar: 38 },
    { label: 'Project', nilai: (r) => r.project },
    { label: 'Sub project', nilai: (r) => r.sub },
    { label: 'PR', nilai: (r) => r.pr_no },
    { label: 'RFC', nilai: (r) => dok(r.docs.rfc) },
    { label: 'Kontrak', nilai: (r) => dok(r.docs.ctr) },
    { label: 'GR', nilai: (r) => dok(r.docs.gr) },
    { label: 'Invoice', nilai: (r) => dok(r.docs.inv) },
    { label: 'SES', nilai: (r) => dok(r.docs.ses, r.ses_date ? `Done ${tanggal(r.ses_date)}` : 'Done') },
    { label: 'Tahap berikutnya', nilai: (r) => r.status },
];

export const kolomLisensi = [
    { label: 'Project / Sub project', nilai: (r) => r.lokasi, lebar: 36 },
    { label: 'PR', nilai: (r) => r.pr_no || '-' },
    { label: 'PO', nilai: (r) => r.po_no || '-' },
    { label: 'Item', nilai: (r) => r.item, lebar: 36 },
    { label: 'Type', nilai: (r) => r.jenis },
    { label: 'Start', nilai: (r) => (r.mulai ? tanggal(r.mulai) : '-') },
    { label: 'End', nilai: (r) => tanggal(r.berakhir) },
    { label: 'Remaining time (hari)', nilai: (r) => hariKe(r.berakhir), angka: true },
];

// Satu baris per sub project; project tanpa sub project tetap muncul satu baris.
export const barisAnggaran = (projects) =>
    projects.flatMap((p) =>
        p.sub_projects.length
            ? p.sub_projects.map((s) => ({ p, s }))
            : [{ p, s: null }],
    );

export const kolomAnggaran = [
    { label: 'Project', nilai: ({ p }) => p.name, lebar: 34 },
    { label: 'Tipe anggaran', nilai: ({ s }) => s?.budget_type ?? '-' },
    { label: 'Sub project', nilai: ({ s }) => (s ? `${s.kind} ${s.code}` : '-') },
    { label: 'Nomor CAPEX', nilai: ({ s }) => s?.capex_no ?? '-' },
    { label: 'Budget (IDR)', nilai: ({ s }) => (s ? Number(s.budget) : null), angka: true },
    { label: 'Actual PO (IDR)', nilai: ({ s }) => (s ? Number(s.actual) : null), angka: true },
    { label: 'Sisa (IDR)', nilai: ({ s }) => (s ? Number(s.budget) - Number(s.actual) : null), angka: true },
    { label: 'Terserap (%)', nilai: ({ s }) => (s ? persen(Number(s.actual), Number(s.budget)) : null), angka: true },
];

export const kolomPengguna = [
    { label: 'Nama', nilai: (u) => u.name },
    { label: 'Email', nilai: (u) => u.email, lebar: 30 },
    { label: 'Role', nilai: (u) => LABEL_ROLE[u.role] ?? u.role },
    { label: 'Dibuat', nilai: (u) => tanggal(u.created_at) },
];