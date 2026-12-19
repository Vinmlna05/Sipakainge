import '../../css/pembuka.css';
import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Wordmark } from '@/components/landing/landing-parts';
import {
    bukaLayar,
    halamanWarga,
    lepasLayar,
    pakaiTransisi,
    tutupLayar,
    useTahapPembuka,
} from '@/lib/pembuka';

/** Halaman diminta saat lingkaran pertama hampir menutup layar. */
const JEDA_PINDAH = 650;

/** Logo untuk kunjungan pertama, lingkaran warna untuk pindah halaman. */
export function LayarPembuka() {
    const tahap = useTahapPembuka();
    const [titik, setTitik] = useState({ x: '50%', y: '50%' });

    useEffect(() => {
        let terakhir = window.location.pathname;
        let berjalan = false;
        let diteruskan = false;
        let tunda: ReturnType<typeof setTimeout> | undefined;

        void bukaLayar();

        const catatKlik = (e: MouseEvent) => {
            // Klik dari keyboard tidak punya posisi.
            setTitik(
                e.detail === 0
                    ? { x: '50%', y: '50%' }
                    : { x: `${e.clientX}px`, y: `${e.clientY}px` },
            );
        };
        document.addEventListener('click', catatKlik, true);

        const lepas = [
            router.on('before', (event) => {
                const { visit } = event.detail;

                if (visit.async || visit.prefetch || !pakaiTransisi(visit)) {
                    return;
                }
                if (diteruskan) {
                    diteruskan = false;

                    return;
                }

                event.preventDefault();
                clearTimeout(tunda);
                berjalan = true;
                tutupLayar();
                tunda = setTimeout(() => {
                    diteruskan = true;
                    router.visit(visit.url, visit);
                }, JEDA_PINDAH);
            }),
            router.on('finish', ({ detail: { visit } }) => {
                if (berjalan && !visit.async && !visit.interrupted) {
                    berjalan = false;
                    terakhir = window.location.pathname;
                    void lepasLayar();
                }
            }),
            // Tombol mundur dan maju browser tidak memicu before dan finish.
            router.on('navigate', () => {
                const kini = window.location.pathname;

                if (
                    !berjalan &&
                    kini !== terakhir &&
                    (halamanWarga(kini) || halamanWarga(terakhir))
                ) {
                    void lepasLayar();
                }
                terakhir = kini;
            }),
        ];

        return () => {
            clearTimeout(tunda);
            document.removeEventListener('click', catatKlik, true);
            lepas.forEach((l) => l());
        };
    }, []);

    if (tahap === 'selesai') return null;

    if (tahap === 'tutup' || tahap === 'lepas') {
        return (
            <div
                className={`ld-pindah is-${tahap}`}
                style={{ '--x': titik.x, '--y': titik.y } as CSSProperties}
                role="status"
            >
                <span className="sr-only">Memuat halaman</span>
                <div />
                <div />
            </div>
        );
    }

    return (
        <div
            className={`ld-muat ${tahap === 'buka' ? 'is-buka' : ''}`}
            role="status"
        >
            <span className="sr-only">Memuat halaman</span>
            <div className="ld-muat__logo">
                <div>
                    <Wordmark />
                </div>
            </div>
            <div className="ld-muat__bulat ld-muat__bulat--hijau" />
            <div className="ld-muat__bulat ld-muat__bulat--lime" />
        </div>
    );
}
