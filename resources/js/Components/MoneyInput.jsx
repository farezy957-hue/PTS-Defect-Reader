import { useLayoutEffect, useRef } from 'react';

/**
 * Input angka dengan pemisah ribuan otomatis: 1500000 -> 1,500,000
 *
 * - `value` & `onChange` memakai angka MENTAH ("1500000" / "1500000.5"),
 *   jadi data yang dikirim ke backend tetap bersih tanpa koma.
 * - decimals={false} -> hanya bilangan bulat (cocok untuk Rupiah).
 */
const ribuan = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

function tampil(raw, decimals) {
    if (raw === null || raw === undefined || raw === '') return '';
    const [i, d] = String(raw).split('.');
    const bulat = ribuan(i || '0');
    return decimals && String(raw).includes('.') ? `${bulat}.${d ?? ''}` : bulat;
}

function bersihkan(teks, decimals, maxDesimal) {
    let s = teks.replace(/[^\d.]/g, '');
    if (!decimals) return s.replace(/\./g, '').replace(/^0+(?=\d)/, '');
    const titik = s.indexOf('.');
    if (titik >= 0) {
        s = s.slice(0, titik + 1) + s.slice(titik + 1).replace(/\./g, '').slice(0, maxDesimal);
    }
    return s.replace(/^0+(?=\d)/, '');
}

export default function MoneyInput({ value, onChange, decimals = true, maxDesimal = 2, className = '', ...props }) {
    const ref = useRef(null);
    const kursor = useRef(null);
    const teks = tampil(value, decimals);

    const ubah = (e) => {
        const el = e.target;
        // simpan posisi kursor = jumlah digit/titik di sebelah kirinya
        kursor.current = el.value.slice(0, el.selectionStart).replace(/[^\d.]/g, '').length;
        onChange(bersihkan(el.value, decimals, maxDesimal));
    };

    // kembalikan kursor setelah koma disisipkan, supaya tidak loncat ke ujung
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || kursor.current === null || document.activeElement !== el) return;
        let hitung = 0;
        let pos = 0;
        while (pos < el.value.length && hitung < kursor.current) {
            if (/[\d.]/.test(el.value[pos])) hitung++;
            pos++;
        }
        el.setSelectionRange(pos, pos);
        kursor.current = null;
    }, [teks]);

    return (
        <input
            ref={ref}
            type="text"
            inputMode={decimals ? 'decimal' : 'numeric'}
            autoComplete="off"
            value={teks}
            onChange={ubah}
            className={`${className} text-right tabular-nums`}
            {...props}
        />
    );
}