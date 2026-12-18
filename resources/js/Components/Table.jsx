// Gaya tabel seragam untuk semua halaman.
// Pemakaian:
//   <div className={tbl.wrap}><table className={tbl.table}>
//     <thead className={tbl.thead}><tr><th className={tbl.th}>..</th><th className={tbl.thR}>..</th></tr></thead>
//     <tbody><tr className={tbl.tr}><td className={tbl.td}>..</td><td className={tbl.tdR}>..</td></tr></tbody>
//   </table></div>
export const tbl = {
    wrap: 'overflow-x-auto rounded-xl border border-line bg-white',
    table: 'w-full border-collapse text-left text-[13px] [&_tbody_tr:last-child>*]:border-b-0 [&_thead_tr:first-child>*]:border-t-0 [&_tr>*:first-child]:border-l-0 [&_tr>*:last-child]:border-r-0',
    thead: 'bg-surface text-[11.5px] font-semibold uppercase tracking-wide text-mut',
    th: 'whitespace-nowrap border border-line px-3.5 py-3 text-left',
    thR: 'whitespace-nowrap border border-line px-3.5 py-3 text-right',
    tr: 'transition-colors hover:bg-[#f7f9fc]',
    td: 'border border-line px-3.5 py-3 align-middle',
    tdR: 'whitespace-nowrap border border-line px-3.5 py-3 text-right align-middle tabular-nums',
    kosong: 'border border-line px-3.5 py-8 text-center text-mut',
    sub: 'mt-0.5 text-xs text-mut',
};

export function BarisKosong({ span, children }) {
    return (
        <tr>
            <td colSpan={span} className={tbl.kosong}>
                {children}
            </td>
        </tr>
    );
}