import Modal from '@/Components/Modal';
import { Field, FormActions, Section, input } from '@/Components/FormParts';
import MoneyInput from '@/Components/MoneyInput';
import { angka, tglInput } from '@/lib/format';
import { useForm } from '@inertiajs/react';

function Form({ projectId, types, sub, onClose }) {
    const edit = !!sub;
    const { data, setData, post, patch, processing, errors } = useForm({
        budget_type: sub?.budget_type ?? types[0] ?? 'CAPEX',
        kind: sub?.kind ?? 'IO',
        code: sub?.code ?? '',
        capex_no: sub?.capex_no ?? '',
        cost_center: sub?.cost_center ?? '',
        budget: angka(sub?.budget),
        usd_rate: angka(sub?.usd_rate),
        warranty_kind: sub?.warranty_kind ?? '',
        warranty_start: tglInput(sub?.warranty_start),
        warranty_end: tglInput(sub?.warranty_end),
    });

    const submit = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: onClose };
        if (edit) patch(route('subproject.update', sub.id), opts);
        else post(route('subproject.store', projectId), opts);
    };

    const set = (k) => (e) => setData(k, e.target.value);
    const opex = data.budget_type === 'OPEX';

    return (
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <Section title="Identitas">
                <Field label="Tipe anggaran *" error={errors.budget_type}>
                    <select className={input} value={data.budget_type} onChange={set('budget_type')}>
                        {types.map((t) => (
                            <option key={t} value={t}>
                                {t}
                            </option>
                        ))}
                    </select>
                </Field>
                {!opex && (
                    <>
                        <Field label="Jenis *" error={errors.kind}>
                            <select className={input} value={data.kind} onChange={set('kind')}>
                                <option value="IO">IO</option>
                                <option value="Aset">Aset</option>
                            </select>
                        </Field>
                        <Field label="Kode (nomor IO/Aset) *" error={errors.code}>
                            <input className={input} value={data.code} onChange={set('code')} autoFocus />
                        </Field>
                        <Field label="Nomor CAPEX *" error={errors.capex_no}>
                            <input className={input} value={data.capex_no} onChange={set('capex_no')} />
                        </Field>
                    </>
                )}
                <Field
                    label="Cost Center *"
                    hint={opex ? 'Dipakai sebagai nama sub project.' : undefined}
                    error={errors.cost_center}
                    className={opex ? 'sm:col-span-1' : undefined}
                >
                    <input className={input} value={data.cost_center} onChange={set('cost_center')} autoFocus={opex} />
                </Field>
            </Section>

            <Section title="Anggaran">
                <Field label="Nominal budget (IDR) *" error={errors.budget}>
                    <MoneyInput
                        decimals={false}
                        className={input}
                        placeholder="0"
                        value={data.budget}
                        onChange={(v) => setData('budget', v)}
                    />
                </Field>
                <Field label="Rate USD" hint="Kosongkan untuk memakai 15,500" error={errors.usd_rate}>
                    <MoneyInput
                        className={input}
                        placeholder="15,500"
                        value={data.usd_rate}
                        onChange={(v) => setData('usd_rate', v)}
                    />
                </Field>
            </Section>

            <Section title="Masa berlaku (opsional)">
                <Field label="Jenis masa berlaku" error={errors.warranty_kind} className="sm:col-span-2">
                    <select className={input} value={data.warranty_kind} onChange={set('warranty_kind')}>
                        <option value="">Tidak ada</option>
                        <option value="Garansi">Garansi</option>
                        <option value="Lisensi">Lisensi</option>
                    </select>
                </Field>
                <Field label="Mulai pada" error={errors.warranty_start}>
                    <input type="date" className={input} value={data.warranty_start} onChange={set('warranty_start')} />
                </Field>
                <Field label="Berakhir pada" error={errors.warranty_end}>
                    <input type="date" className={input} value={data.warranty_end} onChange={set('warranty_end')} />
                </Field>
            </Section>

            <FormActions onClose={onClose} processing={processing} />
        </form>
    );
}

export default function SubProjectFormModal({ open, onClose, projectId, types = ['CAPEX', 'OPEX'], sub }) {
    return (
        <Modal open={open} onClose={onClose} title={sub ? 'Edit Source of Fund' : 'Tambah Source of Fund'}>
            <Form projectId={projectId} types={types} sub={sub} onClose={onClose} />
        </Modal>
    );
}