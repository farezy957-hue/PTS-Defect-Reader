import Modal from '@/Components/Modal';
import { createContext, useCallback, useContext, useRef, useState } from 'react';

// Pengganti confirm() / prompt() / alert() bawaan browser. Semua dialog tampil sebagai modal di dalam aplikasi.
//
//   const { konfirmasi, tanya, info } = useDialog();
//
//   if (await konfirmasi({ pesan: 'Hapus data ini?', bahaya: true, ok: 'Hapus' })) { ... }   // true / false
//   const alasan = await tanya({ pesan: 'Alasan?', wajib: true });                            // teks / null (dibatalkan)
//   await info({ judul: 'Gagal', pesan: 'Tidak bisa diproses.' });                            // tombol Tutup saja
//
// Opsi umum: judul, pesan, ok (teks tombol), batal (teks tombol batal).
// konfirmasi: bahaya (tombol merah). tanya: label, placeholder, nilaiAwal, wajib, pesanWajib.

const Ctx = createContext(null);

export function useDialog() {
    const c = useContext(Ctx);
    if (!c) throw new Error('useDialog harus dipakai di dalam <DialogProvider>.');
    return c;
}

const JUDUL = { konfirmasi: 'Konfirmasi', tanya: 'Isi dulu', info: 'Pemberitahuan' };
const opsi = (o) => (typeof o === 'string' ? { pesan: o } : o ?? {});

export function DialogProvider({ children }) {
    const [dlg, setDlg] = useState(null);
    const [teks, setTeks] = useState('');
    const [galat, setGalat] = useState('');
    const resolver = useRef(null);
    const nilaiBatal = useRef(false);

    const buka = useCallback((jenis, o, batal) => {
        // Kalau masih ada dialog terbuka, anggap dibatalkan dulu.
        resolver.current?.(nilaiBatal.current);

        return new Promise((resolve) => {
            resolver.current = resolve;
            nilaiBatal.current = batal;
            setTeks(o.nilaiAwal ?? '');
            setGalat('');
            setDlg({ jenis, ...o });
        });
    }, []);

    const api = useRef({
        konfirmasi: (o) => buka('konfirmasi', opsi(o), false),
        tanya: (o) => buka('tanya', opsi(o), null),
        info: (o) => buka('info', opsi(o), true),
    });

    const selesai = (hasil) => {
        const r = resolver.current;
        if (!r) return;
        resolver.current = null;
        setDlg(null);
        r(hasil);
    };

    const batal = () => selesai(nilaiBatal.current);

    const kirim = (e) => {
        e.preventDefault();

        if (dlg.jenis === 'tanya') {
            const isi = teks.trim();
            if (dlg.wajib && !isi) {
                setGalat(dlg.pesanWajib ?? 'Wajib diisi.');
                return;
            }
            selesai(isi);
            return;
        }

        selesai(true);
    };

    const info = dlg?.jenis === 'info';

    return (
        <Ctx.Provider value={api.current}>
            {children}

            <Modal open={!!dlg} onClose={batal} title={dlg?.judul ?? JUDUL[dlg?.jenis] ?? ''} lebar="w-[min(460px,94vw)]">
                {dlg && (
                    <form onSubmit={kirim} className="space-y-4">
                        {dlg.pesan && <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-ink">{dlg.pesan}</p>}

                        {dlg.jenis === 'tanya' && (
                            <div>
                                {dlg.label && <label className="mb-1 block text-xs font-medium text-mut">{dlg.label}</label>}
                                <textarea
                                    autoFocus
                                    rows={3}
                                    value={teks}
                                    placeholder={dlg.placeholder}
                                    onChange={(e) => {
                                        setTeks(e.target.value);
                                        setGalat('');
                                    }}
                                    className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-acc focus:outline-none focus:ring-2 focus:ring-acc/20"
                                />
                                {galat && <div className="mt-1 text-xs text-red-ink">{galat}</div>}
                            </div>
                        )}

                        <div className="flex justify-end gap-2 border-t border-line pt-4">
                            {!info && (
                                <button
                                    type="button"
                                    onClick={batal}
                                    className="min-h-[42px] rounded-lg border border-line px-[18px] text-sm font-semibold text-ink hover:bg-surface"
                                >
                                    {dlg.batal ?? 'Batal'}
                                </button>
                            )}
                            <button
                                type="submit"
                                autoFocus={dlg.jenis !== 'tanya'}
                                className={`min-h-[42px] rounded-lg px-[22px] text-sm font-semibold text-white hover:brightness-110 ${
                                    dlg.bahaya ? 'bg-red-ink' : 'bg-acc'
                                }`}
                            >
                                {dlg.ok ?? (info ? 'Tutup' : 'OK')}
                            </button>
                        </div>
                    </form>
                )}
            </Modal>
        </Ctx.Provider>
    );
}