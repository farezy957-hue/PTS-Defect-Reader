import { prosesBaris, prosesCsv } from '@/lib/importCsv';

// Membaca file .xlsx langsung di browser (tanpa library): unzip lalu ambil isi sheet "Template".
// Hasilnya sama seperti CSV: array baris, tiap baris array teks.

const dec = new TextDecoder();

const lepas = (s) =>
    s
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
        .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
        .replace(/&amp;/g, '&');

async function inflate(bytes) {
    const aliran = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(aliran).arrayBuffer());
}

async function bukaZip(buf) {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    let e = buf.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Bukan file Excel (.xlsx) yang valid.');

    const jumlah = dv.getUint16(e + 10, true);
    let p = dv.getUint32(e + 16, true);
    const daftar = {};

    for (let i = 0; i < jumlah; i++) {
        if (dv.getUint32(p, true) !== 0x02014b50) break;
        const metode = dv.getUint16(p + 10, true);
        const ukuran = dv.getUint32(p + 20, true);
        const nama = dec.decode(buf.subarray(p + 46, p + 46 + dv.getUint16(p + 28, true)));
        const lho = dv.getUint32(p + 42, true);
        daftar[nama] = { metode, ukuran, lho };
        p += 46 + dv.getUint16(p + 28, true) + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
    }

    return async (nama) => {
        const f = daftar[nama];
        if (!f) return null;
        const mulai = f.lho + 30 + dv.getUint16(f.lho + 26, true) + dv.getUint16(f.lho + 28, true);
        const data = buf.subarray(mulai, mulai + f.ukuran);
        return dec.decode(f.metode === 0 ? data : await inflate(data));
    };
}

const teksSi = (x) => [...x.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((m) => lepas(m[1])).join('');

const kolomKe = (ref) =>
    [...ref.replace(/\d+/g, '')].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

const serialKeTanggal = (v) => new Date(Date.UTC(1899, 11, 30) + Number(v) * 86400000).toISOString().slice(0, 10);

export async function bacaXlsx(file) {
    const baca = await bukaZip(new Uint8Array(await file.arrayBuffer()));

    const wb = await baca('xl/workbook.xml');
    const rel = await baca('xl/_rels/workbook.xml.rels');
    if (!wb || !rel) throw new Error('Bukan file Excel (.xlsx) yang valid.');

    // pilih sheet bernama "Template", kalau tidak ada pakai sheet pertama
    const lembar = [...wb.matchAll(/<sheet\b[^>]*>/g)].map((m) => ({
        nama: lepas(/name="([^"]*)"/.exec(m[0])?.[1] ?? ''),
        rid: /r:id="([^"]*)"/.exec(m[0])?.[1],
    }));
    const pilih = lembar.find((l) => l.nama.toLowerCase() === 'template') ?? lembar[0];
    const tujuan = [...rel.matchAll(/<Relationship\b[^>]*>/g)]
        .map((m) => m[0])
        .find((r) => new RegExp(`Id="${pilih.rid}"`).test(r));
    let path = /Target="([^"]*)"/.exec(tujuan)[1];
    path = path.startsWith('/') ? path.slice(1) : `xl/${path}`;

    const shared = await baca('xl/sharedStrings.xml');
    const si = shared ? [...shared.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) => teksSi(m[1])) : [];

    const sheet = await baca(path);
    const R = [];

    for (const bar of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
        const baris = [];
        for (const c of bar[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
            const ref = /r="([A-Z]+\d+)"/.exec(c[1])?.[1];
            if (!ref || !c[2]) continue;
            const tipe = /t="([^"]*)"/.exec(c[1])?.[1];
            const v = /<v>([\s\S]*?)<\/v>/.exec(c[2])?.[1];
            let nilai = '';
            if (tipe === 'inlineStr') nilai = teksSi(c[2]);
            else if (v !== undefined) {
                if (tipe === 's') nilai = si[+v] ?? '';
                else if (tipe === 'str') nilai = lepas(v);
                else if (tipe === 'b') nilai = v === '1' ? 'Ya' : '';
                else nilai = /e/i.test(v) ? String(Number(v)) : v;
            }
            const k = kolomKe(ref);
            // tanggal yang tersimpan sebagai nomor seri Excel → YYYY-MM-DD
            if ([8, 19, 21].includes(k) && /^\d{5}$/.test(nilai) && +nilai > 30000 && +nilai < 80000) nilai = serialKeTanggal(nilai);
            baris[k] = nilai;
        }
        const penuh = Array.from({ length: Math.max(22, baris.length) }, (_, i) => baris[i] ?? '');
        if (penuh.some((x) => String(x).trim())) R.push(penuh);
    }

    return R;
}

// Satu pintu untuk CSV maupun Excel.
export async function prosesFile(file, kenal) {
    if (/\.xlsx$/i.test(file.name)) {
        try {
            return prosesBaris(await bacaXlsx(file), kenal);
        } catch (err) {
            return { ok: [], er: [err.message || 'File Excel tidak bisa dibaca.'] };
        }
    }
    return prosesCsv(await file.text(), kenal);
}