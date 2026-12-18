/**
 * Mengunduh font Satoshi resmi dari Fontshare ke public/fonts.
 *
 * Lisensi ITF FFL membolehkan font disimpan di server sendiri, tetapi melarang
 * file-nya disebarkan lewat repository. Karena itu file ini tidak di-commit dan
 * diambil otomatis sebelum `npm run dev` dan `npm run build`.
 */
import { access, mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SUMBER = 'https://api.fontshare.com/v2/css?f[]=satoshi@1&display=swap';
const TUJUAN = fileURLToPath(
    new URL('../public/fonts/satoshi-variable.woff2', import.meta.url),
);

const sudahAda = await access(TUJUAN).then(
    () => true,
    () => false,
);

if (!sudahAda) {
    try {
        const ambil = async (url) => {
            const jawaban = await fetch(url, {
                signal: AbortSignal.timeout(20_000),
            });
            if (!jawaban.ok) throw new Error(`${url}: ${jawaban.status}`);
            return jawaban;
        };
        const css = await (await ambil(SUMBER)).text();
        const alamat = css.match(
            /url\('(\/\/cdn\.fontshare\.com\/[^']+\.woff2)'\)/,
        );
        if (!alamat) throw new Error('alamat font tidak ditemukan');
        const isi = Buffer.from(
            await (await ambil(`https:${alamat[1]}`)).arrayBuffer(),
        );
        if (isi.toString('latin1', 0, 4) !== 'wOF2') {
            throw new Error('file yang diterima bukan WOFF2');
        }
        await mkdir(dirname(TUJUAN), { recursive: true });
        await writeFile(TUJUAN, isi);
        console.log('Font Satoshi tersimpan di public/fonts.');
    } catch (galat) {
        // Situs tetap jalan dengan font cadangan sistem.
        console.warn(
            `PERINGATAN: font Satoshi gagal diunduh (${galat.message}). Jalankan lagi: node scripts/ambil-font.mjs`,
        );
    }
}
