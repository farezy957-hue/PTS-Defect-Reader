import Modal from '@/Components/Modal';
import { Field, FormActions, Section, input } from '@/Components/FormParts';
import MoneyInput from '@/Components/MoneyInput';
import PeringatanBudget, { hitungKebutuhan } from '@/Components/PeringatanBudget';
import { CURRENCIES, PR_TYPES, STATUS_ITEM, daftarDokumen } from '@/lib/docs';
import { angka, fmt } from '@/lib/format';
import { useForm } from '@inertiajs/react';

const itemKosong = () => ({
    id: null,
    status: 'PR RAISED',
    mc: '',
    description: '',
    qty: '',
    uom: '',
    price: '',
    currency: 'IDR',
    remark: '',
});

const totalItem = (it) => Number(it.qty || 0) * Number(it.price || 0);

function Form({ subProjectId, sub, pr, onClose, onTambahAnggaran, onSwapBudget, adaSumberBudget }) {
    const edit = !!pr;
    const { data, setData, post, patch, processing, errors } = useForm({
        no: pr?.no ?? '',
        type: pr?.type ?? '',
        sow: pr?.sow ?? '',
        description: pr?.description ?? '',
        remark: pr?.remark ?? '',
        items: pr?.items?.length
            ? pr.items.map((i) => ({
                  id: i.id,
                  status: i.status ?? 'PR RAISED',
                  mc: i.mc ?? '',
                  description: i.description ?? '',
                  qty: angka(i.qty),
                  uom: i.uom ?? '',
                  price: angka(i.price),
                  currency: i.currency,
                  remark: i.remark ?? '',
              }))
            : [itemKosong()],
    });

    const set = (k) => (e) => setData(k, e.target.value);

    // Awalan nomor PR ditentukan PR type (mis. "Material (1170)" -> 1170) dan tidak bisa dihapus.
    const awalanDari = (t) => (t || '').match(/\((\d+)\)/)?.[1] ?? '';
    const awalan = awalanDari(data.type);
    const akhiran = awalan && data.no.startsWith(awalan) ? data.no.slice(awalan.length) : '';
    const ubahType = (e) => {
        const t = e.target.value;
        const baru = awalanDari(t);
        setData((d) => ({ ...d, type: t, no: baru ? baru + akhiran : '' }));
    };
    const ubahAkhiran = (e) => setData('no', awalan + e.target.value.replace(/\D/g, ''));

    const ubahItem = (idx, k, v) =>
        setData(
            'items',
            data.items.map((it, i) => (i === idx ? { ...it, [k]: v } : it)),
        );

    const tambahItem = () => setData('items', [...data.items, itemKosong()]);

    const hapusItem = (idx) => {
        if (data.items.length > 1) {
            setData('items', data.items.filter((_, i) => i !== idx));
        }
    };

    const totalPr = () => {
        const m = {};
        data.items.forEach((it) => {
            m[it.currency] = (m[it.currency] || 0) + totalItem(it);
        });
        const k = Object.keys(m).filter((c) => m[c] > 0);
        return k.length ? k.map((c) => `${c} ${fmt(m[c])}`).join(' + ') : '-';
    };

    const submit = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: onClose };
        if (edit) patch(route('pr.update', pr.id), opts);
        else post(route('pr.store', subProjectId), opts);
    };

    // Cek sisa budget: tambahan kebutuhan = item di form dikurangi item PR ini yang sudah tersimpan.
    const dipakaiPo = new Set((pr?.purchase_orders ?? []).flatMap((po) => (po.items ?? []).map((i) => i.id)));
    const lama = pr ? hitungKebutuhan(pr.items ?? [], sub?.usd_rate, dipakaiPo) : 0;
    const tambahan = hitungKebutuhan(data.items, sub?.usd_rate, dipakaiPo) - lama;
    const sisa = sub ? Number(sub.budget) - Number(sub.komit ?? 0) : Infinity;
    const kelebihan = sub ? tambahan > 0 && tambahan > sisa : false;

    // Data PR boleh kosong (draft). Begitu salah satu terisi, type dan nomor PR jadi wajib.
    const dataPrTerisi = !!(data.type || data.no || data.sow);

    // Material (1170), Direct (1171), dan Asset (1172) wajib isi MC. Service (1174) tidak.
    const wajibMc = /1170|1171|1172/.test(data.type);

    const errItem = (idx) =>
        Object.keys(errors)
            .filter((k) => k.startsWith(`items.${idx}.`))
            .map((k) => errors[k])[0];

    return (
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <Section title="Data PR">
                <Field label={dataPrTerisi ? 'PR type *' : 'PR type'} error={errors.type}>
                    <select className={input} value={data.type} onChange={ubahType} autoFocus>
                        <option value="">Pilih type</option>
                        {PR_TYPES.map((t) => (
                            <option key={t} value={t}>
                                {t}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label={dataPrTerisi ? 'Nomor PR *' : 'Nomor PR'} error={errors.no}>
                    <div className="flex">
                        <span className="inline-flex items-center rounded-l-lg border border-r-0 border-line bg-surface px-3 text-sm font-semibold text-ink">
                            {awalan || '----'}
                        </span>
                        <input
                            className={`${input} !rounded-l-none`}
                            value={akhiran}
                            onChange={ubahAkhiran}
                            disabled={!awalan}
                            placeholder={awalan ? 'ketik sisa nomor' : 'Pilih PR type dulu'}
                            inputMode="numeric"
                        />
                    </div>
                </Field>
                <Field label="Nomor SOW / Quotation" error={errors.sow}>
                    <input className={input} value={data.sow} onChange={set('sow')} />
                </Field>
                <Field label="Deskripsi PR" error={errors.description}>
                    <input className={input} value={data.description} onChange={set('description')} />
                </Field>
                <div className="rounded-lg bg-amber-soft px-3 py-2 text-xs text-amber-ink sm:col-span-2">
                    Data PR boleh dikosongkan dulu, item akan tersimpan sebagai <b>DRAFT</b>. Kalau PR type, nomor, atau SOW
                    diisi, PR type dan Nomor PR jadi wajib.
                </div>
                <div className="rounded-lg bg-surface px-3 py-2 text-xs text-mut sm:col-span-2">
                    {data.type
                        ? `Dokumen PO untuk type ini: ${daftarDokumen(data.type)}.`
                        : 'Pilih PR type untuk melihat dokumen PO yang berlaku.'}
                </div>
            </Section>

            <Section title="Item PR">
                <div className="space-y-3 sm:col-span-2">
                    {data.items.map((it, idx) => (
                        <div key={idx} className="rounded-xl border border-line bg-surface p-3.5">
                            <div className="mb-2.5 flex items-center justify-between">
                                <span className="text-xs font-semibold text-ink">Item {idx + 1}</span>
                                {data.items.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => hapusItem(idx)}
                                        className="min-h-[28px] rounded-md border border-line bg-white px-2.5 text-xs font-medium text-red-ink hover:bg-red-soft"
                                    >
                                        Hapus item
                                    </button>
                                )}
                            </div>

                            <div className="grid gap-2.5 sm:grid-cols-4">
                                <Field label={wajibMc ? 'MC *' : 'MC (jika ada)'} error={errors[`items.${idx}.mc`]}>
                                    <input
                                        className={input}
                                        required={wajibMc}
                                        value={it.mc}
                                        onChange={(e) => ubahItem(idx, 'mc', e.target.value)}
                                    />
                                </Field>
                                <Field label="Deskripsi" className="sm:col-span-3">
                                    <input
                                        className={input}
                                        value={it.description}
                                        onChange={(e) => ubahItem(idx, 'description', e.target.value)}
                                    />
                                </Field>

                                <Field label="Qty">
                                    <MoneyInput
                                        className={input}
                                        placeholder="0"
                                        value={it.qty}
                                        onChange={(v) => ubahItem(idx, 'qty', v)}
                                    />
                                </Field>
                                <Field label="UoM">
                                    <input
                                        className={input}
                                        placeholder="EA"
                                        value={it.uom}
                                        onChange={(e) => ubahItem(idx, 'uom', e.target.value)}
                                    />
                                </Field>
                                <Field label="Currency">
                                    <select
                                        className={input}
                                        value={it.currency}
                                        onChange={(e) => ubahItem(idx, 'currency', e.target.value)}
                                    >
                                        {CURRENCIES.map((c) => (
                                            <option key={c} value={c}>
                                                {c}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label="Price / item">
                                    <MoneyInput
                                        className={input}
                                        placeholder="0"
                                        value={it.price}
                                        onChange={(v) => ubahItem(idx, 'price', v)}
                                    />
                                </Field>

                                <Field label="Remark item" className="sm:col-span-2">
                                    <input
                                        className={input}
                                        value={it.remark}
                                        onChange={(e) => ubahItem(idx, 'remark', e.target.value)}
                                    />
                                </Field>
                                <Field label="Status item">
                                    <select
                                        className={input}
                                        value={it.status}
                                        onChange={(e) => ubahItem(idx, 'status', e.target.value)}
                                    >
                                        {STATUS_ITEM.map((st) => (
                                            <option key={st} value={st}>
                                                {st}
                                            </option>
                                        ))}
                                        {it.status === 'REJECTED' && (
                                            <option value="REJECTED" disabled>
                                                REJECTED
                                            </option>
                                        )}
                                    </select>
                                </Field>
                                <Field label="Total (qty × price)">
                                    <input
                                        readOnly
                                        tabIndex={-1}
                                        className={`${input} bg-white text-right font-semibold tabular-nums`}
                                        value={fmt(totalItem(it))}
                                    />
                                </Field>
                            </div>

                            {errItem(idx) && <div className="mt-1.5 text-xs text-red-ink">{errItem(idx)}</div>}
                        </div>
                    ))}

                    {errors.items && <div className="text-xs text-red-ink">{errors.items}</div>}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={tambahItem}
                            className="min-h-[34px] rounded-lg border border-dashed border-acc px-3 text-xs font-semibold text-acc hover:bg-blue-soft"
                        >
                            + Tambah item
                        </button>
                        <div className="text-[13px] text-mut">
                            Total PR: <b className="text-ink">{totalPr()}</b>
                        </div>
                    </div>
                </div>
            </Section>

            <Field label="Remark PR" error={errors.remark} className="sm:col-span-2">
                <input className={input} value={data.remark} onChange={set('remark')} />
            </Field>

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
                        onTambah={sub ? onTambahAnggaran : undefined}
                        onAmbil={sub && onSwapBudget ? (k) => onSwapBudget(k) : undefined}
                        ambilAktif={adaSumberBudget}
                    />
                }
            />
        </form>
    );
}

export default function PrFormModal({ open, onClose, subProjectId, sub, pr, konteks, onTambahAnggaran, onSwapBudget, adaSumberBudget }) {
    return (
        <Modal open={open} onClose={onClose} title={pr ? 'Edit PR' : 'PR baru'}>
            {konteks && <div className="mb-4 rounded-lg bg-surface px-3 py-2 text-xs text-mut">{konteks}</div>}
            <Form subProjectId={subProjectId} sub={sub} pr={pr} onClose={onClose} onTambahAnggaran={onTambahAnggaran} onSwapBudget={onSwapBudget} adaSumberBudget={adaSumberBudget} />
        </Modal>
    );
}