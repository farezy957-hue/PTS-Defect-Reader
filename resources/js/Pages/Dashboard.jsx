import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Badge from '@/Components/Badge';
import DetailModal from '@/Components/DetailModal';
import TombolEkspor from '@/Components/TombolEkspor';
import PeriodePicker from '@/Components/PeriodePicker';
import PipelineModal from '@/Components/PipelineModal';
import SisaWaktu from '@/Components/SisaWaktu';
import { BarisKosong, tbl } from '@/Components/Table';
import { detailLisensi, detailPo, detailProject, detailSub } from '@/lib/detail';
import { hariKe, persen, rupiah, tanggal } from '@/lib/format';
import { barisAnggaran, kolomAnggaran } from '@/lib/kolom';
import { Head } from '@inertiajs/react';
import { Fragment, useState } from 'react';

/* ───────────── helper ───────────── */

const idn1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });

// 8.700.000.000 -> "8,7 M"   |   450.000.000 -> "450 jt"
const ringkasAngka = (n) => {
    const a = Math.abs(n);
    const s = n < 0 ? '-' : '';
    if (a >= 1e12) return `${s}${idn1.format(a / 1e12)} T`;
    if (a >= 1e9) return `${s}${idn1.format(a / 1e9)} M`;
    if (a >= 1e6) return `${s}${idn1.format(a / 1e6)} jt`;
    if (a >= 1e3) return `${s}${idn1.format(a / 1e3)} rb`;
    return `${s}${idn1.format(a)}`;
};
const ringkas = (n) => `Rp ${ringkasAngka(n)}`;

const niceMax = (v) => {
    if (v <= 0) return 1;
    const e = Math.pow(10, Math.floor(Math.log10(v)));
    const m = v / e;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e;
};

// Warna menurut persen terserap: biru normal, kuning mendekati habis, merah hampir/lebih dari habis
const tingkat = (p) =>
    p > 100
        ? { warna: '#e5584d', badge: 'red', label: 'Melebihi budget' }
        : p >= 90
          ? { warna: '#e5584d', badge: 'red', label: 'Hampir habis' }
          : p >= 75
            ? { warna: '#e0a21b', badge: 'amber', label: 'Perlu dipantau' }
            : { warna: '#2457d6', badge: 'blue', label: 'Aman' };

/* ───────────── komponen kecil ───────────── */

function Ico({ d, className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" className={`flex-none ${className}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={d} />
        </svg>
    );
}

const IKON = {
    budget: 'M3 7h18v13H3zM8 7V4h8v3',
    serap: 'M3 17l6-6 4 4 8-8M15 7h6v6',
    sisa: 'M3 7h16a2 2 0 012 2v10H3zM3 7l3-3h12M16 14h2',
    lisensi: 'M12 3l8 3v6c0 4.5-3.3 7.5-8 9-4.7-1.5-8-4.5-8-9V6z',
    dokumen: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
    grafik: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    alert: 'M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 001.7 3h16.6A2 2 0 0022 18L13.7 3.9a2 2 0 00-3.4 0z',
    tabel: 'M3 5h18v14H3zM3 10h18M9 10v9',
    alur: 'M4 5h6v5H4zM14 14h6v5h-6zM7 10v4a2 2 0 002 2h5',
};

function Panel({ icon, title, kanan, children, className = '' }) {
    return (
        <section className={`rounded-2xl border border-[#e6eaf2] bg-white p-5 shadow-[0_1px_2px_rgba(15,37,71,0.04)] ${className}`}>
            <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#eef2fb] text-acc">
                        <Ico d={icon} className="h-3.5 w-3.5" />
                    </span>
                    <h3 className="text-[15px] font-semibold text-[#0f2547]">{title}</h3>
                </div>
                {kanan}
            </div>
            {children}
        </section>
    );
}

const NADA = {
    biru: { bg: 'from-[#e2eafb] to-[#f6f9fe]', ikon: 'text-acc' },
    ungu: { bg: 'from-[#f2e5f7] to-[#fbf7fd]', ikon: 'text-[#9b4bb3]' },
    hijau: { bg: 'from-[#dff5ec] to-[#f5fcf9]', ikon: 'text-[#1f9d78]' },
    merah: { bg: 'from-[#fde4e3] to-[#fff7f6]', ikon: 'text-[#d4483d]' },
};

