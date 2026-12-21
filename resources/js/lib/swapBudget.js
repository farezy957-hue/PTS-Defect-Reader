// Posisi tiap item (non-REJECTED) sebuah source of fund dalam IDR: estimasi, actual PO, hemat, boros.
// Item yang sudah ber-PO: actual PO dibagi ke item-itemnya sebanding estimasi.
// Harus sama dengan App\Support\BudgetSwap::posisi di server.
export function posisiItem(sub) {
    const rate = Number(sub.usd_rate || 15500);
    const idr = (n, cur) => Number(n || 0) * (cur === 'USD' ? rate : 1);
    const est = (i) => idr(Number(i.qty || 0) * Number(i.price || 0), i.currency);
    const baris = [];

    for (const pr of sub.purchase_requests ?? []) {
        const actualItem = new Map();

        for (const po of pr.purchase_orders ?? []) {
            const items = po.items ?? [];
            if (!items.length) continue;
            const jumlah = items.reduce((a, i) => a + est(i), 0);
            const actual = idr(po.actual_amount, po.currency);
            for (const i of items) {
                const bagian = jumlah > 0 ? (actual * est(i)) / jumlah : actual / items.length;
                actualItem.set(i.id, (actualItem.get(i.id) ?? 0) + bagian);
            }
        }

        for (const item of pr.items ?? []) {
            if (item.status === 'REJECTED') continue;
            const estimasi = est(item);
            const adaPo = actualItem.has(item.id);
            const actual = adaPo ? actualItem.get(item.id) : 0;
            const hemat = adaPo ? Math.max(estimasi - actual, 0) : 0;
            const boros = adaPo ? Math.max(actual - estimasi, 0) : 0;
            baris.push({
                id: item.id,
                item,
                pr,
                estimasi,
                adaPo,
                actual,
                hemat: hemat < 1 ? 0 : hemat,
                boros: boros < 1 ? 0 : boros,
            });
        }
    }

    return baris.filter((b) => b.estimasi > 0 || b.adaPo);
}

// Sisa budget sebuah source of fund = budget - budget terikat (actual PO + estimasi item belum ber-PO).
export const sisaSof = (s) => Math.floor(Number(s.budget || 0) - Number(s.komit || 0));