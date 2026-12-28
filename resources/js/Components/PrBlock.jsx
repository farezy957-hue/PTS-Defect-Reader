import Badge from '@/Components/Badge';
import DetailModal from '@/Components/DetailModal';
import { tbl } from '@/Components/Table';
import { detailPo } from '@/lib/detail';
import { docRules } from '@/lib/docs';
import { fmt, hariKe, rupiah, tanggal, warnaSisa } from '@/lib/format';
import { useIzin } from '@/lib/izin';
import { useState } from 'react';

const dasar = 'min-h-[32px] rounded-md border border-line bg-white px-2.5 text-xs font-medium hover:bg-surface';
const tombol = `${dasar} text-ink`;
const tombolBahaya = `${dasar} text-red-ink`;
const TAHAP = ['PR RAISED', 'WAITING APPROVAL', 'APPROVED'];
const HAPUS = '__HAPUS__';
const WARNA_SELECT = {
    'PR RAISED': 'border-blue-ink/30 bg-blue-soft text-blue-ink',
    'WAITING APPROVAL': 'border-amber-ink/30 bg-amber-soft text-amber-ink',
    APPROVED: 'border-green-ink/30 bg-green-soft text-green-ink',
    REJECTED: 'border-red-ink/30 bg-red-soft text-red-ink',
};

// Status per item: dropdown kecil berwarna. Item yang sudah dipakai PO tidak bisa diturunkan.
function StatusItem({ status, terkunci, onUbah, bisaUbah = true }) {
    const ditolak = status === 'REJECTED';
    const idx = ditolak ? 0 : Math.max(0, TAHAP.indexOf(status));
    const nilai = ditolak ? 'REJECTED' : TAHAP[idx];

    return (
        <select
            value={nilai}
            onChange={(e) => onUbah(e.target.value)}
            disabled={!bisaUbah}
            title="Ubah status item"
            aria-label="Status item"
            className={`h-7 w-40 cursor-pointer rounded-full border py-0 pl-2.5 pr-7 text-[11px] font-bold focus:ring-2 focus:ring-acc/20 ${WARNA_SELECT[nilai]}`}
        >
            {TAHAP.map((t, i) => (
                <option key={t} value={t} disabled={terkunci && i < idx}>
                    {t}
                    {terkunci && i < idx ? ' (sudah ada PO)' : ''}
                </option>
            ))}
            <option value="REJECTED" disabled={terkunci}>
                REJECTED{terkunci ? ' (sudah ada PO)' : ''}
            </option>
            <option value={HAPUS} disabled={terkunci}>
                🗑 Hapus item{terkunci ? ' (sudah ada PO)' : ''}
            </option>
        </select>
    );
}

const totalPr = (items) => {
    const m = {};
    items.forEach((i) => {
        m[i.currency] = (m[i.currency] || 0) + Number(i.qty) * Number(i.price);
    });
    const k = Object.keys(m);
    return k.length ? k.map((c) => `${c} ${fmt(m[c])}`).join(' + ') : '-';
};

function Dokumen({ po, rules }) {
    const daftar = [
        { label: 'RFC', on: rules.rfc, ada: po.rfc, ok: 'RFC ok', belum: 'RFC belum' },
        { label: 'Kontrak', on: rules.ctr, ada: !!po.contract_no, ok: 'Kontrak ok', belum: 'Kontrak belum' },
        { label: 'GR', on: rules.gr, ada: po.gr, ok: 'GR ok', belum: 'GR belum' },
        { label: 'Invoice', on: rules.inv, ada: po.invoice, ok: 'Invoice ok', belum: 'Invoice belum' },
        {
            label: 'SES',
            on: rules.ses,
            ada: po.ses,
            ok: po.ses_date ? `SES ${tanggal(po.ses_date)}` : 'SES ok',
            belum: 'SES belum',
        },
    ];
    const berlaku = daftar.filter((d) => d.on);
    const lengkap = berlaku.filter((d) => d.ada).length;

    return (
        <div>
            <div className="flex flex-wrap gap-1">
                {daftar.map((d) =>
                    d.on ? (
                        <Badge key={d.label} warna={d.ada ? 'green' : 'amber'}>
                            {d.ada ? d.ok : d.belum}
                        </Badge>
                    ) : (
                        <Badge key={d.label} warna="na">
                            {d.label} N/A
                        </Badge>
                    ),
                )}
            </div>
            <div className="mt-1 text-xs text-mut">
                Dokumen lengkap {lengkap}/{berlaku.length}
            </div>
        </div>
    );
}

