import Badge from '@/Components/Badge';
import { Field, FormActions, Section, input } from '@/Components/FormParts';
import Modal from '@/Components/Modal';
import MoneyInput from '@/Components/MoneyInput';
import PeringatanBudget, { hitungKebutuhan } from '@/Components/PeringatanBudget';
import { CURRENCIES, PR_TYPES, daftarDokumen } from '@/lib/docs';
import { fmt } from '@/lib/format';
import { useIzin } from '@/lib/izin';
import { useForm } from '@inertiajs/react';
import { useState } from 'react';

const dasar = 'min-h-[32px] rounded-md border border-line bg-white px-2.5 text-xs font-medium hover:bg-surface';
const awalanDari = (t) => (t || '').match(/\((\d+)\)/)?.[1] ?? '';
const totalItem = (i) => Number(i.qty || 0) * Number(i.price || 0);

// ---------- Form tambah item (tanpa data PR) ----------
function FormItem({ subId, sub, onClose, onTambahAnggaran, onSwapBudget, adaSumberBudget }) {
    const { data, setData, post, processing, errors } = useForm({
        mc: '',
        description: '',
        qty: '',
        uom: '',
        price: '',
        currency: 'IDR',
        remark: '',
    });
    const set = (k) => (e) => setData(k, e.target.value);

    const tambahan = hitungKebutuhan([data], sub.usd_rate);
    const sisa = Number(sub.budget) - Number(sub.komit ?? 0);
    const kelebihan = tambahan > 0 && tambahan > sisa;

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                post(route('pritem.store', subId), { preserveScroll: true, onSuccess: onClose });
            }}
            className="grid gap-4 sm:grid-cols-2"
        >
            <Section title="Item (belum ada PR)">
                <Field label="MC (jika ada)" error={errors.mc}>
                    <input className={input} value={data.mc} onChange={set('mc')} autoFocus />
                </Field>
                <Field label="Deskripsi" error={errors.description}>
                    <input className={input} value={data.description} onChange={set('description')} />
                </Field>
                <Field label="Qty *" error={errors.qty}>
                    <MoneyInput className={input} placeholder="0" value={data.qty} onChange={(v) => setData('qty', v)} />
                </Field>
                <Field label="UoM" error={errors.uom}>
                    <input className={input} placeholder="EA" value={data.uom} onChange={set('uom')} />
                </Field>
                <Field label="Currency" error={errors.currency}>
                    <select className={input} value={data.currency} onChange={set('currency')}>
                        {CURRENCIES.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Price / item *" error={errors.price}>
                    <MoneyInput className={input} placeholder="0" value={data.price} onChange={(v) => setData('price', v)} />
                </Field>
                <Field label="Remark item" error={errors.remark} className="sm:col-span-2">
                    <input className={input} value={data.remark} onChange={set('remark')} />
                </Field>
                <div className="rounded-lg bg-surface px-3 py-2 text-xs text-mut sm:col-span-2">
                    Total: <b className="text-ink">{data.currency} {fmt(totalItem(data))}</b>. PR type dan nomor PR diisi nanti saat
                    memilih item lalu klik <b>Buat PR</b>.
                </div>
            </Section>
            <FormActions
                onClose={onClose}
                processing={processing}
                disabled={kelebihan}
                menempel={false}
                atas={
                    <PeringatanBudget
                        kebutuhan={tambahan}
                        sisa={sisa}
                        pesanServer={errors.budget}
                        onTambah={onTambahAnggaran}
                        onAmbil={onSwapBudget ? (k) => onSwapBudget(k) : undefined}
                        ambilAktif={adaSumberBudget}
                    />
                }
            />
        </form>
    );
}

