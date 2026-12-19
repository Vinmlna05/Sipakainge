import { useRef, useState } from 'react';
import type { ReactNode } from 'react';

const ISI_PER_HALAMAN = 10;

/** Halaman pertama, terakhir, dan tetangga halaman yang dibuka. `0` berarti ada yang dilewati. */
function nomorTampil(kini: number, total: number): number[] {
    const nomor = [...new Set([1, kini - 1, kini, kini + 1, total])].filter(
        (n) => n >= 1 && n <= total,
    );

    return nomor.flatMap((n, i) =>
        i > 0 && n - nomor[i - 1] > 1 ? [0, n] : [n],
    );
}

/**
 * Bagi daftar menjadi halaman bernomor. `saringan` mengembalikan pembaca ke
 * halaman pertama setiap kali isinya berubah.
 */
export function useHalaman<T>(
    semua: T[],
    saringan = '',
): { isi: T[]; tombol: ReactNode } {
    const [posisi, setPosisi] = useState({ nomor: 1, saringan });
    const ref = useRef<HTMLElement>(null);
    const total = Math.max(1, Math.ceil(semua.length / ISI_PER_HALAMAN));
    const kini =
        posisi.saringan === saringan ? Math.min(posisi.nomor, total) : 1;
    const awal = (kini - 1) * ISI_PER_HALAMAN;

    const buka = (nomor: number) => {
        setPosisi({ nomor, saringan });
        ref.current
            ?.closest('.pt-bagian')
            ?.scrollIntoView({ block: 'start', behavior: 'instant' });
    };

    return {
        isi: semua.slice(awal, awal + ISI_PER_HALAMAN),
        tombol:
            total > 1 ? (
                <nav ref={ref} className="pt-halaman" aria-label="Halaman">
                    <button
                        type="button"
                        disabled={kini === 1}
                        onClick={() => buka(kini - 1)}
                    >
                        Sebelumnya
                    </button>
                    {nomorTampil(kini, total).map((n, i) =>
                        n === 0 ? (
                            <span key={`lewat-${i}`}>…</span>
                        ) : (
                            <button
                                key={n}
                                type="button"
                                aria-label={`Halaman ${n}`}
                                aria-current={n === kini ? 'page' : undefined}
                                onClick={() => buka(n)}
                            >
                                {n}
                            </button>
                        ),
                    )}
                    <button
                        type="button"
                        disabled={kini === total}
                        onClick={() => buka(kini + 1)}
                    >
                        Berikutnya
                    </button>
                    <p>
                        {awal + 1}–
                        {Math.min(awal + ISI_PER_HALAMAN, semua.length)} dari{' '}
                        {semua.length}
                    </p>
                </nav>
            ) : null,
    };
}
