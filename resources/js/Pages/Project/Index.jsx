import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Badge from '@/Components/Badge';
import BudgetTypeModal from '@/Components/BudgetTypeModal';
import ImportCsvModal from '@/Components/ImportCsvModal';
import PoFormModal from '@/Components/PoFormModal';
import PrBlock from '@/Components/PrBlock';
import ItemTanpaPr from '@/Components/ItemTanpaPr';
import PrFormModal from '@/Components/PrFormModal';
import RiwayatReject from '@/Components/RiwayatReject';
import RiwayatSwap from '@/Components/RiwayatSwap';
import ProjectFormModal from '@/Components/ProjectFormModal';
import SubProjectFormModal from '@/Components/SubProjectFormModal';
import PindahBudgetModal from '@/Components/PindahBudgetModal';
import TambahAnggaranModal from '@/Components/TambahAnggaranModal';
import TombolEkspor from '@/Components/TombolEkspor';
import { fmt, persen, rupiah, tanggal } from '@/lib/format';
import { cocok, useQuery } from '@/lib/search';
import { useDialog } from '@/Components/Dialog';
import { useIzin } from '@/lib/izin';
import { barisAnggaran, kolomAnggaran } from '@/lib/kolom';
import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

const dasar = 'min-h-[32px] rounded-md border border-line bg-white px-2.5 text-xs font-medium hover:bg-surface';
const tombol = `${dasar} text-ink`;
const tombolBahaya = `${dasar} text-red-ink`;
const tombolUtama = 'min-h-[32px] rounded-md border border-acc bg-acc px-2.5 text-xs font-medium text-white hover:opacity-90';
const tambahan = (s) => (s.budget_additions ?? []).reduce((a, x) => a + Number(x.amount), 0);
const warnaTipe = (t) => (t === 'CAPEX' ? 'blue' : 'amber');

function Sisa({ budget, actual, className = '' }) {
    const sisa = budget - actual;
    return (
        <b className={`${sisa >= 0 ? 'text-green-ink' : 'text-red-ink'} ${className}`}>
            {rupiah(sisa)}
        </b>
    );
}

