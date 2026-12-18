export const PR_TYPES = [
    'Material (1170)',
    'Direct (1171)',
    'Service (1174)',
    'Asset (1172)',
];

export const CURRENCIES = [
    'IDR', 'MYR', 'SGD', 'USD', 'EUR', 'JPY', 'CNY', 'AUD', 'GBP', 'THB', 'HKD',
    'KRW', 'INR', 'PHP', 'VND', 'CHF', 'CAD', 'NZD', 'TWD', 'SAR', 'AED',
];

// Harus sama dengan PurchaseRequest::docRules() di backend.
export function docRules(type = '') {
    if (/1170|1171/.test(type)) return { rfc: false, ctr: false, gr: true, inv: false, ses: false };
    if (/1172/.test(type)) return { rfc: false, ctr: false, gr: true, inv: true, ses: false };
    if (/1174/.test(type)) return { rfc: true, ctr: true, gr: true, inv: true, ses: true };
    return { rfc: false, ctr: false, gr: true, inv: true, ses: true };
}

export function daftarDokumen(type) {
    const r = docRules(type);
    return [r.rfc && 'RFC', r.ctr && 'Kontrak', r.gr && 'GR', r.inv && 'Invoice', r.ses && 'SES']
        .filter(Boolean)
        .join(', ');
}

export const STATUS_ITEM = ['PR RAISED', 'WAITING APPROVAL', 'APPROVED'];