function MasaBerlaku({ po }) {
    if (!po.validity_end) return '-';

    const hari = hariKe(po.validity_end);
    const warna = warnaSisa(hari);
    const label =
        hari < 0
            ? `Lewat ${-hari} hari`
            : hari >= 365
              ? `± ${Math.round(hari / 30)} bulan lagi`
              : `${hari} hari lagi`;

    return (
        <div>
            {po.validity_kind || 'Lisensi'}:{' '}
            {po.validity_start ? `${tanggal(po.validity_start)} – ` : 's.d. '}
            {tanggal(po.validity_end)}
            <div className="mt-1">
                <Badge warna={warna}>{label}</Badge>
            </div>
        </div>
    );
}

export default function PrBlock({ pr, sub, onAddPo, onEditPr, onDeletePr, onEditPo, onDeletePo, onStatus }) {
    const [detail, setDetail] = useState(null);
    const { kelola } = useIzin();
    const rules = docRules(pr.type);
    const rate = Number(sub.usd_rate || 15500);
    const idr = (po) =>
        po.currency === 'USD' ? Number(po.actual_amount) * rate : Number(po.actual_amount);
    const actual = pr.purchase_orders.reduce((a, po) => a + idr(po), 0);

    const aktif = pr.items.filter((i) => i.status !== 'REJECTED');
    const ditolak = pr.items.length - aktif.length;
    const dipakaiPo = new Set(pr.purchase_orders.flatMap((po) => po.items.map((i) => i.id)));
    const jmlApproved = aktif.filter((i) => i.status === 'APPROVED').length;
    const approvedSemua = aktif.length > 0 && jmlApproved === aktif.length;
    const draft = !pr.no;
    const siapPo = !draft && pr.items.some((i) => i.status === 'APPROVED' && !dipakaiPo.has(i.id));

    // Bentuk baris sama dengan halaman PR & PO, supaya popup detailnya seragam.
    const barisPo = (po) => {
        const docs = {
            rfc: { on: rules.rfc, ada: !!po.rfc },
            ctr: { on: rules.ctr, ada: !!po.contract_no },
            gr: { on: rules.gr, ada: !!po.gr },
            inv: { on: rules.inv, ada: !!po.invoice },
            ses: { on: rules.ses, ada: !!po.ses },
        };
        const LABEL = { rfc: 'RFC', ctr: 'kontrak', gr: 'GR', inv: 'invoice', ses: 'SES' };
        const kurang = Object.keys(docs).find((k) => docs[k].on && !docs[k].ada);
        const totals = {};
        aktif.forEach((i) => {
            totals[i.currency] = (totals[i.currency] || 0) + Number(i.qty) * Number(i.price);
        });

        return {
            ...po,
            pr_no: pr.no,
            name: namaPo(po),
            sub: `${sub.kind} ${sub.code}`,
            capex_no: sub.capex_no,
            sow: pr.sow,
            pr_totals: Object.keys(totals).map((c) => ({ currency: c, total: totals[c] })),
            actual: idr(po),
            pr_status: pr.status,
            docs,
            status: kurang ? `Menunggu ${LABEL[kurang]}` : 'Selesai',
            done: !kurang,
        };
    };

    const namaPo = (po) =>
        po.items.map((i) => i.description).filter(Boolean).join(' / ') ||
        pr.items.at(-1)?.description ||
        pr.description ||
        `PO ${po.po_no}`;

    return (
        <div id={`pr-${pr.id}`} className="scroll-mt-24 overflow-hidden rounded-lg border border-line bg-white transition-shadow">
            <div className="flex flex-wrap items-start justify-between gap-3 bg-surface p-3">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        {draft ? <b className="text-mut">PR belum diajukan</b> : <b>PR {pr.no}</b>}
                        {draft && <Badge warna="amber">DRAFT</Badge>}
                        {pr.type && <Badge>{pr.type}</Badge>}
                        {draft ? null : approvedSemua ? (
                            <Badge warna="green">✓ APPROVED</Badge>
                        ) : (
                            <Badge warna="amber">
                                {jmlApproved}/{aktif.length} item approved
                            </Badge>
                        )}
                        {ditolak > 0 && <Badge warna="red">{ditolak} item rejected</Badge>}
                        <span className="text-ink">
                            {pr.description || pr.items.at(-1)?.description || 'Tanpa deskripsi'}
                        </span>
                    </div>
                    <div className="mt-1 text-xs text-mut">
                        {pr.sow ? `SOW/Quotation ${pr.sow} · ` : ''}
                        Total PR {totalPr(aktif)} · {pr.purchase_orders.length} PO · Actual{' '}
                        {rupiah(actual)}
                    </div>
                      
                    {pr.remark && (
                        <div className="mt-0.5 text-xs italic text-mut">{pr.remark}</div>
                    )}

                </div>

                {kelola && <div className="flex flex-wrap gap-1.5">
                                        <button
                        className={`${tombol} disabled:cursor-not-allowed disabled:opacity-50`}
                        onClick={onAddPo}
                        disabled={!siapPo}
                        title={
                            draft
                                ? 'PR masih DRAFT. Isi PR type dan Nomor PR lewat Edit PR dulu.'
                                : !siapPo
                                ? 'PO hanya bisa ditambahkan untuk item yang sudah APPROVED dan belum dipakai PO lain'
                                : undefined
                        }
                    >
                        + PO
                    </button>
                    <button className={tombol} onClick={onEditPr}>
                        Edit PR
                    </button>
                    <button className={tombolBahaya} onClick={onDeletePr}>
                        Hapus
                    </button>
                </div>}
            </div>

            {pr.items.length > 0 && (
                <div className="border-t border-line p-3">
                <details>
                    <summary className="cursor-pointer text-[13px] font-semibold text-lnk">
                        Rincian item ({pr.items.length})
                    </summary>
                    <div className={`${tbl.wrap} mt-2`}>
                        <table className={`${tbl.table} min-w-[820px]`}>
                            <thead className={tbl.thead}>
                                <tr>
                                    <th className={tbl.th}>Item</th>
                                    <th className={tbl.thR}>Qty</th>
                                    <th className={tbl.th}>UoM</th>
                                    <th className={tbl.thR}>Price/item</th>
                                    <th className={tbl.th}>Currency</th>
                                    <th className={tbl.thR}>Total</th>
                                    <th className={tbl.th}>Status</th>
                                    <th className={tbl.th}>Remark</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pr.items.map((i) => (
                                    <tr key={i.id} className={tbl.tr}>
                                        <td className={tbl.td}>
                                            {i.description ? <b>{i.description}</b> : '-'}
                                            {i.mc && <div className={tbl.sub}>MC {i.mc}</div>}
                                        </td>
                                        <td className={tbl.tdR}>{fmt(i.qty)}</td>
                                        <td className={tbl.td}>{i.uom || '-'}</td>
                                        <td className={tbl.tdR}>{fmt(i.price)}</td>
                                        <td className={tbl.td}>{i.currency}</td>
                                        <td className={tbl.tdR}>
                                            <b>{fmt(Number(i.qty) * Number(i.price))}</b>
                                        </td>
                                        <td className={tbl.td}>
                                            <StatusItem
                                                status={i.status}
                                                terkunci={dipakaiPo.has(i.id)}
                                                onUbah={(st) => onStatus(i, st)}
                                                bisaUbah={kelola}
                                            />
                                        </td>
                                        <td className={tbl.td}>{i.remark ? <i>{i.remark}</i> : '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </details>
                </div>
            )}

            {pr.purchase_orders.length === 0 ? (
                <div className="p-3 text-[13px] text-mut">
                    {draft ? (
                        <>
                            PR belum diajukan. Klik <b>Edit PR</b> untuk mengisi PR type dan Nomor PR.
                        </>
                    ) : siapPo ? (
                        <>
                            Belum ada PO pada PR ini. Gunakan <b>+ PO</b> untuk menambahkan.
                        </>
                    ) : (
                        <>
                            PO belum bisa ditambahkan. Ubah status item menjadi <b>APPROVED</b> dulu.
                        </>
                    )}
                    
                </div>
            ) : (
                <div className="overflow-x-auto border-t border-line">
                    <table className={`${tbl.table} min-w-[820px]`}>
                        <thead className={tbl.thead}>
                            <tr>
                                <th className={tbl.th}>PO / Buyer</th>
                                <th className={tbl.thR}>Actual PO</th>
                                <th className={tbl.th}>Dokumen</th>
                                <th className={tbl.th}>Masa berlaku PO</th>
                                <th className={tbl.th}>Kontrak</th>
                                <th className={tbl.th}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pr.purchase_orders.map((po) => (
                                <tr
                                    key={po.id}
                                    className={`${tbl.tr} cursor-pointer first:border-t-0`}
                                    onClick={() => setDetail(detailPo(barisPo(po)))}
                                    title="Klik untuk lihat detail"
                                >
                                    <td className={tbl.td}>
                                        <b>{namaPo(po)}</b>
                                        <div className={tbl.sub}>
                                            PO {po.po_no}
                                            {po.buyer ? ` · Buyer ${po.buyer}` : ''}
                                            {po.rfc_no ? ` · RFC ${po.rfc_no}` : ''}
                                        </div>
                                        {po.remark && <div className={`${tbl.sub} italic`}>{po.remark}</div>}
                                    </td>
                                    <td className={tbl.tdR}>
                                        <b>{rupiah(idr(po))}</b>
                                        {po.currency === 'USD' && (
                                            <div className={tbl.sub}>
                                                {fmt(po.actual_amount)} USD × {fmt(rate)}
                                            </div>
                                        )}
                                    </td>
                                    <td className={tbl.td}>
                                        <Dokumen po={po} rules={rules} />
                                    </td>
                                    <td className={tbl.td}>
                                        <MasaBerlaku po={po} />
                                    </td>
                                    <td className={tbl.td}>
                                        {!rules.ctr ? (
                                            <Badge warna="na">N/A</Badge>
                                        ) : po.contract_no ? (
                                            <div>
                                                {po.contract_no}
                                                {(po.contract_start || po.contract_end) && (
                                                    <div className={tbl.sub}>
                                                        {tanggal(po.contract_start)} – {tanggal(po.contract_end)}
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            '-'
                                        )}
                                    </td>
                                    <td className={`${tbl.td} whitespace-nowrap`} onClick={(e) => e.stopPropagation()}>
                                        {kelola ? (
                                            <>
                                                <button className={`${tombol} mr-1`} onClick={() => onEditPo(po)}>
                                                    Edit
                                                </button>
                                                <button className={tombolBahaya} onClick={() => onDeletePo(po)}>
                                                    Hapus
                                                </button>
                                            </>
                                        ) : (
                                            '-'
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <DetailModal data={detail} onClose={() => setDetail(null)} />
        </div>
    );
}