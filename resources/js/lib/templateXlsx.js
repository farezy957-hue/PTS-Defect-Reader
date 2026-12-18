import { HDR } from '@/lib/importCsv';
import { buatZip, hurufKolom, xml } from '@/lib/ekspor';

// Template import berwarna (.xlsx): header per kelompok, garis tabel, dropdown, kolom teks aman.
// Setelah diisi, simpan sebagai "CSV UTF-8" lalu pilih file CSV itu di menu Import.

const JUMLAH_BARIS = 300; // baris isian yang sudah berformat

// Kelompok kolom: [nama, warna header, warna latar isian, indeks kolom awal..akhir]
const KELOMPOK = [
    { nama: 'Project', gelap: 'FF1F4E79', terang: 'FFDDEBF7', dari: 0, sampai: 1 },
    { nama: 'Sub Project', gelap: 'FF0F6E6E', terang: 'FFDFF1EF', dari: 2, sampai: 8 },
    { nama: 'PR', gelap: 'FF5B3F8C', terang: 'FFE9E2F4', dari: 9, sampai: 10 },
    { nama: 'PO', gelap: 'FFB45F06', terang: 'FFFCE8D5', dari: 11, sampai: 16 },
    { nama: 'Dokumen', gelap: 'FF2E7D32', terang: 'FFE2F2E3', dari: 17, sampai: 19 },
    { nama: 'Masa berlaku PO', gelap: 'FF455A64', terang: 'FFE6ECEF', dari: 20, sampai: 21 },
];
const kelompokDari = (i) => KELOMPOK.findIndex((g) => i >= g.dari && i <= g.sampai);

// kolom yang harus teks (nomor panjang, kode, tanggal YYYY-MM-DD) supaya Excel tidak mengubahnya
const KOLOM_ANGKA = new Set([6, 15, 16]);
const LEBAR = [24, 14, 16, 20, 16, 16, 18, 20, 20, 16, 26, 16, 26, 18, 18, 18, 18, 12, 12, 20, 20, 20];

const CONTOH = [
    ['Project Contoh', 'CAPEX', 'Aset', 'ASET-01', 'CAPEX-001', 'CC-100', 100000000, 'Garansi', '2029-12-31', '1172000999', 'Pembelian tablet', '3172000999', 'Tablet 10 unit', 'SOW-001', 'Nama Buyer', 50000000, 48000000, 'Ya', 'Belum', '', '', ''],
    ['Project Contoh', 'CAPEX', 'Aset', 'ASET-01', '', '', '', '', '', '1172000999', 'Pembelian tablet', '3172001000', 'Aksesoris tablet', 'SOW-002', 'Nama Buyer', 5000000, 4800000, 'Ya', 'Ya', '', 'Lisensi', '2027-12-31'],
];

