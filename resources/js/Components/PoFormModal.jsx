import Modal from '@/Components/Modal';
import { Cek, Field, FormActions, Section, input } from '@/Components/FormParts';
import MoneyInput from '@/Components/MoneyInput';
import { daftarDokumen, docRules } from '@/lib/docs';
import { angka, fmt, tglInput } from '@/lib/format';
import { useForm } from '@inertiajs/react';

function Form({ pr, po, onClose }) {
    const edit = !!po;
    const r = docRules(pr.type);

    // Item yang sudah dipakai PO LAIN pada PR ini tidak ditampilkan lagi,
    // supaya satu item tidak masuk ke dua PO.
    const dipakaiLain = new Set(
        (pr.purchase_orders ?? [])
            .filter((p) => p.id !== po?.id)
            .flatMap((p) => p.items.map((i) => i.id)),
    );
    const tersedia = pr.items.filter((i) => i.status === 'APPROVED' && !dipakaiLain.has(i.id));
    const tersembunyi = pr.items.length - tersedia.length;

    const { data, setData, post, patch, processing, errors } = useForm({
        po_no: po?.po_no ?? '',
        buyer: po?.buyer ?? '',
        currency: po?.currency ?? 'IDR',
        actual_amount: angka(po?.actual_amount),
        item_ids: po ? po.items.map((i) => i.id) : tersedia.map((i) => i.id),
        validity_kind: po?.validity_kind ?? '',
        validity_start: tglInput(po?.validity_start),
        validity_end: tglInput(po?.validity_end),
        rfc: po?.rfc ?? false,
        rfc_no: po?.rfc_no ?? '',
        contract_no: po?.contract_no ?? '',
        contract_start: tglInput(po?.contract_start),
        contract_end: tglInput(po?.contract_end),
        gr: po?.gr ?? false,
        invoice: po?.invoice ?? false,
        ses: po?.ses ?? false,
        ses_date: tglInput(po?.ses_date),
        remark: po?.remark ?? '',
    });

    const set = (k) => (e) => setData(k, e.target.value);

    const toggleItem = (id) =>
        setData(
            'item_ids',
            data.item_ids.includes(id) ? data.item_ids.filter((x) => x !== id) : [...data.item_ids, id],
        );

    const submit = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: onClose };
        if (edit) patch(route('po.update', po.id), opts);
        else post(route('po.store', pr.id), opts);
    };

    const adaDokumen = r.rfc || r.ctr || r.gr || r.inv || r.ses;

    return (
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <Section title="Data PO">
                <Field label="Nomor PO *" error={errors.po_no}>
                    <input className={input} value={data.po_no} onChange={set('po_no')} autoFocus />
                </Field>
                <Field label="Nama Buyer" error={errors.buyer}>
                    <input className={input} value={data.buyer} onChange={set('buyer')} />
                </Field>
                <Field label="Currency PO" error={errors.currency}>
                    <select className={input} value={data.currency} onChange={set('currency')}>
                        <option value="IDR">IDR</option>
                        <option value="USD">USD</option>
                    </select>
                </Field>
                <Field
                    label={`Actual PO amount (${data.currency})`}
                    hint={data.currency === 'USD' ? 'Dikonversi ke IDR memakai rate Sub Project.' : undefined}
                    error={errors.actual_amount}
                >
                    <MoneyInput
                        className={input}
                        placeholder="0"
                        value={data.actual_amount}
                        onChange={(v) => setData('actual_amount', v)}
                    />
                </Field>
            </Section>

            <Section title="Item PR yang tercakup PO ini">
                <div className="sm:col-span-2">
                    {tersedia.length === 0 ? (
                        <div className="rounded-lg bg-amber-soft px-3 py-2.5 text-[13px] text-amber-ink">
                            Belum ada item PR yang APPROVED dan belum dipakai PO lain.
                        </div>
                    ) : (
                        <div className="divide-y divide-line rounded-lg border border-line">
                            {tersedia.map((it) => (
                                <label
                                    key={it.id}
                                    className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-surface"
                                >
                                    <input
                                        type="checkbox"
                                        className="mt-0.5 h-4 w-4 rounded border-line text-acc focus:ring-acc/30"
                                        checked={data.item_ids.includes(it.id)}
                                        onChange={() => toggleItem(it.id)}
                                    />
                                    <span className="min-w-0 flex-1">
                                        <span className="block font-medium text-ink">{it.description || 'Item'}</span>
                                        <span className="block text-xs text-mut">
                                            {fmt(it.qty)} {it.uom || ''} × {fmt(it.price)} {it.currency}
                                        </span>
                                    </span>
                                    <span className="whitespace-nowrap text-[13px] font-semibold tabular-nums text-ink">
                                        {fmt(Number(it.qty) * Number(it.price))} {it.currency}
                                    </span>
                                </label>
                            ))}
                        </div>
                    )}
                    {tersembunyi > 0 && (
                        <div className="mt-1.5 text-xs text-mut">
                            {tersembunyi} item lain disembunyikan karena belum APPROVED atau sudah dipakai PO lain.
                        </div>
                    )}
                    {errors.item_ids && <div className="mt-1 text-xs text-red-ink">{errors.item_ids}</div>}
                </div>
            </Section>

            <Section title="Masa berlaku PO (opsional)">
                <Field label="Jenis" error={errors.validity_kind} className="sm:col-span-2">
                    <select className={input} value={data.validity_kind} onChange={set('validity_kind')}>
                        <option value="">Tidak ada</option>
                        <option value="Lisensi">Lisensi</option>
                        <option value="Garansi">Garansi</option>
                    </select>
                </Field>
                <Field label="Tanggal mulai" error={errors.validity_start}>
                    <input type="date" className={input} value={data.validity_start} onChange={set('validity_start')} />
                </Field>
                <Field label="Tanggal berakhir" error={errors.validity_end}>
                    <input type="date" className={input} value={data.validity_end} onChange={set('validity_end')} />
                </Field>
            </Section>

            {adaDokumen && (
                <Section title="Dokumen">
                    <div className="rounded-lg bg-surface px-3 py-2 text-xs text-mut sm:col-span-2">
                        PR type <b className="text-ink">{pr.type || '-'}</b> · dokumen yang berlaku:{' '}
                        {daftarDokumen(pr.type)}.
                    </div>

                    {r.rfc && (
                        <KartuDok judul="RFC">
                            <Cek label="RFC sudah ada" checked={data.rfc} onChange={(v) => setData('rfc', v)} />
                            <Field label="Nomor RFC" error={errors.rfc_no} className="sm:col-span-2">
                                <input className={input} value={data.rfc_no} onChange={set('rfc_no')} />
                            </Field>
                        </KartuDok>
                    )}

                    {r.ctr && (
                        <KartuDok judul="Kontrak">
                            <Field label="Nomor kontrak" error={errors.contract_no} className="sm:col-span-2">
                                <input className={input} value={data.contract_no} onChange={set('contract_no')} />
                            </Field>
                            <Field label="Kontrak mulai" error={errors.contract_start}>
                                <input type="date" className={input} value={data.contract_start} onChange={set('contract_start')} />
                            </Field>
                            <Field label="Kontrak berakhir" error={errors.contract_end}>
                                <input type="date" className={input} value={data.contract_end} onChange={set('contract_end')} />
                            </Field>
                        </KartuDok>
                    )}

                    {(r.gr || r.inv) && (
                        <KartuDok judul="Penerimaan">
                            <div className="flex flex-wrap gap-x-6 gap-y-2 sm:col-span-2">
                                {r.gr && <Cek label="GR sudah diterima" checked={data.gr} onChange={(v) => setData('gr', v)} />}
                                {r.inv && (
                                    <Cek label="Invoice sudah masuk" checked={data.invoice} onChange={(v) => setData('invoice', v)} />
                                )}
                            </div>
                        </KartuDok>
                    )}

                    {r.ses && (
                        <KartuDok judul="SES">
                            <Cek label="SES sudah dibuat" checked={data.ses} onChange={(v) => setData('ses', v)} />
                            <Field label="Tanggal SES" error={errors.ses_date}>
                                <input type="date" className={input} value={data.ses_date} onChange={set('ses_date')} />
                            </Field>
                        </KartuDok>
                    )}
                </Section>
            )}

            <Field label="Remark PO" error={errors.remark} className="sm:col-span-2">
                <input className={input} value={data.remark} onChange={set('remark')} />
            </Field>

            <FormActions onClose={onClose} processing={processing} />
        </form>
    );
}

// Satu dokumen = satu kotak kecil: judul, lalu isiannya rapi dua kolom.
function KartuDok({ judul, children }) {
    return (
        <div className="rounded-lg border border-line p-3 sm:col-span-2">
            <div className="mb-2.5 text-xs font-semibold text-ink">{judul}</div>
            <div className="grid gap-3 sm:grid-cols-2">{children}</div>
        </div>
    );
}

export default function PoFormModal({ open, onClose, pr, po, konteks }) {
    return (
        <Modal open={open} onClose={onClose} title={po ? 'Edit PO' : 'PO NEW'}>
            {konteks && <div className="mb-4 rounded-lg bg-surface px-3 py-2 text-xs text-mut">{konteks}</div>}
            {pr && <Form pr={pr} po={po} onClose={onClose} />}
        </Modal>
    );
}