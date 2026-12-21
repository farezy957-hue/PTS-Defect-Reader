import { input } from '@/Components/FormParts';
import Modal from '@/Components/Modal';
import MoneyInput from '@/Components/MoneyInput';
import { fmt } from '@/lib/format';
import { posisiItem, sisaSof } from '@/lib/swapBudget';
import { router } from '@inertiajs/react';
import { useState } from 'react';

const namaItem = (item) => [item.mc, item.description].filter(Boolean).join(' · ') || `Item #${item.id}`;
const namaSof = (s) => [s.kind, s.code].filter(Boolean).join(' ');
const GRID = 'grid grid-cols-[minmax(0,1.5fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_minmax(0,1.1fr)_minmax(0,2.2fr)] gap-2';

function Catatan({ nilai, onChange, placeholder }) {
    return (
        <label className="block text-xs font-semibold text-mut">
            Catatan (opsional)
            <input
                className={`${input} mt-1 font-normal`}
                value={nilai}
                maxLength={255}
                placeholder={placeholder}
                onChange={(e) => onChange(e.target.value)}
            />
        </label>
    );
}

function PesanError({ errors }) {
    const pesan = Object.values(errors)[0];
    if (!pesan) return null;
    return (
        <div className="rounded-lg border border-red-ink/30 bg-red-soft px-3 py-2 text-[13px] text-red-ink" role="alert">
            {pesan}
        </div>
    );
}

function Tombol({ onClose, proses, disabled, label }) {
    return (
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
                disabled={proses || disabled}
                className="min-h-[42px] rounded-lg bg-acc px-[22px] text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
            >
                {proses ? 'Menyimpan…' : label}
            </button>
        </div>
    );
}

