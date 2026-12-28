import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Badge from '@/Components/Badge';
import { Field, FormActions, input } from '@/Components/FormParts';
import Modal from '@/Components/Modal';
import { BarisKosong, tbl } from '@/Components/Table';
import { tanggal } from '@/lib/format';
import { LABEL_ROLE } from '@/lib/izin';
import { cocok, useQuery } from '@/lib/search';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useDialog } from '@/Components/Dialog';
import { useState } from 'react';

const WARNA = { super_admin: 'red', admin: 'blue', manager: 'green' };
const KETERANGAN = {
    super_admin: 'Kelola pengguna & password, kelola project/anggaran, lihat semua modul.',
    admin: 'Kelola project/anggaran (tambah, ubah, hapus), lihat semua modul.',
    manager: 'Hanya lihat semua modul dan mencari data.',
};

const tombol = 'min-h-[32px] rounded-lg border border-line bg-white px-3 text-[13px] font-medium hover:bg-surface';
const tombolBahaya = `${tombol} text-red-ink`;

function FormPengguna({ user, onClose }) {
    const edit = !!user;
    const { data, setData, post, patch, processing, errors } = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        role: user?.role ?? 'manager',
        password: '',
    });
    const set = (k) => (e) => setData(k, e.target.value);

    const submit = (e) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: onClose };
        if (edit) patch(route('pengguna.update', user.id), opts);
        else post(route('pengguna.store'), opts);
    };

    return (
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama *" error={errors.name}>
                <input className={input} value={data.name} onChange={set('name')} autoFocus />
            </Field>
            <Field label="Email *" error={errors.email}>
                <input type="email" className={input} value={data.email} onChange={set('email')} />
            </Field>

            <Field label="Role *" error={errors.role} className="sm:col-span-2">
                <select className={input} value={data.role} onChange={set('role')}>
                    {Object.keys(LABEL_ROLE).map((r) => (
                        <option key={r} value={r}>
                            {LABEL_ROLE[r]}
                        </option>
                    ))}
                </select>
                <span className="text-xs font-normal text-[#8a95a5]">{KETERANGAN[data.role]}</span>
            </Field>

            <Field
                label={edit ? 'Password baru (reset)' : 'Password *'}
                hint={edit ? 'Kosongkan jika tidak ingin mengganti password.' : 'Minimal 8 karakter.'}
                error={errors.password}
                className="sm:col-span-2"
            >
                <input
                    type="text"
                    autoComplete="new-password"
                    className={input}
                    value={data.password}
                    onChange={set('password')}
                    placeholder={edit ? 'Isi untuk reset password' : ''}
                />
            </Field>

            <FormActions onClose={onClose} processing={processing} label={edit ? 'Simpan perubahan' : 'Tambah pengguna'} />
        </form>
    );
}

export default function Index({ users }) {
    const q = useQuery();
    const me = usePage().props.auth.user;
    const errors = usePage().props.errors ?? {};
    const [modal, setModal] = useState({ open: false, user: null });

    const tampil = users.filter((u) => cocok(q, u.name, u.email, LABEL_ROLE[u.role]));

    const { konfirmasi } = useDialog();

    const hapus = async (u) => {
        if (await konfirmasi({ judul: 'Hapus akun', pesan: `Hapus akun ${u.name} (${u.email})?`, bahaya: true, ok: 'Hapus' })) {
            router.delete(route('pengguna.destroy', u.id), { preserveScroll: true });
        }
    };

    return (
        <AuthenticatedLayout title="Pengguna">
            <Head title="Pengguna" />

            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3.5">
                <div>
                    <h2 className="mb-1 text-lg font-bold">Pengguna & role</h2>
                    <div className="text-[13px] text-mut">Tambah akun, atur role, dan reset password. Hanya Super Admin.</div>
                </div>
                <button
                    onClick={() => setModal({ open: true, user: null })}
                    className="min-h-[44px] rounded-lg bg-acc px-[18px] text-sm font-semibold text-white"
                >
                    + Pengguna baru
                </button>
            </div>

            {(errors.hapus || errors.role) && (
                <div className="mb-3 rounded-lg bg-red-soft px-4 py-2.5 text-[13px] text-red-ink">{errors.hapus || errors.role}</div>
            )}

            <div className={tbl.wrap}>
                <table className={`${tbl.table} min-w-[760px]`}>
                    <thead className={tbl.thead}>
                        <tr>
                            <th className={tbl.th}>Nama</th>
                            <th className={tbl.th}>Email</th>
                            <th className={tbl.th}>Role</th>
                            <th className={tbl.th}>Dibuat</th>
                            <th className={tbl.th}>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tampil.length === 0 && <BarisKosong span={5}>Tidak ada pengguna yang cocok.</BarisKosong>}
                        {tampil.map((u) => (
                            <tr key={u.id} className={tbl.tr}>
                                <td className={`${tbl.td} font-semibold`}>
                                    {u.name}
                                    {u.id === me.id && <span className="ml-2 text-xs font-normal text-mut">(Anda)</span>}
                                </td>
                                <td className={tbl.td}>{u.email}</td>
                                <td className={tbl.td}>
                                    <Badge warna={WARNA[u.role] ?? 'blue'}>{LABEL_ROLE[u.role] ?? u.role}</Badge>
                                </td>
                                <td className={`${tbl.td} whitespace-nowrap`}>{tanggal(u.created_at)}</td>
                                <td className={`${tbl.td} whitespace-nowrap`}>
                                    <button className={`${tombol} mr-1`} onClick={() => setModal({ open: true, user: u })}>
                                        Edit / Reset password
                                    </button>
                                    {u.id !== me.id && (
                                        <button className={tombolBahaya} onClick={() => hapus(u)}>
                                            Hapus
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal
                open={modal.open}
                onClose={() => setModal({ open: false, user: null })}
                title={modal.user ? 'Edit pengguna' : 'Pengguna baru'}
            >
                <FormPengguna user={modal.user} onClose={() => setModal({ open: false, user: null })} />
            </Modal>
        </AuthenticatedLayout>
    );
}