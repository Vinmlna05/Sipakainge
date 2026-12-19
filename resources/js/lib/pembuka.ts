import { useSyncExternalStore } from 'react';

/**
 * Kunjungan pertama: `muat` (logo) lalu `buka`.
 * Pindah halaman: `tutup` (lingkaran dari titik klik) lalu `lepas`.
 */
type Tahap = 'muat' | 'buka' | 'tutup' | 'lepas' | 'selesai';

/** Lama lingkaran sampai menutup seluruh layar. */
const LAMA_TUTUP = 1150;

export function halamanWarga(path: string): boolean {
    return path === '/' || /^\/publik(\/|$)/.test(path);
}

/** Berlaku untuk pindah halaman dari atau ke halaman warga. */
export function pakaiTransisi(visit: { url: URL; method: string }): boolean {
    const asal = window.location.pathname;
    const tujuan = visit.url.pathname;

    return (
        visit.method === 'get' &&
        asal !== tujuan &&
        (halamanWarga(asal) || halamanWarga(tujuan))
    );
}

let tahap: Tahap = halamanWarga(window.location.pathname) ? 'muat' : 'selesai';
// Urutan lama berhenti sendiri bila pengguna sudah berpindah lagi.
let giliran = 0;
const pendengar = new Set<() => void>();

function ubah(baru: Tahap): void {
    tahap = baru;
    pendengar.forEach((beri) => beri());
}

const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms));

function gambarUtama(): Promise<void> {
    if (window.location.pathname !== '/') {
        return Promise.resolve();
    }

    const kecil = window.matchMedia('(max-width: 768px)').matches;
    const dunia = new Image();
    dunia.src = kecil ? '/landing/dunia-kecil.webp' : '/landing/dunia.webp';

    return dunia.decode().catch(() => undefined);
}

let mulaiTutup = 0;

export function tutupLayar(): void {
    giliran++;
    mulaiTutup = performance.now();
    ubah('tutup');
}

/** Halaman baru sudah siap di balik lingkaran, jadi lingkarannya mengecil. */
export async function lepasLayar(): Promise<void> {
    const ini = ++giliran;

    await Promise.all([
        jeda(mulaiTutup + LAMA_TUTUP - performance.now()),
        Promise.race([gambarUtama(), jeda(5000)]),
    ]);
    if (ini !== giliran) return;
    ubah('lepas');

    await jeda(550);
    if (ini !== giliran) return;
    ubah('selesai');
}

/** Logo tampil sebentar, lalu lingkaran warna membuka halaman. */
export async function bukaLayar(): Promise<void> {
    if (tahap !== 'muat') return;
    const ini = ++giliran;

    // Tunggu gambar utama, tetapi tidak pernah lebih dari 5 detik.
    await Promise.all([jeda(1300), Promise.race([gambarUtama(), jeda(5000)])]);
    if (ini !== giliran) return;
    ubah('buka');

    await jeda(1750);
    if (ini !== giliran) return;
    ubah('selesai');
}

export function useTahapPembuka(): Tahap {
    return useSyncExternalStore(
        (beri) => {
            pendengar.add(beri);

            return () => pendengar.delete(beri);
        },
        () => tahap,
    );
}
