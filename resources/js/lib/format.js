const idn = new Intl.NumberFormat('id-ID');
const eng = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

export const rupiah = (n) => 'Rp ' + idn.format(Math.round(Number(n || 0)));

export const fmt = (n) => eng.format(Number(n || 0));

export const persen = (actual, budget) =>
    budget > 0 ? Math.round((actual / budget) * 100) : 0;

export const tanggal = (d) =>
    d
        ? new Date(d).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
          })
        : '-';

export const tglInput = (v) => (v ? String(v).slice(0, 10) : '');

export const hariKe = (d) => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    const e = new Date(d);
    e.setHours(0, 0, 0, 0);
    return Math.round((e - t) / 864e5);
};

// Nilai dari database ("1500000.00") -> string bersih untuk input ("1500000")
export const angka = (v) => (v === null || v === undefined || v === '' ? '' : String(Number(v)));

// Sisa waktu lisensi/garansi: hijau >= 150 hari (4-5 bulan), kuning 90-149 hari (3 bulan), merah < 90 hari.
export const warnaSisa = (hari) => (hari >= 150 ? 'green' : hari >= 90 ? 'amber' : 'red');