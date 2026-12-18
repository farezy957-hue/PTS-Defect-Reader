import Modal from '@/Components/Modal';
import { Field, FormActions, input } from '@/Components/FormParts';
import MoneyInput from '@/Components/MoneyInput';
import { fmt, rupiah } from '@/lib/format';
import { useForm } from '@inertiajs/react';

function Form({ sub, onClose }) {
    const { data, setData, post, processing, errors } = useForm({ amount: '', note: '' });
    const baru = Number(sub.budget) + Number(data.amount || 0);

    const submit = (e) => {
        e.preventDefault();
        post(route('subproject.anggaran', sub.id), { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-surface px-3 py-2.5 text-[13px] text-mut sm:col-span-2">
                Budget {sub.kind} <b className="text-ink">{sub.code}</b> saat ini{' '}
                <b className="text-ink">{rupiah(sub.budget)}</b>
            </div>

            <Field label="Tambahan anggaran (IDR) *" error={errors.amount}>
                <MoneyInput
                    decimals={false}
                    className={input}
                    placeholder="0"
                    value={data.amount}
                    onChange={(v) => setData('amount', v)}
                    autoFocus
                />
            </Field>
            <Field label="Catatan" hint="Contoh: tambahan dari revisi scope" error={errors.note}>
                <input className={input} value={data.note} onChange={(e) => setData('note', e.target.value)} />
            </Field>

            <div className="text-[13px] text-mut sm:col-span-2">
                Budget setelah ditambah: <b className="text-ink">Rp {fmt(baru)}</b>
            </div>

            <FormActions onClose={onClose} processing={processing} label="Tambah anggaran" />
        </form>
    );
}

export default function TambahAnggaranModal({ open, onClose, sub }) {
    return (
        <Modal open={open} onClose={onClose} title="Tambah Anggaran">
            {sub && <Form sub={sub} onClose={onClose} />}
        </Modal>
    );
}