/* ───── styles ───── */
// Susunan cellXfs (indeks):
// 0 biasa | 1..6 header per kelompok | 7..12 isian teks per kelompok | 13..18 isian angka per kelompok
// 19 contoh teks | 20 contoh angka | 21 judul besar | 22 teks bungkus | 23 label tebal | 24..29 label kelompok (petunjuk)
const stylesXml = () => {
    const fills = [
        '<fill><patternFill patternType="none"/></fill>',
        '<fill><patternFill patternType="gray125"/></fill>',
        ...KELOMPOK.map((g) => `<fill><patternFill patternType="solid"><fgColor rgb="${g.gelap}"/><bgColor indexed="64"/></patternFill></fill>`), // 2..7
        ...KELOMPOK.map((g) => `<fill><patternFill patternType="solid"><fgColor rgb="${g.terang}"/><bgColor indexed="64"/></patternFill></fill>`), // 8..13
        '<fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/><bgColor indexed="64"/></patternFill></fill>', // 14 contoh
    ];
    const fonts = [
        '<font><sz val="11"/><name val="Calibri"/></font>', // 0
        '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>', // 1 header
        '<font><i/><sz val="11"/><color rgb="FF7F6000"/><name val="Calibri"/></font>', // 2 contoh
        '<font><b/><sz val="16"/><color rgb="FF0F2547"/><name val="Calibri"/></font>', // 3 judul
        '<font><b/><sz val="11"/><name val="Calibri"/></font>', // 4 tebal
    ];
    const sisi = '<left style="thin"><color rgb="FFB7C1CF"/></left><right style="thin"><color rgb="FFB7C1CF"/></right><top style="thin"><color rgb="FFB7C1CF"/></top><bottom style="thin"><color rgb="FFB7C1CF"/></bottom><diagonal/>';
    const borders = [`<border><left/><right/><top/><bottom/><diagonal/></border>`, `<border>${sisi}</border>`];

    const xf = (num, font, fill, border, align = '') =>
        `<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${align ? ' applyAlignment="1">' + align + '</xf>' : '/>'}`;

    const rata = (h, v = 'center', wrap = 1) => `<alignment horizontal="${h}" vertical="${v}" wrapText="${wrap}"/>`;
    const list = [
        xf(0, 0, 0, 0), // 0
        ...KELOMPOK.map((_, i) => xf(49, 1, 2 + i, 1, rata('center'))), // 1..6
        ...KELOMPOK.map((_, i) => xf(49, 0, 8 + i, 1, rata('left', 'center', 0))), // 7..12 teks
        ...KELOMPOK.map((_, i) => xf(3, 0, 8 + i, 1, rata('right', 'center', 0))), // 13..18 angka
        xf(49, 2, 14, 1, rata('left', 'center', 0)), // 19
        xf(3, 2, 14, 1, rata('right', 'center', 0)), // 20
        xf(0, 3, 0, 0), // 21
        xf(0, 0, 0, 1, rata('left', 'top', 1)), // 22
        xf(0, 4, 0, 1, rata('left', 'top', 1)), // 23
        ...KELOMPOK.map((_, i) => xf(0, 1, 2 + i, 1, rata('center'))), // 24..29
    ];

    return (
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
        `<fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills>` +
        `<borders count="${borders.length}">${borders.join('')}</borders>` +
        `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
        `<cellXfs count="${list.length}">${list.join('')}</cellXfs>` +
        `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
    );
};

const sel = (ref, teks, s) => `<c r="${ref}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${xml(teks)}</t></is></c>`;
const num = (ref, v, s) => `<c r="${ref}" s="${s}"><v>${Number(v)}</v></c>`;
const kosong = (ref, s) => `<c r="${ref}" s="${s}"/>`;

/* ───── sheet 1: Template ───── */
function sheetTemplate() {
    const baris = [];

    baris.push(
        `<row r="1" ht="54" customHeight="1">${HDR.map((h, i) => sel(`${hurufKolom(i)}1`, h, 1 + kelompokDari(i))).join('')}</row>`,
    );

    for (let r = 2; r <= JUMLAH_BARIS + 1; r++) {
        const sel_ = HDR.map((_, i) => {
            const ref = `${hurufKolom(i)}${r}`;
            const g = kelompokDari(i);
            const angka = KOLOM_ANGKA.has(i);
            return kosong(ref, (angka ? 13 : 7) + g);
        }).join('');
        baris.push(`<row r="${r}" ht="21" customHeight="1">${sel_}</row>`);
    }

    const dv = (kol, daftar) =>
        `<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorTitle="Pilihan tidak valid" error="Pilih salah satu dari daftar." sqref="${kol}2:${kol}${JUMLAH_BARIS + 1}"><formula1>"${daftar}"</formula1></dataValidation>`;
    const validasi = [dv('B', 'CAPEX,OPEX'), dv('C', 'IO,Aset'), dv('H', 'Lisensi,Garansi'), dv('R', 'Ya,Belum'), dv('S', 'Ya,Belum'), dv('U', 'Lisensi,Garansi')];

    const lebar = LEBAR.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');

    return (
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
        `<sheetViews><sheetView workbookViewId="0" tabSelected="1" showGridLines="0"><pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>` +
        `<cols>${lebar}</cols><sheetData>${baris.join('')}</sheetData>` +
        `<dataValidations count="${validasi.length}">${validasi.join('')}</dataValidations></worksheet>`
    );
}

