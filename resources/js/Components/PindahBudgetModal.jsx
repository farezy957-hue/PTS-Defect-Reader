import { input } from '@/Components/FormParts';
import Modal from '@/Components/Modal';
import MoneyInput from '@/Components/MoneyInput';
import { fmt } from '@/lib/format';
import { sisaSof } from '@/lib/swapBudget';
import { router } from '@inertiajs/react';
import { useState } from 'react';

const namaSof = (s) => [s.kind, s.code].filter(Boolean).join(' ');
const GRID = 'grid grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)] gap-2';

function PesanError({ errors }) {
    const pesan = Object.values(errors)[0];
    if (!pesan) return null;
    return (
        <div className="rounded-lg border border-red-ink/30 bg-red-soft px-3 py-2 text-[13px] text-red-ink" role="alert">
            {pesan}
        </div>
    );
}

// Satu jalur swap: daftar source of fund yang boleh diambil budgetnya + nominal yang diambil.
function FormSwap({ sub, daftar, kosong, onClose }) {
    const [jumlah, setJumlah] = useState({});
    const [catatan, setCatatan] = useState('');
    const [proses, setProses] = useState(false);
    const [errors, setErrors] = useState({});

    const nilai = (id) => Number(jumlah[id] || 0);
    const terambil = daftar.reduce((a, r) => a + nilai(r.s.id), 0);
    const adaLebih = daftar.some((r) => nilai(r.s.id) > r.sisa);

    const submit = (e) => {
        e.preventDefault();
        const takes = daftar.filter((r) => nilai(r.s.id) > 0).map((r) => ({ sub_project_id: r.s.id, amount: nilai(r.s.id) }));

        router.post(
            route('subproject.swap.project', sub.id),
            { takes, note: catatan },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setProses(true),
                onFinish: () => setProses(false),
                onSuccess: onClose,
                onError: setErrors,
            },
        );
    };

    if (daftar.length === 0) {
        return <div className="rounded-lg border border-line px-4 py-6 text-center text-[13px] text-mut">{kosong}</div>;
    }

    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="overflow-x-auto rounded-lg border border-line">
                <div className="min-w-[600px]">
                    <div
                        className={`${GRID} border-b border-line bg-surface px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-mut`}
                    >
                        <div>Diambil dari</div>
                        <div className="text-right">Sisa tersedia</div>
                        <div className="text-right">Sisa sesudah</div>
                        <div className="text-right">Ambil (Rp)</div>
                    </div>

                    {daftar.map((r) => {
                        const v = nilai(r.s.id);
                        const lebih = v > r.sisa;
                        return (
                            <div key={r.s.id} className={`${GRID} items-center border-b border-line px-3 py-2.5 last:border-b-0`}>
                                <div className="min-w-0">
                                    <div className="truncate text-[13px] font-medium text-ink" title={namaSof(r.s)}>
                                        {namaSof(r.s)}
                                    </div>
                                    <div className="truncate text-xs text-mut">{r.s.project_name}</div>
                                </div>
                                <div className="text-right text-[13px] tabular-nums text-mut">{fmt(r.sisa)}</div>
                                <div
                                    className={`text-right text-[13px] tabular-nums ${v > 0 && !lebih ? 'font-semibold text-green-ink' : 'text-ink'}`}
                                >
                                    {fmt(lebih ? r.sisa : r.sisa - v)}
                                </div>
                                <div className="flex items-center justify-end gap-1.5">
                                    <MoneyInput
                                        decimals={false}
                                        className={`${input} !min-h-[32px] !w-[112px] !px-2 !py-1 !text-[13px] ${lebih ? '!border-red-ink' : ''}`}
                                        placeholder="0"
                                        value={jumlah[r.s.id] ?? ''}
                                        onChange={(x) => setJumlah((j) => ({ ...j, [r.s.id]: x }))}
                                        aria-label={`Nominal diambil dari ${namaSof(r.s)}`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setJumlah((j) => ({ ...j, [r.s.id]: String(r.sisa) }))}
                                        className="min-h-[32px] flex-none rounded-md border border-line px-2 text-xs font-semibold text-ink hover:bg-surface"
                                    >
                                        Maks
                                    </button>
                                </div>
                                {lebih && (
                                    <div className="col-span-4 text-right text-xs text-red-ink">
                                        Maksimal Rp {fmt(r.sisa)} (sisa budget source of fund ini).
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div
                className={`rounded-lg border px-3 py-2 text-[13px] ${
                    terambil > 0 ? 'border-green-ink/30 bg-green-soft text-green-ink' : 'border-line bg-surface text-mut'
                }`}
                role="status"
            >
                {terambil > 0 ? (
                    <>
                        Dipindah <b>Rp {fmt(terambil)}</b> · budget {namaSof(sub)} jadi <b>Rp {fmt(Number(sub.budget) + terambil)}</b>
                    </>
                ) : (
                    <>Budget yang dipilih berkurang dan budget {namaSof(sub)} bertambah sebesar nominalnya. Total budget tetap sama.</>
                )}
            </div>

            <label className="block text-xs font-semibold text-mut">
                Catatan (opsional)
                <input
                    className={`${input} mt-1 font-normal`}
                    value={catatan}
                    maxLength={255}
                    placeholder="Contoh: dipindah untuk pembelian item tambahan"
                    onChange={(e) => setCatatan(e.target.value)}
                />
            </label>

            <PesanError errors={errors} />

            <div className="flex justify-end gap-2 border-t border-line pt-4">
                <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[42px] rounded-lg border border-line px-[18px] text-sm font-semibold text-ink hover:bg-surface"
                >
                    Batal
                </button>
                <button
                    type="submit"
                    disabled={proses || terambil <= 0 || adaLebih}
                    className="min-h-[42px] rounded-lg bg-acc px-[22px] text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
                >
                    {proses ? 'Menyimpan…' : 'Swap budget'}
                </button>
            </div>
        </form>
    );
}

function Isi({ sub, sumber, onClose }) {
    // Kandidat: tipe budget sama (CAPEX/OPEX), bukan dirinya sendiri, dan masih punya sisa.
    const kandidat = sumber
        .filter((s) => s.id !== sub.id && s.budget_type === sub.budget_type)
        .map((s) => ({ s, sisa: sisaSof(s) }))
        .filter((r) => r.sisa > 0)
        .sort((a, b) => b.sisa - a.sisa);

    // Antar jenis: project yang sama, jenisnya beda (IO <-> Aset <-> Cost Center).
    const antarJenis = kandidat.filter((r) => r.s.project_id === sub.project_id && r.s.kind !== sub.kind);
    // Antar project: project lain, jenis apa pun.
    const antarProject = kandidat.filter((r) => r.s.project_id !== sub.project_id);

    const [tab, setTab] = useState(antarJenis.length === 0 && antarProject.length > 0 ? 'project' : 'jenis');

    const tombolTab = (id, label, jumlah) => (
        <button
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[36px] rounded-lg px-3.5 text-[13px] font-semibold ${tab === id ? 'bg-acc text-white' : 'border border-line text-ink hover:bg-surface'}`}
        >
            {label} <span className="font-normal opacity-80">({jumlah})</span>
        </button>
    );

    return (
        <div className="space-y-4">
            <div className="rounded-lg bg-surface px-3 py-2.5 text-[13px] text-mut">
                Ditambahkan ke{' '}
                <b className="text-ink">
                    {namaSof(sub)} ({sub.project_name})
                </b>{' '}
                · {sub.budget_type} · budget <b className="text-ink">Rp {fmt(sub.budget)}</b>
            </div>

            <div className="flex flex-wrap gap-2">
                {tombolTab('jenis', 'Antar jenis', antarJenis.length)}
                {tombolTab('project', 'Antar project', antarProject.length)}
            </div>

            {tab === 'jenis' ? (
                <FormSwap
                    key="jenis"
                    sub={sub}
                    daftar={antarJenis}
                    onClose={onClose}
                    kosong={`Tidak ada source of fund ${sub.budget_type} lain dengan jenis berbeda di project ini yang masih punya sisa budget.`}
                />
            ) : (
                <FormSwap
                    key="project"
                    sub={sub}
                    daftar={antarProject}
                    onClose={onClose}
                    kosong={`Tidak ada source of fund ${sub.budget_type} di project lain yang masih punya sisa budget.`}
                />
            )}
        </div>
    );
}

// sub: source of fund tujuan (harus punya project_id dan project_name).
// sumber: semua source of fund dari semua project (masing-masing punya project_id, project_name, budget, komit, kind, budget_type).
export default function PindahBudgetModal({ open, onClose, sub, sumber = [] }) {
    return (
        <Modal open={open} onClose={onClose} title="Swap Budget">
            {sub && <Isi sub={sub} sumber={sumber} onClose={onClose} />}
        </Modal>
    );
}