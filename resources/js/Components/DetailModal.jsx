import Modal from '@/Components/Modal';

// Popup detail: dipakai semua tabel. `data` dibuat oleh fungsi di lib/detail.jsx
// bentuknya { judul, sub, bagian: [{ judul, isi: [[label, nilai], ...] }] }.
export default function DetailModal({ data, onClose }) {
    return (
        <Modal open={!!data} onClose={onClose} title={data?.judul ?? ''}>
            {data && (
                <div className="space-y-4">
                    {data.sub && <div className="text-[13px] text-mut">{data.sub}</div>}

                    {data.bagian.map((b) => (
                        <section key={b.judul} className="rounded-xl border border-line p-4">
                            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-mut">{b.judul}</h3>
                            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                                {b.isi.map(([label, nilai]) => (
                                    <div key={label} className="min-w-0">
                                        <dt className="text-xs text-mut">{label}</dt>
                                        <dd className="mt-0.5 break-words text-[13px] font-medium text-ink">
                                            {nilai === null || nilai === undefined || nilai === '' ? '-' : nilai}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    ))}

                    <div className="flex justify-end border-t border-line pt-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="min-h-[40px] rounded-lg border border-line bg-white px-5 text-sm font-semibold hover:bg-surface"
                        >
                            Tutup
                        </button>
                    </div>
                </div>
            )}
        </Modal>
    );
}