const OPSI = [
    ['all', 'Semua'],
    ['todo', 'Perlu tindakan'],
    ['done', 'Selesai'],
];

export default function FilterChips({ value, onChange, children, kanan = null }) {
    return (
        <div className="mb-4 flex flex-wrap gap-2">
            {OPSI.map(([k, label]) => (
                <button
                    key={k}
                    onClick={() => onChange(k)}
                    className={
                        'min-h-[40px] rounded-full border px-4 text-sm font-medium ' +
                        (value === k
                            ? 'border-ink bg-ink text-white'
                            : 'border-line bg-white text-ink')
                    }
                >
                    {label}
                </button>
            ))}
            {children}
            {kanan && <div className="ml-auto">{kanan}</div>}
        </div>
    );
}