export default function Index({ projects }) {
    const [projModal, setProjModal] = useState({ open: false, project: null });
    const [tipeModal, setTipeModal] = useState({ open: false, project: null });
    const [subModal, setSubModal] = useState({ open: false, projectId: null, sub: null });
    const [anggaranModal, setAnggaranModal] = useState({ open: false, sub: null });
    const [swapModal, setSwapModal] = useState({ open: false, subId: null, tab: 'item', kurang: 0, hanyaProject: false });
    const [prModal, setPrModal] = useState({ open: false, subId: null, pr: null, konteks: '' });
    const [poModal, setPoModal] = useState({ open: false, pr: null, po: null, konteks: '' });
    // Awal dibuka: semua project tertutup detailnya (kecuali project yang dituju dari link PR & PO).
    const [tutup, setTutup] = useState(() => {
        const dituju = new URL(window.location.href).searchParams.get('project');
        return Object.fromEntries(projects.filter((p) => String(p.id) !== dituju).map((p) => [p.id, true]));
    });
    const [tutupSub, setTutupSub] = useState({});
    const [impor, setImpor] = useState(false);

    const q = useQuery();
    const { kelola } = useIzin();

    // Datang dari link di PR & PO / Invoice & SES (?project=ID): tampilkan hanya project itu.
    const { url } = usePage();
    const fokus = new URL(url, 'http://x').searchParams.get('project');

    const teksPo = (po) => [po.po_no, po.buyer, po.rfc_no, po.contract_no, po.remark, ...po.items.map((i) => i.description)];
    const teksPr = (pr) => [pr.no, pr.sow, pr.description, pr.remark, pr.type, pr.status, ...pr.items.map((i) => i.description)];
    const prCocok = (pr) =>
        cocok(q, ...teksPr(pr)) || pr.purchase_orders.some((po) => cocok(q, ...teksPo(po)));
    const subCocok = (s) => cocok(q, s.kind, s.budget_type, s.code, s.capex_no, s.cost_center);

    const hasil = q.trim()
        ? projects.flatMap((p) => {
              const semuaP = cocok(q, p.name, p.types.join(' '));
              const subs = p.sub_projects.flatMap((s) => {
                  const semuaS = semuaP || subCocok(s);
                  const prs = semuaS
                      ? s.purchase_requests
                      : s.purchase_requests.filter(prCocok);
                  return semuaS || prs.length
                      ? [{ ...s, purchase_requests: prs }]
                      : [];
              });
              return semuaP || subs.length
                  ? [{ ...p, jumlah_sub: p.sub_projects.length, sub_projects: subs }]
                  : [];
          })
        : projects;

    const tampil = fokus ? hasil.filter((p) => String(p.id) === fokus) : hasil;

    const toggle = (setter) => (id) => setter((s) => ({ ...s, [id]: !s[id] }));

    const { konfirmasi, tanya, info } = useDialog();
    const gagal = (e) => info({ judul: 'Tidak bisa diproses', pesan: String(Object.values(e)[0] ?? 'Terjadi kesalahan.') });

    const hapus = async (pesan, url) => {
        if (await konfirmasi({ judul: 'Hapus data', pesan, bahaya: true, ok: 'Hapus' })) {
            router.delete(url, { preserveScroll: true });
        }
    };

    const hapusTipe = async (p, t) => {
        if (
            await konfirmasi({
                judul: 'Hapus budget type',
                pesan: `Hapus budget type ${t} dari project "${p.name}"?`,
                bahaya: true,
                ok: 'Hapus',
            })
        ) {
            router.delete(route('budgettype.destroy', { project: p.id, type: t }), { preserveScroll: true, onError: gagal });
        }
    };

    const batalkanTambahan = async (a) => {
        if (
            await konfirmasi({
                judul: 'Batalkan tambahan anggaran',
                pesan: `Batalkan tambahan ${rupiah(a.amount)}? Budget akan berkurang sebesar itu.`,
                bahaya: true,
                ok: 'Batalkan tambahan',
                batal: 'Kembali',
            })
        ) {
            router.delete(route('subproject.anggaran.destroy', a.id), { preserveScroll: true, onError: gagal });
        }
    };

    const subDari = (id) => projects.flatMap((p) => p.sub_projects).find((s) => s.id === id);
    // Sumber budget untuk swap: source of fund lain di project mana pun dengan tipe budget yang sama.
    const sumberLain = (id) => {
        const tipe = subDari(id)?.budget_type;
        return projects.flatMap((p) =>
            p.sub_projects.filter((s) => s.id !== id && s.budget_type === tipe).map((s) => ({ ...s, project_name: p.name })),
        );
    };
    const adaSumber = (id) => sumberLain(id).some((s) => Number(s.budget || 0) - Number(s.komit || 0) >= 1);

    const ubahStatusItem = async (item, status) => {
        if (status === item.status) return;

        if (status === '__HAPUS__') {
            const ya = await konfirmasi({
                judul: 'Hapus item',
                pesan: `Hapus item "${item.description || 'tanpa nama'}" dari PR ini?`,
                bahaya: true,
                ok: 'Hapus',
            });
            if (ya) router.delete(route('pritem.destroy', item.id), { preserveScroll: true, onError: gagal });
            return;
        }

        if (status === 'REJECTED') {
            const alasan = await tanya({
                judul: 'Reject item',
                pesan: `Alasan reject item "${item.description || 'tanpa nama'}"?\nMasuk riwayat. PR pengganti harus pakai nomor baru.`,
                label: 'Alasan reject',
                wajib: true,
                pesanWajib: 'Alasan reject wajib diisi.',
                ok: 'Reject item',
                bahaya: true,
            });
            if (alasan === null) return;
            router.patch(route('pritem.reject', item.id), { reason: alasan }, { preserveScroll: true, onError: gagal });
            return;
        }

        router.patch(route('pritem.status', item.id), { status }, { preserveScroll: true, onError: gagal });
    };

    // Item yang di-reject dikumpulkan per project (terbaru dulu).
    const riwayatReject = (p) =>
        p.sub_projects
            .flatMap((s) =>
                s.purchase_requests.flatMap((pr) =>
                    pr.items.filter((i) => i.status === 'REJECTED').map((item) => ({ item, pr, sub: s })),
                ),
            )
            .sort((a, b) => String(b.item.rejected_at).localeCompare(String(a.item.rejected_at)));

    const tipeProject = (id) => projects.find((x) => x.id === id)?.types ?? ['CAPEX', 'OPEX'];

    return (
        <AuthenticatedLayout title="Project & Anggaran">
            <Head title="Project & Anggaran" />

            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3.5">
                <div>
                    <h2 className="mb-1 text-lg font-bold">Project budget list</h2>
                    <div className="text-[13px] text-mut">
                        Kelola project, sub project, PR, dan PO dalam satu tempat.
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    <TombolEkspor
                        judul="Project & Anggaran"
                        kolom={kolomAnggaran}
                        rows={barisAnggaran(tampil)}
                        onImpor={kelola ? () => setImpor(true) : null}
                    />
                    {kelola && (
                        <button
                            onClick={() => setProjModal({ open: true, project: null })}
                            className="min-h-[44px] rounded-lg bg-acc px-[18px] text-sm font-semibold text-white"
                        >
                            + Project baru
                        </button>
                    )}
                </div>
            </div>

            {fokus && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-4 py-2.5 text-[13px] text-mut">
                    <span>
                        Menampilkan satu project: <b className="text-ink">{projects.find((p) => String(p.id) === fokus)?.name ?? '-'}</b>
                    </span>
                    <button
                        type="button"
                        onClick={() => router.visit(route('project.index'))}
                        className="font-semibold text-lnk hover:underline"
                    >
                        Tampilkan semua project
                    </button>
                </div>
            )}

            {tampil.length === 0 && (
                <div className="rounded-xl border border-line bg-white p-5 text-mut">
                    {projects.length === 0 ? (
                        <>
                            Belum ada project. Klik <b>+ Project baru</b> untuk memulai.
                        </>
                    ) : (
                        'Tidak ada data yang cocok dengan pencarian.'
                    )}
                </div>
            )}

            {tampil.map((p) => {
                const budget = Number(p.budget);
                const actual = Number(p.actual);
                const terbuka = !tutup[p.id];

                return (
                    <section
                        key={p.id}
                        className="mb-3 rounded-[14px] border border-line bg-white px-[18px] py-4 shadow-sm"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="min-w-0 flex-1 basis-[260px]">
                                <div className="text-[17px] font-bold leading-snug">{p.name}</div>
                                <div className="mt-1.5 flex flex-wrap items-center gap-[7px] text-xs text-mut">
                                    {p.types.map((t) => {
                                        const kosong =
                                            p.rincian_tipe.find((r) => r.type === t)?.jumlah_sub === 0;
                                        return (
                                            <span key={t} className="inline-flex items-center gap-1">
                                                <Badge warna={warnaTipe(t)}>{t}</Badge>
                                                {kelola && p.types.length > 1 && kosong && (
                                                    <button
                                                        title={`Hapus budget type ${t}`}
                                                        onClick={() => hapusTipe(p, t)}
                                                        className="px-0.5 text-sm leading-none text-mut hover:text-red-ink"
                                                    >
                                                        ×
                                                    </button>
                                                )}
                                            </span>
                                        );
                                    })}
                                    <span>·</span>
                                    <span>{p.jumlah_sub ?? p.sub_projects.length} sub project</span>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
{kelola && (
<>
                                {p.types.length < 2 && (
                                    <button
                                        className={tombol}
                                        onClick={() => setTipeModal({ open: true, project: p })}
                                    >
                                        + Budget type
                                    </button>
                                )}
                                <button
                                    className={tombol}
                                    onClick={() => setSubModal({ open: true, projectId: p.id, sub: null })}
                                >
                                    + Source of fund
                                </button>
                                <button
                                    className={tombol}
                                    onClick={() => setProjModal({ open: true, project: p })}
                                >
                                    Edit
                                </button>
                                <button
                                    className={tombolBahaya}
                                    onClick={() =>
                                        hapus(
                                            `Hapus project "${p.name}" beserta semua sub project, PR, dan PO-nya?`,
                                            route('project.destroy', p.id),
                                        )
                                    }
                                >
                                    Hapus
                                </button>
</>
)}
                                <button
                                    className="min-h-[36px] rounded-lg border border-line px-3 text-[13px] font-medium"
                                    onClick={() => toggle(setTutup)(p.id)}
                                >
                                    {terbuka ? 'Tutup detail' : 'Lihat detail'}
                                </button>
                            </div>
                        </div>

                                                {p.types.length > 1 && (
                            <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                                {p.rincian_tipe.map((r) => (
                                    <div key={r.type} className="rounded-lg border border-line bg-white p-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <Badge warna={warnaTipe(r.type)}>{r.type}</Badge>
                                                <span className="text-xs text-mut">{r.jumlah_sub} sub project</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-semibold text-mut">
                                                    {persen(r.actual, r.budget)}% terpakai
                                                </span>
{kelola && (
                                                <button
                                                    className={`${tombolBahaya} disabled:cursor-not-allowed disabled:opacity-40`}
                                                    disabled={r.jumlah_sub > 0}
                                                    title={
                                                        r.jumlah_sub > 0
                                                            ? `Hapus dulu sub project ${r.type}-nya`
                                                            : `Hapus budget type ${r.type}`
                                                    }
                                                    onClick={() => hapusTipe(p, r.type)}
                                                >
                                                    Hapus tipe
                                                </button>
)}
                                            </div>
                                        </div>

                                        <div className="mt-2.5 grid grid-cols-3 gap-3">
                                            <div>
                                                <span className="block text-[11px] uppercase tracking-wide text-mut">Budget</span>
                                                <b className="text-[13px] tabular-nums">{rupiah(r.budget)}</b>
                                            </div>
                                            <div>
                                                <span className="block text-[11px] uppercase tracking-wide text-mut">Actual</span>
                                                <b className="text-[13px] tabular-nums">{rupiah(r.actual)}</b>
                                            </div>
                                            <div>
                                                <span className="block text-[11px] uppercase tracking-wide text-mut">Sisa</span>
                                                <Sisa budget={r.budget} actual={r.actual} className="text-[13px] tabular-nums" />
                                            </div>
                                        </div>

                                        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-blue-soft">
                                            <div
                                                className={`h-full ${r.actual > r.budget ? 'bg-red-ink' : 'bg-acc'}`}
                                                style={{ width: Math.min(persen(r.actual, r.budget), 100) + '%' }}
                                            />
                                        </div>

                                        {r.tambahan > 0 && (
                                            <div className="mt-2 text-xs text-mut">
                                                Termasuk tambahan anggaran{' '}
                                                <b className="text-green-ink">+ {rupiah(r.tambahan)}</b> · budget awal{' '}
                                                {rupiah(r.budget - r.tambahan)}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {terbuka && (
                            <div className="mt-3 space-y-3">
                                {p.sub_projects.length === 0 && (
                                    <div className="px-1 text-[13px] text-mut">Belum ada sub project.</div>
                                )}

                                {p.sub_projects.map((s) => {
                                    const sb = Number(s.budget);
                                    const sa = Number(s.actual);
                                    const sTerbuka = !tutupSub[s.id];
                                    const konteksSub = `${p.name} › ${s.kind} ${s.code}`;

                                    return (
                                        <article
                                            key={s.id}
                                            className="rounded-xl border border-line bg-surface p-3.5"
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-4">
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        {p.types.length > 1 && (
                                                            <Badge warna={warnaTipe(s.budget_type)}>{s.budget_type}</Badge>
                                                        )}
                                                        <Badge>{s.kind}</Badge>
                                                        <strong className="text-[15px]">{s.code}</strong>
                                                    </div>
                                                    <div className="mt-1.5 text-xs text-mut">
                                                        {s.capex_no ? `CAPEX ${s.capex_no} · ` : ''}
                                                        Cost Center {s.cost_center || '-'} · USD Rate{' '}
                                                        {fmt(s.usd_rate || 15500)}
                                                        {s.warranty_kind && s.warranty_end
                                                            ? ` · ${s.warranty_kind} until ${tanggal(s.warranty_end)}`
                                                            : ''}
                                                    </div>
                                                </div>
                                                <div className="w-full min-w-[260px] rounded-lg border border-line bg-white px-3.5 py-2.5 sm:w-auto">
                                                    <div className="grid grid-cols-3 gap-5">
                                                        <div>
                                                            <small className="block text-xs text-mut">Budget</small>
                                                            <b className="text-[13px]">{rupiah(sb)}</b>
                                                        </div>
                                                        <div>
                                                            <small className="block text-xs text-mut">Actual</small>
                                                            <b className="text-[13px]">{rupiah(sa)}</b>
                                                        </div>
                                                        <div>
                                                            <small className="block text-xs text-mut">Remaining</small>
                                                            <Sisa budget={sb} actual={sa} className="text-[13px]" />
                                                        </div>
                                                    </div>
                                                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface">
                                                        <div
                                                            className={`h-full ${sa > sb ? 'bg-red-ink' : 'bg-acc'}`}
                                                            style={{ width: `${Math.min(persen(sa, sb), 100)}%` }}
                                                        />
                                                    </div>
                                                    <div className="mt-1 text-right text-[11px] text-mut">{persen(sa, sb)}% terserap</div>
                                                </div>
                                            </div>
                                            {s.budget_additions?.length > 0 && (
                                                <details className="mt-2 text-xs text-mut">
                                                    <summary className="cursor-pointer font-medium text-lnk">
                                                        Ada tambahan anggaran {rupiah(tambahan(s))} ({s.budget_additions.length}x) · budget awal{' '}
                                                        {rupiah(sb - tambahan(s))}
                                                    </summary>
                                                    <ul className="mt-1.5 space-y-0.5 rounded-lg border border-line bg-white px-3 py-2">
                                                        {s.budget_additions.map((a) => (
                                                            <li key={a.id} className="flex flex-wrap justify-between gap-2">
                                                                <span>
                                                                    {tanggal(a.created_at)}
                                                                    {a.note ? ` · ${a.note}` : ''}
                                                                </span>
                                                                                                                                <span className="flex items-center gap-2">
                                                                    <b className="text-green-ink">+ {rupiah(a.amount)}</b>
{kelola && (
                                                                    <button
                                                                        className="text-red-ink hover:underline"
                                                                        onClick={() => batalkanTambahan(a)}
                                                                    >
                                                                        Hapus
                                                                    </button>
)}
                                                                </span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </details>
                                            )}
                                            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2 border-t border-line pt-3">
                                                {kelola && (
                                                    <>
                                                        <div className="flex flex-wrap gap-1.5">
                                                            <button
                                                                className={tombolUtama}
                                                                onClick={() =>
                                                                    setPrModal({
                                                                        open: true,
                                                                        subId: s.id,
                                                                        pr: null,
                                                                        konteks: konteksSub,
                                                                    })
                                                                }
                                                            >
                                                                + PR
                                                            </button>
                                                            <button className={tombol} onClick={() => setAnggaranModal({ open: true, sub: s })}>
                                                                + Anggaran
                                                            </button>
                                                            <button
                                                                className={tombol}
                                                                onClick={() =>
                                                                    setSwapModal({ open: true, subId: s.id, tab: 'item', kurang: 0, hanyaProject: false })
                                                                }
                                                            >
                                                                Swap budget
                                                            </button>
                                                        </div>

                                                        <span className="hidden h-5 w-px bg-line sm:block" />

                                                        <div className="flex flex-wrap gap-1.5">
                                                            <button
                                                                className={tombol}
                                                                onClick={() => setSubModal({ open: true, projectId: p.id, sub: s })}
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                className={tombolBahaya}
                                                                onClick={() =>
                                                                    hapus(
                                                                        `Hapus source of fund ${s.code} beserta PR dan PO-nya?`,
                                                                        route('subproject.destroy', s.id),
                                                                    )
                                                                }
                                                            >
                                                                Hapus
                                                            </button>
                                                        </div>
                                                    </>
                                                )}

                                                <button
                                                    className="ml-auto inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium text-ink hover:bg-surface"
                                                    onClick={() => toggle(setTutupSub)(s.id)}
                                                >
                                                    {sTerbuka ? 'Tutup detail' : 'Lihat detail'}
                                                    <svg
                                                        viewBox="0 0 24 24"
                                                        className={`h-3.5 w-3.5 transition-transform ${sTerbuka ? 'rotate-180' : ''}`}
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.5"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <path d="M6 9l6 6 6-6" />
                                                    </svg>
                                                </button>
                                            </div>

                                            {sTerbuka && (
                                                <div className="mt-3 space-y-3">
                                                    <ItemTanpaPr
                                                        sub={s}
                                                        konteks={konteksSub}
                                                        daftar={s.purchase_requests
                                                            .filter((x) => !x.no)
                                                            .flatMap((x) =>
                                                                x.items.filter((i) => i.status !== 'REJECTED').map((i) => ({ item: i, pr: x })),
                                                            )}
                                                        onEdit={(pr) => setPrModal({ open: true, subId: s.id, pr, konteks: konteksSub })}
                                                        onHapus={(item) => ubahStatusItem(item, '__HAPUS__')}
                                                        onTambahAnggaran={() => setAnggaranModal({ open: true, sub: s })}
                                                        onSwapBudget={(kurang) => setSwapModal({ open: true, subId: s.id, tab: 'project', kurang, hanyaProject: true })}
                                                        adaSumberBudget={adaSumber(s.id)}
                                                    />

                                                    <RiwayatSwap daftar={s.riwayat_swap ?? []} />

                                                    {s.purchase_requests.filter((x) => x.no).length === 0 && (
                                                        <div className="px-1 text-[13px] text-mut">
                                                            Belum ada PR bernomor. Klik + PR, atau catat item dulu lewat + Item.
                                                        </div>
                                                    )}

                                                    {s.purchase_requests.filter((x) => x.no).map((pr) => (
                                                        <PrBlock
                                                            key={pr.id}
                                                            pr={pr}
                                                            sub={s}
                                                            onStatus={ubahStatusItem}
                                                            onAddPo={() =>
                                                                setPoModal({
                                                                    open: true,
                                                                    pr,
                                                                    po: null,
                                                                    konteks: `${konteksSub} › PR ${pr.no ?? '(draft)'}`,
                                                                })
                                                            }
                                                            onEditPr={() =>
                                                                setPrModal({
                                                                    open: true,
                                                                    subId: s.id,
                                                                    pr,
                                                                    konteks: konteksSub,
                                                                })
                                                            }
                                                            onDeletePr={() =>
                                                                hapus(
                                                                    `Hapus PR ${pr.no ?? '(draft)'} beserta item dan PO-nya?`,
                                                                    route('pr.destroy', pr.id),
                                                                )
                                                            }
                                                            onEditPo={(po) =>
                                                                setPoModal({
                                                                    open: true,
                                                                    pr,
                                                                    po,
                                                                    konteks: `${konteksSub} › PR ${pr.no ?? '(draft)'}`,
                                                                })
                                                            }
                                                            onDeletePo={(po) =>
                                                                hapus(
                                                                    `Hapus PO ${po.po_no}?`,
                                                                    route('po.destroy', po.id),
                                                                )
                                                            }
                                                        />
                                                    ))}
                                                </div>
                                            )}
                                        </article>
                                    );
                                })}
                            </div>
                        )}

                        {terbuka && (
                            <RiwayatReject
                                daftar={riwayatReject(p)}
                                onHapus={(item) => ubahStatusItem(item, '__HAPUS__')}
                            />
                        )}
                    </section>
                );
            })}

            <ProjectFormModal
                open={projModal.open}
                project={projModal.project}
                onClose={() => setProjModal({ open: false, project: null })}
            />
            <BudgetTypeModal
                open={tipeModal.open}
                project={tipeModal.project}
                onClose={() => setTipeModal({ open: false, project: null })}
            />
            <SubProjectFormModal
                open={subModal.open}
                projectId={subModal.projectId}
                types={tipeProject(subModal.projectId)}
                sub={subModal.sub}
                onClose={() => setSubModal({ open: false, projectId: null, sub: null })}
            />
             <TambahAnggaranModal
                open={anggaranModal.open}
                sub={anggaranModal.sub}
                onClose={() => setAnggaranModal({ open: false, sub: null })}
            />
            <PindahBudgetModal
                open={swapModal.open}
                sub={swapModal.subId ? subDari(swapModal.subId) : null}
                tab={swapModal.tab}
                kurang={swapModal.kurang}
                hanyaProject={swapModal.hanyaProject}
                sumber={swapModal.subId ? sumberLain(swapModal.subId) : []}
                onClose={() => setSwapModal({ open: false, subId: null, tab: 'item', kurang: 0, hanyaProject: false })}
            />
            <PrFormModal
                open={prModal.open}
                subProjectId={prModal.subId}
                sub={subDari(prModal.subId)}
                onTambahAnggaran={() => setAnggaranModal({ open: true, sub: subDari(prModal.subId) })}
                onSwapBudget={(kurang) => setSwapModal({ open: true, subId: prModal.subId, tab: 'project', kurang, hanyaProject: true })}
                adaSumberBudget={prModal.subId ? adaSumber(prModal.subId) : false}
                pr={prModal.pr}
                konteks={prModal.konteks}
                onClose={() => setPrModal({ open: false, subId: null, pr: null, konteks: '' })}
            />
            <PoFormModal
                open={poModal.open}
                pr={poModal.pr}
                po={poModal.po}
                konteks={poModal.konteks}
                onClose={() => setPoModal({ open: false, pr: null, po: null, konteks: '' })}
            />
            <ImportCsvModal
                open={impor}
                projects={projects}
                onClose={() => setImpor(false)}
            />
        </AuthenticatedLayout>
    );
}