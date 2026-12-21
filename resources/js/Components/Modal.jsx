import { useEffect, useRef } from 'react';

// Struktur: header tetap di atas, isi form bisa di-scroll, tombol Simpan/Batal
// (FormActions) menempel di bawah. Jadi form tidak terpotong di layar pendek.
export default function Modal({ open, onClose, title, children, lebar = 'w-[min(720px,94vw)]' }) {
    const ref = useRef(null);

    useEffect(() => {
        const d = ref.current;
        if (!d) return;
        if (open && !d.open) d.showModal();
        if (!open && d.open) d.close();
    }, [open]);

    return (
        <dialog
            ref={ref}
            onClose={onClose}
            onClick={(e) => e.target === ref.current && onClose()}
            className={`m-auto max-h-[90vh] ${lebar} flex-col overflow-hidden rounded-2xl border border-line bg-white p-0 text-ink shadow-2xl open:flex backdrop:bg-black/45`}
        >
            <div className="flex flex-none items-center justify-between gap-4 border-b border-line px-6 py-4">
                <h2 className="text-lg font-bold text-[#0f2547]">{title}</h2>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup"
                    className="grid h-8 w-8 flex-none place-items-center rounded-lg text-mut hover:bg-surface hover:text-ink"
                >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 pt-5">{open && children}</div>
        </dialog>
    );
}