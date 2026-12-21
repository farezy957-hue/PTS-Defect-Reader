// Bagian-bagian form yang dipakai bersama supaya semua form tampil seragam.

export const input =
    'min-h-[42px] w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-[#9aa5b5] focus:border-acc focus:outline-none focus:ring-[3px] focus:ring-acc/15';

export function Field({ label, hint, error, className = '', children }) {
    return (
        <label className={`flex flex-col gap-1.5 text-[13px] font-medium text-mut ${className}`}>
            <span>{label}</span>
            {children}
            {hint && !error && <span className="text-xs font-normal text-[#8a95a5]">{hint}</span>}
            {error && <span className="text-xs font-normal text-red-ink">{error}</span>}
        </label>
    );
}

export function Section({ title, children, className = '' }) {
    return (
        <fieldset className={`min-w-0 rounded-xl border border-line p-4 sm:col-span-2 ${className}`}>
            <legend className="px-2 text-xs font-semibold uppercase tracking-wide text-mut">{title}</legend>
            <div className="grid gap-3 sm:grid-cols-2">{children}</div>
        </fieldset>
    );
}

export function Cek({ label, checked, onChange }) {
    return (
        <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink">
            <input
                type="checkbox"
                className="h-4 w-4 rounded border-line text-acc focus:ring-acc/30"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
            />
            {label}
        </label>
    );
}

export function FormActions({ onClose, processing, label = 'Simpan', disabled = false, atas = null, menempel = false }) {
    // menempel=false (bawaan, seperti form Edit PR): bar ikut bergerak bersama isi form, di akhir form.
    // menempel=true: bar tetap di bawah layar saat digulir.
    const kelas = menempel
        ? 'sticky bottom-0 z-10 -mx-6 -mb-5 mt-1 flex flex-col gap-2.5 border-t border-line bg-white px-6 py-3.5 sm:col-span-2'
        : 'mt-1 flex flex-col gap-2.5 border-t border-line pt-4 sm:col-span-2';

    return (
        <div className={kelas}>
            {atas}
            <div className="flex justify-end gap-2">
            <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-lg border border-line px-[18px] text-sm font-semibold text-ink hover:bg-surface"
            >
                Batal
            </button>
            <button
                type="submit"
                disabled={processing || disabled}
                className="min-h-[42px] rounded-lg bg-acc px-[22px] text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
            >
                {processing ? 'Menyimpan…' : label}
            </button>
            </div>
        </div>
    );
}