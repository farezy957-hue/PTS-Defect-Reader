const kelas = {
    blue: 'bg-blue-soft text-blue-ink',
    amber: 'bg-amber-soft text-amber-ink',
    green: 'bg-green-soft text-green-ink',
    red: 'bg-red-soft text-red-ink',
    na: 'border border-dashed border-line bg-transparent font-medium text-mut',
};

export default function Badge({ warna = 'blue', children }) {
    return (
        <span
            className={`inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-semibold ${kelas[warna]}`}
        >
            {children}
        </span>
    );
}