// ---------- Tab 1: swap antar item dalam satu source of fund ----------
function TabItem({ sub, onClose }) {
    const baris = posisiItem(sub);
    const [ubah, setUbah] = useState({}); // id -> { arah, jumlah }
    const [catatan, setCatatan] = useState('');
    const [proses, setProses] = useState(false);
    const [errors, setErrors] = useState({});

    const arahDari = (r) => ubah[r.id]?.arah ?? (r.hemat > 0 ? '-' : '+');
    const nilai = (r) => Number(ubah[r.id]?.jumlah || 0);
    const setArah = (r, arah) => setUbah((u) => ({ ...u, [r.id]: { jumlah: u[r.id]?.jumlah ?? '', arah } }));
    const setJumlah = (r, jumlah) => setUbah((u) => ({ ...u, [r.id]: { arah: arahDari(r), jumlah } }));

    const diambil = baris.reduce((a, r) => a + (arahDari(r) === '-' ? nilai(r) : 0), 0);
    const ditambah = baris.reduce((a, r) => a + (arahDari(r) === '+' ? nilai(r) : 0), 0);
    const seimbang = diambil > 0 && Math.abs(diambil - ditambah) < 1;
    const totalEstimasi = baris.reduce((a, r) => a + r.estimasi, 0);

    const batas = (r) => (arahDari(r) === '-' ? Math.floor(r.hemat) : r.adaPo ? Math.floor(r.boros) : Infinity);
    const adaLebih = baris.some((r) => nilai(r) > batas(r));
    const adaHemat = baris.some((r) => r.hemat > 0);

    const isiMaks = (r) => {
        const arah = arahDari(r);
        let v;
        if (arah === '-') {
            v = Math.floor(r.hemat);
        } else {
            const lain = ditambah - nilai(r);
            v = Math.min(batas(r), Math.max(diambil - lain, 0));
        }
        if (v > 0 && Number.isFinite(v)) setJumlah(r, String(v));
    };

    const submit = (e) => {
        e.preventDefault();
        const lines = baris
            .filter((r) => nilai(r) > 0)
            .map((r) => ({ item_id: r.id, arah: arahDari(r), amount: nilai(r) }));

        router.post(
            route('subproject.swap.item', sub.id),
            { lines, note: catatan },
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

    if (baris.length < 2) {
        return (
            <div className="rounded-lg border border-line px-4 py-6 text-center text-[13px] text-mut">
                Perlu minimal 2 item di source of fund ini untuk melakukan swap antar item.
            </div>
        );
    }

    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="rounded-lg bg-surface px-3 py-2.5 text-[13px] text-mut">
                Ambil dana dari item yang <b className="text-green-ink">hemat</b> (actual PO lebih murah) dan tambahkan ke item yang butuh
                dana. Total harus seimbang, jadi total estimasi tidak berubah.
            </div>

            <div className="overflow-x-auto rounded-lg border border-line">
                <div className="min-w-[680px]">
                    <div className={`${GRID} border-b border-line bg-surface px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-mut`}>
                        <div>Item</div>
                        <div className="text-right">Estimasi</div>
                        <div className="text-right">Actual PO</div>
                        <div className="text-right">Selisih</div>
                        <div className="text-right">Ubah</div>
                    </div>

                    {baris.map((r) => {
                        const arah = arahDari(r);
                        const v = nilai(r);
                        const lebih = v > batas(r);
                        const sesudah = r.estimasi + (arah === '+' ? v : -v);
                        return (
                            <div key={r.id} className={`${GRID} items-center border-b border-line px-3 py-2.5 last:border-b-0`}>
                                <div className="min-w-0">
                                    <div className="truncate text-[13px] font-medium text-ink" title={namaItem(r.item)}>
                                        {namaItem(r.item)}
                                    </div>
                                    <div className="text-xs text-mut">{r.pr.no ? `PR ${r.pr.no}` : 'Belum ada PR'}</div>
                                </div>
                                <div className="text-right text-[13px] tabular-nums text-mut">{fmt(Math.round(r.estimasi))}</div>
                                <div className="text-right text-[13px] tabular-nums text-ink">{r.adaPo ? fmt(Math.round(r.actual)) : '—'}</div>
                                <div className="text-right text-xs font-semibold">
                                    {!r.adaPo ? (
                                        <span className="text-mut">Belum PO</span>
                                    ) : r.hemat > 0 ? (
                                        <span className="text-green-ink">Hemat {fmt(Math.floor(r.hemat))}</span>
                                    ) : r.boros > 0 ? (
                                        <span className="text-red-ink">Boros {fmt(Math.floor(r.boros))}</span>
                                    ) : (
                                        <span className="text-mut">Pas</span>
                                    )}
                                </div>
                                <div>
                                    <div className="flex items-center justify-end gap-1.5">
                                        <div className="flex flex-none overflow-hidden rounded-md border border-line">
                                            <button
                                                type="button"
                                                disabled={r.hemat <= 0}
                                                onClick={() => setArah(r, '-')}
                                                aria-label="Ambil dari item ini"
                                                title={r.hemat > 0 ? 'Ambil dana dari item ini' : 'Hanya item yang hemat yang bisa diambil'}
                                                className={`grid h-8 w-7 place-items-center text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40 ${arah === '-' ? 'bg-red-ink text-white' : 'bg-white text-mut hover:bg-surface'}`}
                                            >
                                                −
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setArah(r, '+')}
                                                aria-label="Tambah dana ke item ini"
                                                title="Tambah dana ke item ini"
                                                className={`grid h-8 w-7 place-items-center text-sm font-bold ${arah === '+' ? 'bg-green-ink text-white' : 'bg-white text-mut hover:bg-surface'}`}
                                            >
                                                +
                                            </button>
                                        </div>
                                        <MoneyInput
                                            decimals={false}
                                            className={`${input} !min-h-[32px] !w-[100px] !px-2 !py-1 !text-[13px] ${lebih ? '!border-red-ink' : ''}`}
                                            placeholder="0"
                                            value={ubah[r.id]?.jumlah ?? ''}
                                            onChange={(x) => setJumlah(r, x)}
                                            aria-label={`Nominal untuk ${namaItem(r.item)}`}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => isiMaks(r)}
                                            className="min-h-[32px] flex-none rounded-md border border-line px-2 text-xs font-semibold text-ink hover:bg-surface"
                                        >
                                            Maks
                                        </button>
                                    </div>
                                    {v > 0 && !lebih && (
                                        <div className="mt-1 text-right text-xs text-mut">
                                            Sesudah: <b className="text-ink">{fmt(Math.round(sesudah))}</b>
                                        </div>
                                    )}
                                    {lebih && (
                                        <div className="mt-1 text-right text-xs text-red-ink">
                                            Maksimal Rp {fmt(batas(r))} ({arah === '-' ? 'hemat item ini' : 'kekurangan terhadap actual PO'}).
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[13px]">
                <div className="rounded-lg bg-surface px-3 py-2">
                    <div className="text-xs text-mut">Diambil</div>
                    <div className="font-semibold tabular-nums text-red-ink">Rp {fmt(diambil)}</div>
                </div>
                <div className="rounded-lg bg-surface px-3 py-2">
                    <div className="text-xs text-mut">Ditambahkan</div>
                    <div className="font-semibold tabular-nums text-green-ink">Rp {fmt(ditambah)}</div>
                </div>
                <div className="rounded-lg bg-surface px-3 py-2">
                    <div className="text-xs text-mut">Total estimasi</div>
                    <div className="font-semibold tabular-nums text-ink">Rp {fmt(Math.round(totalEstimasi))}</div>
                </div>
            </div>

            <div
                className={`rounded-lg border px-3 py-2 text-[13px] ${
                    seimbang
                        ? 'border-green-ink/30 bg-green-soft text-green-ink'
                        : diambil > 0 || ditambah > 0
                          ? 'border-amber-ink/30 bg-amber-soft text-amber-ink'
                          : 'border-line bg-surface text-mut'
                }`}
                role="status"
            >
                {seimbang ? (
                    <>Seimbang · total estimasi tetap Rp {fmt(Math.round(totalEstimasi))}</>
                ) : diambil > 0 || ditambah > 0 ? (
                    <>
                        Belum seimbang · selisih <b>Rp {fmt(Math.abs(diambil - ditambah))}</b>
                    </>
                ) : adaHemat ? (
                    <>Pilih item yang diambil (tanda −) dan item yang ditambah (tanda +), lalu isi nominalnya.</>
                ) : (
                    <>Belum ada item yang hemat (actual PO lebih murah dari estimasi), jadi belum ada dana yang bisa diambil.</>
                )}
            </div>

            <Catatan nilai={catatan} onChange={setCatatan} placeholder="Contoh: harga mouse lebih murah, dialihkan ke keyboard" />
            <PesanError errors={errors} />
            <Tombol onClose={onClose} proses={proses} disabled={!seimbang || adaLebih} label="Terapkan swap" />
        </form>
    );
}

// ---------- Tab 2: ambil budget dari source of fund / project lain ----------
function TabProject({ sub, kurang, sumber, onClose }) {
    const daftar = sumber
        .map((s) => ({ s, sisa: sisaSof(s) }))
        .filter((r) => r.sisa > 0)
        .sort((a, b) => b.sisa - a.sisa);

    const [jumlah, setJumlah] = useState({});
    const [catatan, setCatatan] = useState('');
    const [proses, setProses] = useState(false);
    const [errors, setErrors] = useState({});

    const nilai = (id) => Number(jumlah[id] || 0);
    const terambil = daftar.reduce((a, r) => a + nilai(r.s.id), 0);
    const adaLebih = daftar.some((r) => nilai(r.s.id) > r.sisa);
    const sisaKurang = Math.max(kurang - terambil, 0);
    const tertutup = kurang > 0 && sisaKurang === 0;

    const isiMaks = (r) => {
        const butuh = Math.max(kurang - (terambil - nilai(r.s.id)), 0);
        setJumlah((j) => ({ ...j, [r.s.id]: String(Math.min(r.sisa, butuh || r.sisa)) }));
    };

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

    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2.5 text-[13px] text-mut">
                <span>
                    Ditambahkan ke <b className="text-ink">{namaSof(sub)}</b> ({sub.budget_type}) · budget{' '}
                    <b className="text-ink">Rp {fmt(sub.budget)}</b>
                </span>
                {kurang > 0 && <span className="font-semibold text-red-ink">Perlu ditutup Rp {fmt(kurang)}</span>}
            </div>

            {daftar.length === 0 ? (
                <div className="rounded-lg border border-line px-4 py-6 text-center text-[13px] text-mut">
                    Tidak ada source of fund {sub.budget_type} lain (di project mana pun) yang masih punya sisa budget.
                </div>
            ) : (
                <div className="overflow-x-auto rounded-lg border border-line">
                    <div className="min-w-[600px]">
                        <div className="grid grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)] gap-2 border-b border-line bg-surface px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-mut">
                            <div>Source of fund</div>
                            <div className="text-right">Sisa tersedia</div>
                            <div className="text-right">Sisa sesudah</div>
                            <div className="text-right">Ambil (Rp)</div>
                        </div>

                        {daftar.map((r) => {
                            const v = nilai(r.s.id);
                            const lebih = v > r.sisa;
                            return (
                                <div
                                    key={r.s.id}
                                    className="grid grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)] items-center gap-2 border-b border-line px-3 py-2.5 last:border-b-0"
                                >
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
                                        <span
                                            className={`grid h-6 w-6 flex-none place-items-center rounded-md text-sm font-bold ${v > 0 ? 'bg-green-soft text-green-ink' : 'bg-surface text-mut'}`}
                                            aria-hidden="true"
                                        >
                                            −
                                        </span>
                                        <MoneyInput
                                            decimals={false}
                                            className={`${input} !min-h-[32px] !w-[104px] !px-2 !py-1 !text-[13px] ${lebih ? '!border-red-ink' : ''}`}
                                            placeholder="0"
                                            value={jumlah[r.s.id] ?? ''}
                                            onChange={(x) => setJumlah((j) => ({ ...j, [r.s.id]: x }))}
                                            aria-label={`Nominal diambil dari ${namaSof(r.s)}`}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => isiMaks(r)}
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
            )}

            {daftar.length > 0 && (
                <>
                    <div
                        className={`rounded-lg border px-3 py-2 text-[13px] ${
                            tertutup
                                ? 'border-green-ink/30 bg-green-soft text-green-ink'
                                : terambil > 0 && kurang > 0
                                  ? 'border-red-ink/30 bg-red-soft text-red-ink'
                                  : 'border-line bg-surface text-mut'
                        }`}
                        role="status"
                    >
                        {tertutup ? (
                            <>
                                Terambil <b>Rp {fmt(terambil)}</b> · kekurangan tertutup
                            </>
                        ) : terambil > 0 && kurang > 0 ? (
                            <>
                                Terambil <b>Rp {fmt(terambil)}</b> · masih kurang <b>Rp {fmt(sisaKurang)}</b>
                            </>
                        ) : (
                            <>Budget source of fund yang dipilih berkurang dan budget {namaSof(sub)} bertambah sebesar nominalnya.</>
                        )}
                    </div>
                    <Catatan nilai={catatan} onChange={setCatatan} placeholder="Contoh: dipindah untuk pembelian item tambahan" />
                </>
            )}

            <PesanError errors={errors} />
            <Tombol onClose={onClose} proses={proses} disabled={terambil <= 0 || adaLebih} label="Ambil budget" />
        </form>
    );
}

function Isi({ sub, tabAwal, kurang, sumber, hanyaProject, onClose }) {
    const [tab, setTab] = useState(hanyaProject ? 'project' : tabAwal);

    const tombolTab = (id, label) => (
        <button
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[36px] rounded-lg px-3.5 text-[13px] font-semibold ${tab === id ? 'bg-acc text-white' : 'border border-line text-ink hover:bg-surface'}`}
        >
            {label}
        </button>
    );

    return (
        <div className="space-y-4">
            {!hanyaProject && (
                <div className="flex flex-wrap gap-2">
                    {tombolTab('item', 'Antar item')}
                    {tombolTab('project', 'Dari project lain')}
                </div>
            )}
            {tab === 'item' ? (
                <TabItem sub={sub} onClose={onClose} />
            ) : (
                <TabProject sub={sub} kurang={kurang} sumber={sumber} onClose={onClose} />
            )}
        </div>
    );
}

export default function PindahBudgetModal({ open, onClose, sub, tab = 'item', kurang = 0, sumber = [], hanyaProject = false }) {
    return (
        <Modal open={open} onClose={onClose} title="Swap Budget">
            {sub && <Isi sub={sub} tabAwal={tab} kurang={kurang} sumber={sumber} hanyaProject={hanyaProject} onClose={onClose} />}
        </Modal>
    );
}