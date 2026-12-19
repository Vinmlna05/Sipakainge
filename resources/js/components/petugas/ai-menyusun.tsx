import { useEffect, useState } from 'react';
import { tahap as ruteTahap } from '@/routes/rekomendasi';

/** Urutannya sama dengan konstanta TAHAP_* di GeminiRecommendationService. */
const TAHAP = [
    'Membaca jadwal dan cara kerja kedua proyek',
    'Mengambil aturan instansi dan tanggal yang aman',
    'AI menyusun dua pilihan',
    'Memeriksa tanggal dan sumbernya',
];

const JEDA_TANYA = 1000;
/** Tahap yang lewat sangat cepat tetap sempat terbaca. */
const JEDA_TAMPIL = 700;

/**
 * Tahap penyusunan saran, dibaca dari server setiap detik. Tampilan boleh
 * tertinggal sebentar, tetapi tidak pernah mendahului proses aslinya.
 */
export function AiMenyusun({ idKonflik }: { idKonflik: string }) {
    const [server, setServer] = useState(1);
    const [tampil, setTampil] = useState(1);
    const [detik, setDetik] = useState(0);

    useEffect(() => {
        const batal = new AbortController();
        const tanya = window.setInterval(() => {
            setDetik((d) => d + 1);
            fetch(ruteTahap(idKonflik).url, {
                headers: { Accept: 'application/json' },
                signal: batal.signal,
            })
                .then((r) => (r.ok ? r.json() : null))
                .then((isi: { tahap: number | null } | null) => {
                    if (isi?.tahap) setServer(isi.tahap);
                })
                // Tahap hanya keterangan. Hasil sarannya datang lewat jalur lain.
                .catch(() => undefined);
        }, JEDA_TANYA);

        return () => {
            batal.abort();
            window.clearInterval(tanya);
        };
    }, [idKonflik]);

    useEffect(() => {
        if (tampil === server) return;
        const maju = window.setTimeout(
            () => setTampil(tampil < server ? tampil + 1 : server),
            JEDA_TAMPIL,
        );

        return () => window.clearTimeout(maju);
    }, [tampil, server]);

    return (
        <div className="pt-ai">
            <p role="status">
                <b>{TAHAP[tampil - 1]}…</b>
            </p>
            <ol>
                {TAHAP.map((teks, i) => {
                    const keadaan =
                        i + 1 < tampil
                            ? 'selesai'
                            : i + 1 === tampil
                              ? 'jalan'
                              : 'nanti';

                    return (
                        <li
                            key={teks}
                            data-keadaan={keadaan}
                            aria-current={
                                keadaan === 'jalan' ? 'step' : undefined
                            }
                        >
                            <i aria-hidden="true">
                                {keadaan === 'selesai' ? '✓' : i + 1}
                            </i>
                            {teks}
                        </li>
                    );
                })}
            </ol>
            <p aria-hidden="true">
                Sudah {detik} detik. Biasanya selesai dalam 10–20 detik.
            </p>
        </div>
    );
}
