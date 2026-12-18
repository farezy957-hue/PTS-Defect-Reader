import Badge from '@/Components/Badge';
import Modal from '@/Components/Modal';
import { prosesFile } from '@/lib/bacaXlsx';
import { kunciDariProject } from '@/lib/importCsv';
import { unduhTemplateXlsx } from '@/lib/templateXlsx';
import { router, usePage } from '@inertiajs/react';
import { useState } from 'react';

function Isi({ projects, onClose }) {
    const [hasil, setHasil] = useState(null);
    const [kirim, setKirim] = useState(false);
    const [selesai, setSelesai] = useState(false);
    const { flash, errors } = usePage().props;

    const pilih = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        setSelesai(false);
        setHasil({ nama: f.name, ...(await prosesFile(f, kunciDariProject(projects))) });
    };

    const impor = () => {
        setKirim(true);
        router.post(
            route('import.store'),
            { rows: hasil.ok },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelesai(true);
                    setHasil(null);
                },
                onFinish: () => setKirim(false),
            },
        );
    };

    const pesanServer = Object.values(errors || {})[0];

    return (
        <div className="text-[13px] text-mut">
            <ol className="my-2 list-decimal space-y-1 pl-5">
                <li>Unduh template di bawah.</li>
                <li>
                    Isi satu baris per PO. Untuk PR yang punya beberapa PO, ulangi Nomor PR di tiap baris.
                </li>
                <li>
                    Simpan file Excel-nya, lalu pilih langsung di bawah (boleh <b className="text-ink">.xlsx</b> atau <b className="text-ink">CSV</b>).
                </li>
            </ol>

            <button
                onClick={unduhTemplateXlsx}
                className="mb-3 min-h-[40px] rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink"
            >
                Unduh template Excel (.xlsx)
            </button>

            <details className="mb-3">
                <summary className="cursor-pointer">Aturan pengisian kolom</summary>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                    <li>Wajib: Nama Project, Tipe, Jenis dan Kode Sub Project, Nomor PR, Nama Pembelian.</li>
                    <li>Jenis Sub Project hanya IO atau Aset.</li>
                    <li>
                        Nomor PR harus diawali 1170, 1171, 1172, atau 1174, karena tipe PR dibaca dari awalan itu.
                    </li>
                    <li>Nominal Budget wajib di baris pertama sub project baru.</li>
                    <li>Nominal angka saja, tanpa Rp, titik, atau koma. Contoh: 65811900.</li>
                    <li>GR dan Invoice diisi Ya atau Belum. SES diisi tanggal (YYYY-MM-DD) atau status, kosongkan jika belum.</li>
                    <li>Masa berlaku boleh di sub project, di PO, atau keduanya. Tanggal format YYYY-MM-DD.</li>
                    <li>PO dengan Nomor PO dan Nama Pembelian yang sudah ada di PR yang sama dilewati.</li>
                </ul>
            </details>

            <label className="block">
                Pilih file Excel (.xlsx) atau CSV yang sudah diisi
                <input
                    type="file"
                    accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    onChange={pilih}
                    className="mb-3.5 mt-1.5 block text-ink"
                />
            </label>

            {selesai && flash?.import && (
                <div className="mb-3 rounded-lg bg-green-soft p-3 text-green-ink">
                    Import selesai: <b>{flash.import.ditambah}</b> PO ditambahkan,{' '}
                    <b>{flash.import.dilewati}</b> dilewati karena sudah ada.
                </div>
            )}

            {pesanServer && (
                <div className="mb-3 rounded-lg bg-red-soft p-3 text-red-ink">{pesanServer}</div>
            )}

            {hasil && (
                <div className="border-t border-line pt-3">
                    <b className="text-ink">{hasil.nama}</b>
                    <div className="my-2 flex gap-2">
                        <Badge warna="green">{hasil.ok.length} baris valid</Badge>
                        <Badge warna={hasil.er.length ? 'red' : 'blue'}>{hasil.er.length} error</Badge>
                    </div>
                    {hasil.er.length > 0 && (
                        <ul className="list-disc space-y-1 pl-5">
                            {hasil.er.slice(0, 8).map((x, i) => (
                                <li key={i}>{x}</li>
                            ))}
                            {hasil.er.length > 8 && <li>dan {hasil.er.length - 8} error lain</li>}
                        </ul>
                    )}
                </div>
            )}

            <div className="mt-4 flex justify-end gap-2">
                <button
                    onClick={onClose}
                    className="min-h-[44px] rounded-lg border border-line px-[18px] font-semibold text-ink"
                >
                    Tutup
                </button>
                {hasil && hasil.ok.length > 0 && (
                    <button
                        onClick={impor}
                        disabled={kirim}
                        className="min-h-[44px] rounded-lg bg-acc px-[18px] font-semibold text-white disabled:opacity-60"
                    >
                        Impor {hasil.ok.length} baris valid
                    </button>
                )}
            </div>
        </div>
    );
}

export default function ImportCsvModal({ open, onClose, projects }) {
    return (
        <Modal open={open} onClose={onClose} title="Import data massal (Excel / CSV)">
            <Isi projects={projects} onClose={onClose} />
        </Modal>
    );
}