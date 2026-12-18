import Modal from '@/Components/Modal';
import { Field, FormActions, input } from '@/Components/FormParts';
import { useForm } from '@inertiajs/react';

function Form({ project, tersedia, onClose }) {
    const { data, setData, post, processing, errors } = useForm({ type: tersedia[0] ?? '' });

    const submit = (e) => {
        e.preventDefault();
        post(route('budgettype.store', project.id), { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <div className="text-[13px] text-mut sm:col-span-2">
                Project <b className="text-ink">{project.name}</b> saat ini memakai anggaran{' '}
                <b className="text-ink">{project.types.join(' + ')}</b>. Tambahkan tipe anggaran lain tanpa
                membuat project baru. Setelah itu, sub project baru bisa diberi tipe ini.
            </div>

            <Field label="Budget type *" error={errors.type} className="sm:col-span-2">
                <select className={input} value={data.type} onChange={(e) => setData('type', e.target.value)}>
                    {tersedia.map((t) => (
                        <option key={t} value={t}>
                            {t}
                        </option>
                    ))}
                </select>
            </Field>

            <FormActions onClose={onClose} processing={processing} label="Add budget type" />
        </form>
    );
}

export default function BudgetTypeModal({ open, onClose, project }) {
    const tersedia = project ? ['CAPEX', 'OPEX'].filter((t) => !project.types.includes(t)) : [];

    return (
        <Modal open={open} onClose={onClose} title="Add Budget Type">
            {project && <Form project={project} tersedia={tersedia} onClose={onClose} />}
        </Modal>
    );
}