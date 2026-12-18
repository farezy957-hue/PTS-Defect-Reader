// Ekspor tabel ke Excel (.xlsx asli) dan cetak / simpan PDF. Tanpa library tambahan.
//
// kolom: [{ label, nilai: (baris) => teks | angka, angka?: true, lebar?: 18 }]
// Kolom bertanda `angka: true` ditulis sebagai angka (bisa dijumlah di Excel) dan rata kanan saat dicetak.

const enc = new TextEncoder();

export const xml = (s) =>
    String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        // karakter kontrol tidak boleh ada di XML
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

export const hurufKolom = (i) => {
    let s = '';
    for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    return s;
};

/* ───────────── ZIP (tanpa kompresi) ───────────── */

const TABEL_CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        t[n] = c >>> 0;
    }
    return t;
})();

const crc32 = (bytes) => {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = TABEL_CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
};

export function buatZip(berkas) {
    const potongan = [];
    const pusat = [];
    let offset = 0;

    const u16 = (v) => [v & 0xff, (v >>> 8) & 0xff];
    const u32 = (v) => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];

    for (const [nama, isi] of berkas) {
        const namaB = enc.encode(nama);
        const data = typeof isi === 'string' ? enc.encode(isi) : isi;
        const crc = crc32(data);

        const lokal = new Uint8Array([
            ...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21),
            ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(namaB.length), ...u16(0),
            ...namaB,
        ]);
        potongan.push(lokal, data);

        pusat.push(
            new Uint8Array([
                ...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21),
                ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(namaB.length), ...u16(0), ...u16(0),
                ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...namaB,
            ]),
        );
        offset += lokal.length + data.length;
    }

    const ukuranPusat = pusat.reduce((a, b) => a + b.length, 0);
    const akhir = new Uint8Array([
        ...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(pusat.length), ...u16(pusat.length),
        ...u32(ukuranPusat), ...u32(offset), ...u16(0),
    ]);

    return new Blob([...potongan, ...pusat, akhir], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
}

/* ───────────── XLSX ───────────── */

export function buatXlsx({ judul, sheet = 'Data', kolom, rows }) {
    const tgl = new Date().toLocaleString('id-ID');
    const baris = [];

    // baris 1: judul, baris 2: waktu ekspor, baris 3 kosong, baris 4: header
    baris.push(`<row r="1"><c r="A1" t="inlineStr" s="3"><is><t>${xml(judul)}</t></is></c></row>`);
    baris.push(`<row r="2"><c r="A2" t="inlineStr"><is><t>Diekspor: ${xml(tgl)}</t></is></c></row>`);

    baris.push(
        `<row r="4">${kolom
            .map((k, i) => `<c r="${hurufKolom(i)}4" t="inlineStr" s="1"><is><t>${xml(k.label)}</t></is></c>`)
            .join('')}</row>`,
    );

    rows.forEach((r, ri) => {
        const no = ri + 5;
        const sel = kolom
            .map((k, i) => {
                const v = k.nilai(r);
                const ref = `${hurufKolom(i)}${no}`;
                if (v === null || v === undefined || v === '') return '';
                if (k.angka && Number.isFinite(Number(v))) return `<c r="${ref}" s="2"><v>${Number(v)}</v></c>`;
                return `<c r="${ref}" t="inlineStr"><is><t>${xml(v)}</t></is></c>`;
            })
            .join('');
        baris.push(`<row r="${no}">${sel}</row>`);
    });

    const lebar = kolom
        .map((k, i) => {
            const isi = rows.slice(0, 200).reduce((m, r) => Math.max(m, String(k.nilai(r) ?? '').length), k.label.length);
            const w = k.lebar ?? Math.min(48, Math.max(10, isi + 3));
            return `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`;
        })
        .join('');

    const sheetXml =
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
        `<sheetViews><sheetView workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
        `<cols>${lebar}</cols><sheetData>${baris.join('')}</sheetData>` +
        (rows.length ? `<autoFilter ref="A4:${hurufKolom(kolom.length - 1)}${rows.length + 4}"/>` : '') +
        `</worksheet>`;

    const nama = xml(sheet.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Data');

    return buatZip([
        [
            '[Content_Types].xml',
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
        ],
        [
            '_rels/.rels',
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
        ],
        [
            'xl/workbook.xml',
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${nama}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
        ],
        [
            'xl/_rels/workbook.xml.rels',
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
        ],
        [
            'xl/styles.xml',
            // s=0 biasa, s=1 header (tebal + latar), s=2 angka #,##0, s=3 judul besar
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F2547"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
        ],
        ['xl/worksheets/sheet1.xml', sheetXml],
    ]);
}

/* ───────────── unduh & cetak ───────────── */

const namaAman = (s) =>
    String(s)
        .replace(/[^\p{L}\p{N} ._-]+/gu, '')
        .trim()
        .replace(/\s+/g, '_');

const tglFile = () => new Date().toISOString().slice(0, 10);

export function unduhXlsx(opsi) {
    const blob = buatXlsx(opsi);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${namaAman(opsi.judul)}_${tglFile()}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const fmtAngka = (v) => (Number.isFinite(Number(v)) ? Number(v).toLocaleString('id-ID') : v);

// Membuka dialog cetak browser (di sana bisa pilih "Simpan sebagai PDF").
export function cetak({ judul, kolom, rows, info = '' }) {
    const th = kolom.map((k) => `<th class="${k.angka ? 'r' : ''}">${xml(k.label)}</th>`).join('');
    const tr = rows
        .map(
            (r) =>
                `<tr>${kolom
                    .map((k) => {
                        const v = k.nilai(r);
                        const teks = v === null || v === undefined || v === '' ? '-' : k.angka ? fmtAngka(v) : v;
                        return `<td class="${k.angka ? 'r' : ''}">${xml(teks)}</td>`;
                    })
                    .join('')}</tr>`,
        )
        .join('');

    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${xml(judul)}</title>
<style>
@page { size: A4 landscape; margin: 12mm; }
* { box-sizing: border-box; }
body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5px; color: #16202e; margin: 0; }
h1 { font-size: 16px; margin: 0 0 2px; color: #0f2547; }
.sub { color: #5f6b7c; margin-bottom: 10px; }
table { width: 100%; border-collapse: collapse; }
th { background: #0f2547; color: #fff; text-align: left; padding: 5px 6px; border: 1px solid #0f2547; }
td { padding: 4px 6px; border: 1px solid #d5dbe5; vertical-align: top; }
tr:nth-child(even) td { background: #f6f8fb; }
thead { display: table-header-group; }
tr { page-break-inside: avoid; }
.r { text-align: right; white-space: nowrap; }
</style></head><body>
<h1>${xml(judul)}</h1>
<div class="sub">Dicetak: ${xml(new Date().toLocaleString('id-ID'))} · ${rows.length} baris${info ? ' · ' + xml(info) : ''}</div>
<table><thead><tr>${th}</tr></thead><tbody>${tr || `<tr><td colspan="${kolom.length}">Tidak ada data.</td></tr>`}</tbody></table>
</body></html>`;

    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(f);
    const d = f.contentWindow.document;
    d.open();
    d.write(html);
    d.close();
    f.contentWindow.focus();
    setTimeout(() => {
        f.contentWindow.print();
        setTimeout(() => f.remove(), 1500);
    }, 250);
}