/* ───── sheet 2: Petunjuk ───── */
const KETERANGAN = [
    ['Wajib', 'Nama project. Sub project dan PR akan dikelompokkan di bawah nama ini.'],
    ['Wajib', 'Pilih CAPEX atau OPEX.'],
    ['Wajib', 'Pilih IO atau Aset.'],
    ['Wajib', 'Nomor IO / Aset. Satu kode = satu sub project.'],
    ['Opsional', 'Nomor CAPEX.'],
    ['Opsional', 'Cost Center.'],
    ['Wajib untuk sub project baru', 'Nominal budget (IDR), angka saja tanpa Rp / titik / koma. Contoh: 65811900.'],
    ['Opsional', 'Lisensi atau Garansi sub project.'],
    ['Opsional', 'Tanggal berakhir format YYYY-MM-DD, misalnya 2029-12-31. Wajib kalau jenis masa berlaku diisi.'],
    ['Wajib', 'Nomor PR. Harus diawali 1170, 1171, 1172, atau 1174. PR dengan beberapa PO: ulangi nomor PR di tiap baris.'],
    ['Opsional', 'Deskripsi PR.'],
    ['Opsional', 'Nomor PO. Kosongkan kalau PR belum punya PO.'],
    ['Wajib', 'Nama pembelian / barang.'],
    ['Opsional', 'Nomor SOW / Quotation.'],
    ['Opsional', 'Nama buyer.'],
    ['Opsional', 'Harga SOW / Quotation (IDR), angka saja.'],
    ['Opsional', 'Harga actual PO (IDR), angka saja.'],
    ['Opsional', 'Pilih Ya atau Belum.'],
    ['Opsional', 'Pilih Ya atau Belum.'],
    ['Opsional', 'Isi tanggal / keterangan SES. Kosongkan kalau belum ada.'],
    ['Opsional', 'Lisensi atau Garansi untuk PO.'],
    ['Opsional', 'Tanggal berakhir PO format YYYY-MM-DD.'],
];

function sheetPetunjuk() {
    const baris = [];
    let r = 1;
    const tambah = (isi, ht) => baris.push(`<row r="${r}"${ht ? ` ht="${ht}" customHeight="1"` : ''}>${isi}</row>`) && r++;

    tambah(sel('A1', 'Petunjuk pengisian template import', 21), 30);
    r = 3;
    [
        '1. Isi sheet "Template" mulai dari baris 2 (sheet itu sengaja dikosongkan). Satu baris = satu PO. Contoh isi tiap kolom ada di kolom "Contoh" di bawah ini.',
        '2. Jangan mengubah judul atau urutan kolom di baris pertama.',
        '3. Kolom bertanda dropdown: klik sel lalu pilih dari daftar.',
        '4. Setelah selesai: File → Save As → pilih "CSV UTF-8 (Comma delimited) (*.csv)".',
        '5. Di aplikasi: Project & Anggaran → Ekspor / Impor → Import CSV → pilih file CSV tadi.',
    ].forEach((t) => tambah(sel(`A${r}`, t, 0)));

    r += 1;
    tambah(`${sel(`A${r}`, 'No', 23)}${sel(`B${r}`, 'Kolom', 23)}${sel(`C${r}`, 'Kelompok', 23)}${sel(`D${r}`, 'Wajib?', 23)}${sel(`E${r}`, 'Keterangan', 23)}${sel(`F${r}`, 'Contoh', 23)}`, 22);

    HDR.forEach((h, i) => {
        const g = kelompokDari(i);
        const [wajib, ket] = KETERANGAN[i];
        tambah(
            `${sel(`A${r}`, String(i + 1), 22)}${sel(`B${r}`, h, 22)}${sel(`C${r}`, KELOMPOK[g].nama, 24 + g)}${sel(`D${r}`, wajib, 22)}${sel(`E${r}`, ket, 22)}${sel(`F${r}`, String(CONTOH[0][i] === '' ? CONTOH[1][i] : CONTOH[0][i]), 22)}`,
            32,
        );
    });

    return (
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
        `<sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews>` +
        `<cols><col min="1" max="1" width="6" customWidth="1"/><col min="2" max="2" width="46" customWidth="1"/><col min="3" max="3" width="18" customWidth="1"/><col min="4" max="4" width="24" customWidth="1"/><col min="5" max="5" width="78" customWidth="1"/><col min="6" max="6" width="26" customWidth="1"/></cols>` +
        `<sheetData>${baris.join('')}</sheetData></worksheet>`
    );
}

export function buatTemplateXlsx() {
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    return buatZip([
        ['[Content_Types].xml', `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
        ['_rels/.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
        ['xl/workbook.xml', `${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Template" sheetId="1" r:id="rId1"/><sheet name="Petunjuk" sheetId="2" r:id="rId2"/></sheets></workbook>`],
        ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
        ['xl/styles.xml', stylesXml()],
        ['xl/worksheets/sheet1.xml', sheetTemplate()],
        ['xl/worksheets/sheet2.xml', sheetPetunjuk()],
    ]);
}

export function unduhTemplateXlsx() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(buatTemplateXlsx());
    a.download = 'template-import-project-anggaran.xlsx';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}