// ---------- Form buat PR dari item terpilih ----------
function FormBuatPr({ subId, terpilih, onClose, onSelesai }) {
    const { data, setData, post, processing, errors } = useForm({
        no: '',
        type: '',
        sow: '',
        description: '',
        remark: '',
        item_ids: terpilih.map((t) => t.item.id),
    });
    const awalan = awalanDari(data.type);
    const akhiran = awalan && data.no.startsWith(awalan) ? data.no.slice(awalan.length) : '';
    const ubahType = (e) => {
        const t = e.target.value;
        const baru = awalanDari(t);
        setData((d) => ({ ...d, type: t, no: baru ? baru + akhiran : '' }));
    };
    const total = {};
    terpilih.forEach(({ item }) => {
        total[item.currency] = (total[item.currency] || 0) + totalItem(item);
    });

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                post(route('pr.buat', subId), {
                    preserveScroll: true,
                    onSuccess: () => {
                        onSelesai();
                        onClose();
                    },
                });
            }}
            className="grid gap-4 sm:grid-cols-2"
        >
            <Section title="Data PR">
                <Field label="PR type *" error={errors.type}>
                    <select className={input} value={data.type} onChange={ubahType} autoFocus>
                        <option value="">Pilih type</option>
                        {PR_TYPES.map((t) => (
                            <option key={t} value={t}>
                                {t}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Nomor PR *" error={errors.no}>
                    <div className="flex">
                        <span className="inline-flex items-center rounded-l-lg border border-r-0 border-line bg-surface px-3 text-sm font-semibold text-ink">
                            {awalan || '----'}
                        </span>
                        <input
                            className={`${input} !rounded-l-none`}
                            value={akhiran}
                            onChange={(e) => setData('no', awalan + e.target.value.replace(/\D/g, ''))}
                            disabled={!awalan}
                            placeholder={awalan ? 'ketik sisa nomor' : 'Pilih PR type dulu'}
                            inputMode="numeric"
                        />
                    </div>
                </Field>
                <Field label="Nomor SOW / Quotation" error={errors.sow}>
                    <input className={input} value={data.sow} onChange={(e) => setData('sow', e.target.value)} />
                </Field>
                <Field label="Deskripsi PR" error={errors.description}>
                    <input className={input} value={data.description} onChange={(e) => setData('description', e.target.value)} />
                </Field>
                <div className="rounded-lg bg-surface px-3 py-2 text-xs text-mut sm:col-span-2">
                    <b className="text-ink">{terpilih.length} item</b> akan masuk PR ini · Total{' '}
                    <b className="text-ink">
                        {Object.keys(total)
                            .map((c) => `${c} ${fmt(total[c])}`)
                            .join(' + ')}
                    </b>
                    {data.type && <> · Dokumen PO: {daftarDokumen(data.type)}.</>}
                </div>
                {errors.item_ids && <div className="text-xs text-red-ink sm:col-span-2">{errors.item_ids}</div>}
            </Section>
            <FormActions onClose={onClose} processing={processing} label="Buat PR" />
        </form>
    );
}

// ---------- Panel "Item belum ada PR" per sub project ----------
// `daftar` = [{ item, pr }] item pada PR draft (tanpa nomor) milik sub project ini.
export default function ItemTanpaPr({ sub, daftar, konteks, onEdit, onHapus, onTambahAnggaran, onSwapBudget, adaSumberBudget }) {
    const { kelola } = useIzin();
    const [pilih, setPilih] = useState([]);
    const [itemModal, setItemModal] = useState(false);
    const [buatModal, setBuatModal] = useState(false);

    if (daftar.length === 0 && !kelola) return null;

    const terpilih = daftar.filter(({ item }) => pilih.includes(item.id));
    const semua = daftar.length > 0 && terpilih.length === daftar.length;
    const toggle = (id) => setPilih((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

    return (
        <div className="rounded-lg border border-dashed border-amber-ink/40 bg-amber-soft/40 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-amber-ink">
                    Item belum ada PR
                    <Badge warna="amber">{daftar.length}</Badge>
                </div>
                {kelola && (
                    <div className="flex flex-wrap gap-1.5">
                        <button className={`${dasar} text-ink`} onClick={() => setItemModal(true)}>
                            + Item
                        </button>
                        <button
                            className="min-h-[32px] rounded-md border border-acc bg-acc px-2.5 text-xs font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={terpilih.length === 0}
                            onClick={() => setBuatModal(true)}
                            title={terpilih.length === 0 ? 'Centang item yang mau dijadikan PR' : undefined}
                        >
                            Buat PR{terpilih.length > 0 ? ` (${terpilih.length})` : ''}
                        </button>
                    </div>
                )}
            </div>

            {daftar.length === 0 ? (
                <div className="mt-2 text-[13px] text-mut">
                    Belum ada item. Klik <b>+ Item</b> untuk mencatat kebutuhan sebelum PR-nya diajukan.
                </div>
            ) : (
                <div className="mt-2 space-y-1.5">
                    {kelola && (
                        <label className="flex items-center gap-2 px-1 text-xs text-mut">
                            <input
                                type="checkbox"
                                checked={semua}
                                onChange={() => setPilih(semua ? [] : daftar.map(({ item }) => item.id))}
                            />
                            Pilih semua
                        </label>
                    )}
                    {daftar.map(({ item, pr }) => (
                        <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-white px-3 py-2">
                            <label className="flex min-w-0 flex-1 items-start gap-2.5">
                                {kelola && (
                                    <input
                                        type="checkbox"
                                        className="mt-1"
                                        checked={pilih.includes(item.id)}
                                        onChange={() => toggle(item.id)}
                                    />
                                )}
                                <span className="min-w-0">
                                    <span className="block text-[13px] font-medium text-ink">
                                        {item.description || 'Tanpa deskripsi'}
                                        {item.mc ? <span className="ml-2 text-xs font-normal text-mut">MC {item.mc}</span> : null}
                                    </span>
                                    <span className="block text-xs text-mut">
                                        {fmt(item.qty)} {item.uom || ''} × {fmt(item.price)} {item.currency} ={' '}
                                        <b className="text-ink">
                                            {item.currency} {fmt(totalItem(item))}
                                        </b>
                                        {item.remark ? ` · ${item.remark}` : ''}
                                    </span>
                                </span>
                            </label>
                            {kelola && (
                                <div className="flex gap-1.5">
                                    <button className={`${dasar} text-ink`} onClick={() => onEdit(pr)}>
                                        Edit
                                    </button>
                                    <button className={`${dasar} text-red-ink`} onClick={() => onHapus(item)}>
                                        Hapus
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            <Modal open={itemModal} onClose={() => setItemModal(false)} title="Tambah item">
                {konteks && <div className="mb-4 rounded-lg bg-surface px-3 py-2 text-xs text-mut">{konteks}</div>}
                <FormItem subId={sub.id} sub={sub} onClose={() => setItemModal(false)} onTambahAnggaran={onTambahAnggaran} onSwapBudget={onSwapBudget} adaSumberBudget={adaSumberBudget} />
            </Modal>
            <Modal open={buatModal} onClose={() => setBuatModal(false)} title="Buat PR dari item terpilih">
                {konteks && <div className="mb-4 rounded-lg bg-surface px-3 py-2 text-xs text-mut">{konteks}</div>}
                <FormBuatPr subId={sub.id} terpilih={terpilih} onClose={() => setBuatModal(false)} onSelesai={() => setPilih([])} />
            </Modal>
        </div>
    );
}