function Kpi({ nada, ikon, label, nilai, sub, penuh }) {
    const n = NADA[nada];
    return (
        <div className={`rounded-xl border border-white bg-gradient-to-br ${n.bg} p-4 ring-1 ring-[#e6eaf2]`} title={penuh}>
            <div className="flex items-start justify-between gap-2">
                <span className="text-[13px] font-medium text-[#4a5668]">{label}</span>
                <span className={`grid h-7 w-7 place-items-center rounded-full bg-white/80 ${n.ikon}`}>
                    <Ico d={ikon} className="h-3.5 w-3.5" />
                </span>
            </div>
            <div className="mt-2 text-[28px] font-bold leading-none tracking-tight text-[#0f2547]">{nilai}</div>
            <div className="mt-2 text-xs text-[#5f6b7c]">{sub}</div>
        </div>
    );
}

function Batang({ persenNilai, warna, tinggi = 'h-2' }) {
    return (
        <div className={`${tinggi} overflow-hidden rounded-full bg-[#e9eef6]`}>
            <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(persenNilai, 100)}%`, background: warna }} />
        </div>
    );
}

/* ───────────── pipeline pengadaan ───────────── */

const NADA_TAHAP = {
    biru: { wrap: 'border-[#bcd3f5] bg-[#f3f8ff]', judul: 'text-[#1d4f9c]', angka: 'text-[#1d4f9c]', kotak: 'border-[#bcd3f5]' },
    jingga: { wrap: 'border-[#f3cfa3] bg-[#fffaf3]', judul: 'text-[#9a4b0b]', angka: 'text-[#9a4b0b]', kotak: 'border-[#f3cfa3]' },
    kuning: { wrap: 'border-[#ecd98a] bg-[#fffdf2]', judul: 'text-[#8a6a05]', angka: 'text-[#8a6a05]', kotak: 'border-[#ecd98a]' },
    hijau: { wrap: 'border-[#a9e3c8] bg-[#f3fcf8]', judul: 'text-[#0d6b4d]', angka: 'text-[#0d6b4d]', kotak: 'border-[#a9e3c8]' },
};

// Satu baris pipeline: kelompok tahap berjajar, dipisah tanda panah, tiap kotak bisa diklik.
function BarisPipeline({ tahap, onBuka }) {
    return (
        <div className="flex flex-wrap items-stretch gap-x-1 gap-y-2">
            {tahap.map((t, i) => {
                const n = NADA_TAHAP[t.nada];
                return (
                    <Fragment key={t.no}>
                        {i > 0 && <span className="self-center px-0.5 text-xs text-mut">›</span>}
                        <div className={`rounded-lg border px-1.5 pb-1.5 pt-1 ${n.wrap}`}>
                            <div className={`mb-1 whitespace-nowrap text-center text-[9.5px] font-bold uppercase tracking-wide ${n.judul}`}>
                                {t.no}. {t.judul}
                            </div>
                            <div className="flex gap-1">
                                {t.kotak.map((k) => (
                                    <button
                                        type="button"
                                        key={k.label}
                                        onClick={() => onBuka({ no: t.no, judul: t.judul }, k)}
                                        title={`Klik untuk melihat daftar: ${t.judul} · ${k.label}`}
                                        className={`min-w-[44px] rounded-md border bg-white px-1 py-1 text-center transition hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-acc/30 ${n.kotak} ${k.nol ? 'opacity-50 hover:opacity-100' : ''}`}
                                    >
                                        <div className={`text-[15px] font-bold leading-none ${n.angka}`}>{k.nilai}</div>
                                        <div className="mt-0.5 text-[9.5px] leading-tight text-mut">{k.label}</div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </Fragment>
                );
            })}
        </div>
    );
}

// Gabungkan baris PO menjadi satu baris per PR (PR tanpa PO tetap muncul).
function kelompokPr(baris) {
    const m = new Map();
    baris.forEach((r) => m.set(r.pr_id, [...(m.get(r.pr_id) ?? []), r]));
    return [...m.values()].map((g) => {
        const pos = g.filter((r) => r.po_no);
        const belum = pos.find((r) => !r.done);
        return {
            ...g[0],
            key: `pr-${g[0].pr_id}`,
            po_no: pos.map((r) => r.po_no).join(', ') || null,
            actual: pos.reduce((a, r) => a + r.actual, 0),
            done: pos.length > 0 && !belum,
            status: pos.length === 0 ? 'Belum ada PO' : belum ? belum.status : 'Selesai',
        };
    });
}

// Urutan pipeline: RFC, PR, PO, KONTRAK, GR, SES, INVOICE.
function susunTahap(baris) {
    const perPr = kelompokPr(baris);
    const perPo = baris.filter((r) => r.po_no);
    const kotak = (label, ambil, extra) => {
        const d = ambil();
        return { label, nilai: d.length, nol: d.length === 0, ambil: () => d, extra };
    };
    const dok = (k, label, nada) => {
        const berlaku = perPo.filter((r) => r.docs?.[k]?.on);
        const extra = { label, nilai: (r) => (r.docs?.[k]?.ada ? 'Sudah' : 'Belum') };
        return {
            judul: label,
            nada,
            kotak: [
                kotak('Sudah', () => berlaku.filter((r) => r.docs[k].ada), extra),
                kotak('Belum', () => berlaku.filter((r) => !r.docs[k].ada), extra),
            ],
        };
    };

    const tahap = [
        dok('rfc', 'RFC', 'kuning'),
        {
            judul: 'PR',
            nada: 'biru',
            kotak: [
                kotak('Total', () => perPr),
                kotak('Raised', () => perPr.filter((r) => r.pr_status === 'PR RAISED')),
                kotak('Waiting', () => perPr.filter((r) => r.pr_status === 'WAITING APPROVAL')),
                kotak('Approved', () => perPr.filter((r) => r.pr_status === 'APPROVED')),
            ],
        },
        {
            judul: 'PO',
            nada: 'jingga',
            kotak: [
                kotak('Belum PO', () => perPr.filter((r) => !r.po_no)),
                kotak('PO terbit', () => perPo),
            ],
        },
        dok('ctr', 'KONTRAK', 'kuning'),
        dok('gr', 'GR', 'hijau'),
        dok('ses', 'SES', 'hijau'),
        dok('inv', 'INVOICE', 'hijau'),
    ].map((t, i) => ({ ...t, no: i + 1 }));

    return { tahap, selesai: perPo.filter((r) => r.done).length, totalPo: perPo.length };
}

/* ───────────── halaman ───────────── */

export default function Dashboard({ projects, po_rows, lisensi, pr_rows = [] }) {
    const [pid, setPid] = useState('');
    const [buka, setBuka] = useState(null);
    const [detail, setDetail] = useState(null);
    const [bukaRincian, setBukaRincian] = useState(true);
    const [cari, setCari] = useState('');
    const [dari, setDari] = useState('');
    const [sampai, setSampai] = useState('');
    const [statusF, setStatusF] = useState('all');

    const cocok = (id) => !pid || String(id) === pid;
    const ps = projects.filter((p) => cocok(p.id));
    const rows = po_rows.filter((r) => cocok(r.project_id));
    const lis = lisensi.filter((r) => cocok(r.project_id));

    const budget = ps.reduce((a, p) => a + p.budget, 0);
    const actual = ps.reduce((a, p) => a + p.actual, 0);
    const sisa = budget - actual;
    const pTotal = persen(actual, budget);
    const tTotal = tingkat(pTotal);

    const hariLis = lis.map((r) => hariKe(r.berakhir));
    const dalam90 = hariLis.filter((h) => h <= 90).length;
    const dalam30 = hariLis.filter((h) => h <= 30).length;

    const docStat = (k) => {
        const berlaku = rows.filter((r) => r.docs[k].on);
        return { done: berlaku.filter((r) => r.docs[k].ada).length, total: berlaku.length };
    };

    const perluTindakan = rows.filter((r) => !r.done);
    const subTipe = (t) => ps.flatMap((p) => p.sub_projects.filter((s) => s.budget_type === t));
    const tipe = ['CAPEX', 'OPEX'].filter((t) => subTipe(t).length > 0);
    const prCount = ps.reduce((a, p) => a + p.pr_count, 0);

    // Pipeline: filter (cari, periode, status) lalu hitung total dan per project.
    const adaFilter = !!(cari.trim() || dari || sampai || statusF !== 'all');
    const resetFilter = () => {
        setCari('');
        setDari('');
        setSampai('');
        setStatusF('all');
    };

    const lolos = (pr) => {
        const q = cari.trim().toLowerCase();
        if (q && ![pr.pr_no, pr.po_no, pr.name, pr.project, pr.sub, pr.sow].some((v) => String(v ?? '').toLowerCase().includes(q))) return false;
        const t = pr.tanggal ? String(pr.tanggal).slice(0, 10) : '';
        if (dari && (!t || t < dari)) return false;
        if (sampai && (!t || t > sampai)) return false;
        if (statusF === 'belum_po') return !pr.po_no;
        if (statusF === 'selesai') return pr.done;
        if (statusF === 'belum_selesai') return !!pr.po_no && !pr.done;
        if (statusF !== 'all') return pr.pr_status === statusF;
        return true;
    };

    const barisSemua = pr_rows.filter((r) => cocok(r.project_id));
    const idLolos = new Set(kelompokPr(barisSemua).filter(lolos).map((pr) => pr.pr_id));
    const barisPr = barisSemua.filter((r) => idLolos.has(r.pr_id));
    const pipelineTotal = susunTahap(barisPr);
    const kartuProject = ps
        .map((p) => ({ p, ...susunTahap(barisPr.filter((r) => r.project_id === p.id)) }))
        .filter((k) => !adaFilter || k.tahap[1].kotak[0].nilai > 0);

    // Daftar yang dibuka saat kotak "Progres dokumen" diklik. Dokumen yang belum ada ditaruh paling atas.
    const urutBelum = (k) => (a, b) => Number(a.docs[k].ada) - Number(b.docs[k].ada);
    const prUnik = [...new Map(barisSemua.map((r) => [r.pr_id, r])).values()];

    const langkah = [
        { no: 1, judul: 'PR', nilai: prCount, ket: 'dokumen PR', ambil: () => prUnik },
        { no: 2, judul: 'PO', nilai: rows.length, ket: 'PO terbit', ambil: () => rows },
        { no: 3, judul: 'GR', ...docStat('gr'), ket: 'barang diterima', ambil: () => rows.filter((r) => r.docs.gr.on).sort(urutBelum('gr')) },
        { no: 4, judul: 'Invoice', ...docStat('inv'), ket: 'invoice masuk', ambil: () => rows.filter((r) => r.docs.inv.on).sort(urutBelum('inv')) },
        { no: 5, judul: 'SES', ...docStat('ses'), ket: 'SES selesai', ambil: () => rows.filter((r) => r.docs.ses.on).sort(urutBelum('ses')) },
    ];

    return (
        <AuthenticatedLayout title="Ringkasan Monitoring">
            <Head title="Dashboard" />

            {/* kepala halaman + filter */}
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h2 className="text-[22px] font-bold tracking-tight text-[#0f2547]">Dashboard Pengadaan</h2>
                    <p className="mt-0.5 text-[13px] text-mut">Pantau budget, PO, dokumen, dan masa berlaku lisensi dalam satu layar.</p>
                </div>
                <label className="flex items-center gap-2 text-[13px] font-medium text-mut">
                    Project
                    <select
                        value={pid}
                        onChange={(e) => setPid(e.target.value)}
                        className="min-h-[40px] min-w-[220px] rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-acc focus:ring-[3px] focus:ring-acc/15"
                    >
                        <option value="">Semua project</option>
                        {projects.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.name}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {/* 1. ringkasan angka */}
            <Panel icon={IKON.grafik} title="Ringkasan" className="mb-5">
                <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                    <Kpi
                        nada="biru"
                        ikon={IKON.budget}
                        label="Total budget"
                        nilai={ringkas(budget)}
                        penuh={rupiah(budget)}
                        sub={`${ps.length} project · CAPEX + OPEX`}
                    />
                    <Kpi
                        nada="ungu"
                        ikon={IKON.serap}
                        label="Terserap (actual PO)"
                        nilai={ringkas(actual)}
                        penuh={rupiah(actual)}
                        sub={
                            <span style={{ color: tTotal.warna }} className="font-semibold">
                                {pTotal}% dari budget
                            </span>
                        }
                    />
                    <Kpi
                        nada="hijau"
                        ikon={IKON.sisa}
                        label="Sisa budget"
                        nilai={ringkas(sisa)}
                        penuh={rupiah(sisa)}
                        sub={sisa >= 0 ? `${Math.max(100 - pTotal, 0)}% masih tersedia` : 'Sudah melebihi budget'}
                    />
                    <Kpi
                        nada="merah"
                        ikon={IKON.lisensi}
                        label="Lisensi & garansi ≤ 90 hari"
                        nilai={`${dalam90}`}
                        sub={dalam30 > 0 ? `${dalam30} berakhir ≤ 30 hari` : 'Tidak ada yang ≤ 30 hari'}
                    />
                </div>
            </Panel>

            {/* 2. pipeline pengadaan */}
            <Panel icon={IKON.alur} title="Pipeline pengadaan" className="mb-5">
                <div className="mb-4 flex flex-wrap items-center gap-2.5">
                    <input
                        type="search"
                        value={cari}
                        onChange={(e) => setCari(e.target.value)}
                        placeholder="Cari PR, PO, SOW, project…"
                        className="min-h-[38px] w-full max-w-[280px] rounded-lg border border-line bg-white px-3 text-sm placeholder:text-[#9aa5b5] focus:border-acc focus:outline-none focus:ring-[3px] focus:ring-acc/15"
                    />
                    <PeriodePicker
                        dari={dari}
                        sampai={sampai}
                        onChange={(v) => {
                            setDari(v.dari);
                            setSampai(v.sampai);
                        }}
                    />
                    <select
                        value={statusF}
                        onChange={(e) => setStatusF(e.target.value)}
                        aria-label="Filter status"
                        className="min-h-[38px] rounded-lg border border-line bg-white px-3 pr-8 text-sm text-ink focus:border-acc focus:ring-[3px] focus:ring-acc/15"
                    >
                        <option value="all">Semua status</option>
                        <option value="PR RAISED">PR Raised</option>
                        <option value="WAITING APPROVAL">Waiting Approval</option>
                        <option value="APPROVED">Approved</option>
                        <option value="belum_po">Belum ada PO</option>
                        <option value="belum_selesai">PO belum selesai</option>
                        <option value="selesai">PO selesai</option>
                    </select>
                    {adaFilter && (
                        <button
                            type="button"
                            onClick={resetFilter}
                            className="min-h-[38px] rounded-lg border border-line px-3 text-[13px] font-medium text-ink hover:bg-surface"
                        >
                            Reset
                        </button>
                    )}
                </div>

                <div className="rounded-xl border border-line bg-[#fafbfd] p-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[11px] font-bold uppercase tracking-wide text-[#0f2547]">
                            Total semua pipeline
                            <span className="ml-2 text-xs font-normal normal-case tracking-normal text-mut">Klik kotak untuk melihat daftarnya.</span>
                        </div>
                        <Badge warna="green">Selesai {persen(pipelineTotal.selesai, pipelineTotal.totalPo)}%</Badge>
                    </div>
                    <BarisPipeline tahap={pipelineTotal.tahap} onBuka={(th, k) => setBuka({ th, k, konteks: 'Semua project' })} />
                </div>

                <div className="mb-2 mt-4 text-[11px] font-bold uppercase tracking-wide text-mut">Per project</div>
                {kartuProject.length === 0 ? (
                    <div className="rounded-lg bg-surface px-3 py-3 text-[13px] text-mut">Tidak ada data yang cocok dengan filter.</div>
                ) : (
                    <div className="space-y-3">
                        {kartuProject.map(({ p, tahap, selesai, totalPo }) => (
                            <div key={p.id} className="rounded-xl border border-line bg-white p-3">
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <b className="text-sm text-[#0f2547]">{p.name}</b>
                                        {p.types.map((t) => (
                                            <Badge key={t} warna={t === 'CAPEX' ? 'blue' : 'amber'}>
                                                {t}
                                            </Badge>
                                        ))}
                                        <span className="text-xs text-mut">{p.sub_projects.length} sub project</span>
                                    </div>
                                    <Badge warna="green">Selesai {persen(selesai, totalPo)}%</Badge>
                                </div>
                                <BarisPipeline tahap={tahap} onBuka={(th, k) => setBuka({ th, k, konteks: p.name })} />
                            </div>
                        ))}
                    </div>
                )}
            </Panel>

            {/* 3. penyerapan tiap project */}
            <Panel icon={IKON.budget} title="Penyerapan per project" className="mb-5">
                {ps.length === 0 ? (
                    <div className="text-[13px] text-mut">Belum ada project.</div>
                ) : (
                    <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
                        {ps.map((p) => {
                            const pr = persen(p.actual, p.budget);
                            const t = tingkat(pr);
                            return (
                                <div key={p.id}>
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="truncate text-sm font-semibold text-ink">{p.name}</div>
                                            <div className="text-xs text-mut">
                                            {p.types.join(' + ')} · {p.sub_projects.length} sub project
                                            </div>
                                        </div>
                                        <Badge warna={t.badge}>{pr}%</Badge>
                                    </div>
                                    <div className="my-2">
                                        <Batang persenNilai={pr} warna={t.warna} tinggi="h-2.5" />
                                    </div>
                                    <div className="flex justify-between text-xs text-mut">
                                        <span>
                                            Actual <b className="text-ink">{ringkas(p.actual)}</b>
                                        </span>
                                        <span>
                                            Budget <b className="text-ink">{ringkas(p.budget)}</b>
                                        </span>
                                        <span className={p.budget - p.actual >= 0 ? 'text-green-ink' : 'text-red-ink'}>
                                            Sisa <b>{ringkas(p.budget - p.actual)}</b>
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </Panel>

            {/* 4. progres dokumen */}
            <Panel icon={IKON.dokumen} title="Progres dokumen (semua PO)" className="mb-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    {langkah.map((l) => {
                        const adaTotal = l.total !== undefined;
                        const p = adaTotal ? persen(l.done, l.total) : 100;
                        return (
                            <button
                                type="button"
                                key={l.no}
                                title="Klik untuk lihat daftarnya"
                                onClick={() => setBuka({ th: { no: l.no, judul: l.judul }, k: { label: l.ket, ambil: l.ambil }, konteks: 'Semua PO' })}
                                className="rounded-xl border border-line bg-[#fafbfd] p-3.5 text-left transition hover:border-acc hover:shadow-sm"
                            >
                                <div className="flex items-center gap-2 text-[13px] font-medium text-mut">
                                    <span className="grid h-5 w-5 place-items-center rounded-full bg-[#e8eefb] text-[11px] font-bold text-acc">
                                        {l.no}
                                    </span>
                                    {l.judul}
                                </div>
                                <div className="mt-2 text-2xl font-bold text-[#0f2547]">
                                    {adaTotal ? (
                                        <>
                                            {l.done}
                                            <span className="text-base font-semibold text-mut"> / {l.total}</span>
                                        </>
                                    ) : (
                                        l.nilai
                                    )}
                                </div>
                                <div className="mt-2">
                                    <Batang persenNilai={p} warna={adaTotal && p < 100 ? '#e0a21b' : '#1f9d78'} tinggi="h-1.5" />
                                </div>
                                <div className="mt-1.5 text-xs text-mut">{l.ket}</div>
                            </button>
                        );
                    })}
                </div>
            </Panel>

            {/* 5. perlu tindakan + lisensi */}
            <div className="mb-5 grid gap-5 lg:grid-cols-2">
                <Panel
                    icon={IKON.alert}
                    title="Perlu tindakan segera"
                    kanan={perluTindakan.length > 0 && <Badge warna="amber">{perluTindakan.length} PO</Badge>}
                >
                    {perluTindakan.length === 0 ? (
                        <div className="rounded-lg bg-green-soft px-3 py-3 text-[13px] text-green-ink">
                            Semua PO sudah lengkap dokumennya. 🎉
                        </div>
                    ) : (
                        <div className="max-h-[340px] divide-y divide-line overflow-y-auto">
                            {perluTindakan.map((r) => (
                                <div
                                    key={r.id}
                                    onClick={() => setDetail(detailPo(r))}
                                    title="Klik untuk lihat detail"
                                    className="-mx-2 flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-surface"
                                >
                                    <div className="min-w-0">
                                        <div className="text-sm font-semibold text-ink">PO {r.po_no}</div>
                                        <div className="truncate text-xs text-mut">
                                            {r.name} · {r.sub}
                                        </div>
                                    </div>
                                    <Badge warna="amber">{r.status}</Badge>
                                </div>
                            ))}
                        </div>
                    )}
                </Panel>

                <Panel
                    icon={IKON.lisensi}
                    title="Lisensi & garansi akan berakhir"
                    kanan={dalam30 > 0 && <Badge warna="red">{dalam30} ≤ 30 hari</Badge>}
                >
                    {lis.length === 0 ? (
                        <div className="rounded-lg bg-surface px-3 py-3 text-[13px] text-mut">Belum ada lisensi atau garansi.</div>
                    ) : (
                        <div className="max-h-[340px] divide-y divide-line overflow-y-auto">
                            {lis.slice(0, 8).map((r) => (
                                <div
                                    key={r.key}
                                    onClick={() => setDetail(detailLisensi(r))}
                                    title="Klik untuk lihat detail"
                                    className="-mx-2 flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-surface"
                                >
                                    <div className="min-w-0">
                                        <div className="truncate text-sm font-semibold text-ink">{r.item}</div>
                                        <div className="truncate text-xs text-mut">
                                            {r.jenis} · {r.melekat} · berakhir {tanggal(r.berakhir)}
                                        </div>
                                    </div>
                                    <SisaWaktu akhir={r.berakhir} />
                                </div>
                            ))}
                        </div>
                    )}
                </Panel>
            </div>

            {/* 6. rincian tabel */}
            <Panel
                icon={IKON.tabel}
                title="Rincian budget per project dan sub project"
                kanan={
                    <div className="flex items-center gap-2">
                        <TombolEkspor judul="Rincian budget per project" kolom={kolomAnggaran} rows={barisAnggaran(ps)} />
                        <button
                            type="button"
                            onClick={() => setBukaRincian(!bukaRincian)}
                            className="min-h-[40px] rounded-lg border border-line px-3 text-xs font-medium text-ink hover:bg-surface"
                        >
                            {bukaRincian ? 'Sembunyikan' : 'Tampilkan'}
                        </button>
                    </div>
                }
            >
                {bukaRincian && (
                    <div className={tbl.wrap}>
                        <table className={`${tbl.table} min-w-[820px]`}>
                            <thead className={tbl.thead}>
                                <tr>
                                    <th className={tbl.th}>Project / Sub project</th>
                                    <th className={tbl.thR}>Budget</th>
                                    <th className={tbl.thR}>Actual (PO)</th>
                                    <th className={tbl.thR}>Sisa budget</th>
                                    <th className={`${tbl.th} w-[200px]`}>Terserap</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ps.length === 0 && <BarisKosong span={5}>Belum ada project.</BarisKosong>}

                                {ps.map((p) => (
                                    <FragmentProject key={p.id} p={p} onDetail={setDetail} />
                                ))}

                                {tipe.map((t) => {
                                    const grup = subTipe(t);
                                    const b = grup.reduce((a, p) => a + p.budget, 0);
                                    const ac = grup.reduce((a, p) => a + p.actual, 0);
                                    return (
                                        <tr key={t} className="border-t-2 border-line bg-surface font-bold">
                                            <td className={tbl.td}>Total {t}</td>
                                            <td className={tbl.tdR}>{rupiah(b)}</td>
                                            <td className={tbl.tdR}>{rupiah(ac)}</td>
                                            <td className={`${tbl.tdR} ${b - ac >= 0 ? 'text-green-ink' : 'text-red-ink'}`}>
                                                {rupiah(b - ac)}
                                            </td>
                                            <td className={`${tbl.td} font-normal text-mut`}>{persen(ac, b)}%</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </Panel>
            <PipelineModal
                open={!!buka}
                onClose={() => setBuka(null)}
                chips={buka ? [buka.konteks, `${buka.th.no}. ${buka.th.judul}`, buka.k.label] : []}
                judul={buka ? `${buka.th.judul} · ${buka.k.label}` : ''}
                rows={buka ? buka.k.ambil() : []}
                extra={buka?.k.extra ?? null}
            />
            <DetailModal data={detail} onClose={() => setDetail(null)} />
        </AuthenticatedLayout>
    );
}

function Bar({ actual, budget }) {
    const p = persen(actual, budget);
    return (
        <div>
            <Batang persenNilai={p} warna={tingkat(p).warna} tinggi="h-[7px]" />
            <span className="mt-1 block text-xs text-mut">{p}%</span>
        </div>
    );
}

function BadgeSisa({ budget, actual }) {
    if (!budget) return null;
    const r = Math.round(((budget - actual) / budget) * 100);
    return <Badge warna={r <= 10 ? 'red' : r <= 25 ? 'amber' : 'green'}>sisa {r}%</Badge>;
}

function FragmentProject({ p, onDetail }) {
    const warna = (v) => (v >= 0 ? 'text-green-ink' : 'text-red-ink');
    return (
        <>
            <tr
                className={`${tbl.tr} cursor-pointer bg-[#fafbfd]`}
                onClick={() => onDetail(detailProject(p))}
                title="Klik untuk lihat detail"
            >
                <td className={`${tbl.td} font-bold`}>
                    {p.name}{' '}
                    {p.types.map((t) => (
                        <span key={t} className="ml-1">
                            <Badge warna={t === 'CAPEX' ? 'blue' : 'amber'}>{t}</Badge>
                        </span>
                    ))}
                </td>
                <td className={`${tbl.tdR} font-bold`}>{rupiah(p.budget)}</td>
                <td className={`${tbl.tdR} font-bold`}>{rupiah(p.actual)}</td>
                <td className={tbl.tdR}>
                    <b className={warna(p.budget - p.actual)}>{rupiah(p.budget - p.actual)}</b>
                    <div className="mt-1">
                        <BadgeSisa budget={p.budget} actual={p.actual} />
                    </div>
                </td>
                <td className={tbl.td}>
                    <Bar actual={p.actual} budget={p.budget} />
                </td>
            </tr>

            {p.sub_projects.map((s) => (
                <tr
                    key={s.id}
                    className={`${tbl.tr} cursor-pointer`}
                    onClick={() => onDetail(detailSub(s, p))}
                    title="Klik untuk lihat detail"
                >
                    <td className={`${tbl.td} pl-8`}>
                        <span className="text-mut">{s.kind}</span> {s.code}
                    </td>
                    <td className={tbl.tdR}>{rupiah(s.budget)}</td>
                    <td className={tbl.tdR}>{rupiah(s.actual)}</td>
                    <td className={tbl.tdR}>
                        <span className={warna(s.budget - s.actual)}>{rupiah(s.budget - s.actual)}</span>
                        <div className="mt-1">
                            <BadgeSisa budget={s.budget} actual={s.actual} />
                        </div>
                    </td>
                    <td className={tbl.td}>
                        <Bar actual={s.actual} budget={s.budget} />
                    </td>
                </tr>
            ))}
        </>
    );
}