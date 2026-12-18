import Modal from '@/Components/Modal';
import { Field, FormActions, input } from '@/Components/FormParts';
import { useForm } from '@inertiajs/react';

function Form({ project, onClose }) {
    const edit = !!project;
    const { data, setData, post, patch, processing, errors } = useForm({
        name: project?.name ?? '',
        type: 'CAPEX',
    });

    const submit = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: onClose };
        if (edit) patch(route('project.update', project.id), opts);
        else post(route('project.store'), opts);
    };

    return (
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama project *" error={errors.name} className="sm:col-span-2">
                <input
                    className={input}
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    placeholder="Contoh: Pengadaan Server 2026"
                    autoFocus
                />
            </Field>

            {!edit && (
                <Field
                    label="Tipe anggaran awal *"
                    hint="Tipe lain bisa ditambahkan nanti lewat tombol + Budget type."
                    error={errors.type}
                    className="sm:col-span-2"
                >
                    <select className={input} value={data.type} onChange={(e) => setData('type', e.target.value)}>
                        <option value="CAPEX">CAPEX</option>
                        <option value="OPEX">OPEX</option>
                    </select>
                </Field>
            )}

            <FormActions onClose={onClose} processing={processing} />
        </form>
    );
}

export default function ProjectFormModal({ open, onClose, project }) {
    return (
        <Modal open={open} onClose={onClose} title={project ? 'Edit Project' : 'Project baru'}>
            <Form project={project} onClose={onClose} />
        </Modal>
    );
}