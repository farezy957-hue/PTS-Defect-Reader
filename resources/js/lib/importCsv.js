export const HDR = [
    'Nama Project',
    'Tipe (CAPEX/OPEX)',
    'Jenis Sub Project (IO/Aset/Cost Center)',
    'Kode Sub Project (nomor IO/Aset/Cost Center)',
    'Nomor CAPEX',
    'Cost Center',
    'Nominal Budget Sub Project (IDR)',
    'Jenis Masa Berlaku Sub Project (Lisensi/Garansi)',
    'Tanggal Berakhir Sub Project (YYYY-MM-DD)',
    'Nomor PR',
    'Deskripsi PR',
    'Nomor PO',
    'Nama Pembelian',
    'Nomor SOW/Quotation',
    'Nama Buyer',
    'Harga SOW/Quotation (IDR)',
    'Actual Price (IDR)',
    'GR (Ya/Belum)',
    'Invoice (Ya/Belum)',
    'SES (kosongkan jika belum)',
    'Jenis Masa Berlaku PO (Lisensi/Garansi)',
    'Tanggal Berakhir PO (YYYY-MM-DD)',
];

const CONTOH = [
    ['[Contoh] Project Baru', 'CAPEX', 'Aset', '[Aset 01]', '[CAPEX-001]', '[Cost Center]', 100000000, 'Garansi', '2029-12-31', '1172000999', 'Pembelian tablet', '3172000999', 'Tablet 10 unit', 'SOW-001', '[Nama Buyer]', 50000000, 48000000, 'Ya', 'Belum', '', '', ''],
    ['[Contoh] Project Baru', 'CAPEX', 'Aset', '[Aset 01]', '', '', '', '', '', '1172000999', 'Pembelian tablet', '3172001000', 'Aksesoris tablet', 'SOW-002', '[Nama Buyer]', 5000000, 4800000, 'Ya', 'Ya', '', 'Lisensi', '2027-12-31'],
];

const sel = (v) => {
    const s = String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const buatTemplate = () =>
    '\uFEFF' + [HDR, ...CONTOH].map((b) => b.map(sel).join(',')).join('\r\n');

const TIPE_PR = ['1170', '1171', '1172', '1174'];

const TP = (v) => ({ capex: 'CAPEX', opex: 'OPEX' })[String(v).trim().toLowerCase()] || '';
const KD = (v) => ({ io: 'IO', aset: 'Aset', asset: 'Aset' })[String(v).trim().toLowerCase()] || '';
const JN = (v) => (/^garansi$/i.test(String(v).trim()) ? 'Garansi' : v ? 'Lisensi' : '');
const YA = (v) => /^(ya|y|yes|1|true|done|√|✓)$/i.test(String(v || '').trim());
const ANGKA = (v) => {
    const s = String(v || '')
        .trim()
        .replace(/[,.]\d{1,2}$/, '')
        .replace(/[^\d]/g, '');
    return s ? parseInt(s, 10) : 0;
};

const kunci = (r) => `${r.pn.toLowerCase()}|${r.kind}|${r.code.toLowerCase()}`;

export const kunciDariProject = (projects) =>
    projects.flatMap((p) =>
        p.sub_projects.map((s) => `${p.name.toLowerCase()}|${s.kind}|${s.code.toLowerCase()}`),
    );

export function parseCsv(teks) {
    const t = teks.replace(/^\uFEFF/, '');
    const baris1 = t.split('\n')[0];
    const pemisah =
        (baris1.match(/;/g) || []).length >= (baris1.match(/,/g) || []).length ? ';' : ',';

    const R = [];
    let r = [];
    let c = '';
    let q = false;

    for (let k = 0; k < t.length; k++) {
        const ch = t[k];
        if (q) {
            if (ch === '"') {
                if (t[k + 1] === '"') {
                    c += '"';
                    k++;
                } else q = false;
            } else c += ch;
        } else if (ch === '"') q = true;
        else if (ch === pemisah) {
            r.push(c);
            c = '';
        } else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && t[k + 1] === '\n') k++;
            r.push(c);
            c = '';
            if (r.some((x) => x.trim())) R.push(r);
            r = [];
        } else c += ch;
    }
    r.push(c);
    if (r.some((x) => x.trim())) R.push(r);

    return R;
}

function validasi(r, kn) {
    const m = [];
    const tgl = /^\d{4}-\d{2}-\d{2}$/;

    if (!r.pn) m.push('Nama Project wajib diisi');
    if (!r.t) m.push('Tipe harus CAPEX atau OPEX');
    if (!r.kind) m.push('Jenis Sub Project harus IO atau Aset');
    if (!r.code) m.push('Kode Sub Project wajib diisi');
    if (!r.pr) m.push('Nomor PR wajib diisi');
    else if (!TIPE_PR.includes(r.pr.slice(0, 4)))
        m.push('Nomor PR harus diawali 1170, 1171, 1172, atau 1174');
    if (!r.n) m.push('Nama Pembelian wajib diisi');
    if (r.pn && r.kind && r.code && !kn.has(kunci(r)) && !r.nom)
        m.push('Nominal Budget wajib untuk sub project baru');
    if ((r.se && !tgl.test(r.se)) || (r.e && !tgl.test(r.e)))
        m.push('Tanggal harus format YYYY-MM-DD');

    return m;
}

export const prosesCsv = (teks, kenal) => prosesBaris(parseCsv(teks), kenal);

// R = array baris, tiap baris array teks (dari CSV atau dari file Excel).
export function prosesBaris(R, kenal) {
    const out = { ok: [], er: [] };

    if (R.length < 2) {
        out.er.push('File kosong atau tidak ada baris data.');
        return out;
    }
    if (HDR.some((x, k) => (R[0][k] || '').trim() !== x)) {
        out.er.push(
            'Judul kolom tidak sesuai template. Gunakan template terbaru tanpa mengubah judul atau urutan kolom.',
        );
        return out;
    }

    const kn = new Set(kenal);

    R.slice(1).forEach((c, k) => {
        const g = (j) => (c[j] || '').trim();
        const se = g(8);
        const e = g(21);

        const r = {
            pn: g(0),
            t: TP(g(1)),
            kind: KD(g(2)),
            code: g(3),
            cx: g(4),
            cc: g(5),
            nom: ANGKA(g(6)),
            sk: se ? JN(g(7)) || 'Garansi' : '',
            se,
            pr: g(9),
            prd: g(10),
            po: g(11) || '-',
            n: g(12),
            sow: g(13),
            buyer: g(14),
            h: ANGKA(g(15)),
            a: ANGKA(g(16)),
            gr: YA(g(17)),
            inv: YA(g(18)),
            ses: g(19),
            k: e ? JN(g(20)) || 'Lisensi' : '',
            e,
        };

        // baris contoh dari template tidak ikut diimpor
        if (/^\[contoh\]/i.test(r.pn)) return;

        const m = validasi(r, kn);
        if (m.length) {
            out.er.push(`Baris ${k + 2}: ${m.join('; ')}`);
            return;
        }

        if (r.nom) kn.add(kunci(r));
        out.ok.push(r);
    });

    if (!out.ok.length && !out.er.length) {
        out.er.push('Tidak ada baris yang bisa diimpor. Baris contoh (nama project diawali "[Contoh]") dilewati; isi data Anda sendiri.');
    }

    return out;
}