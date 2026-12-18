import Badge from '@/Components/Badge';
import { hariKe, warnaSisa } from '@/lib/format';

export default function SisaWaktu({ akhir }) {
    const hari = hariKe(akhir);
    const warna = warnaSisa(hari);
    const label =
        hari < 0
            ? `Lewat ${-hari} hari`
            : hari >= 365
              ? `± ${Math.round(hari / 30)} bulan lagi`
              : `${hari} hari lagi`;

    return <Badge warna={warna}>{label}</Badge>;
}