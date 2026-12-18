/**
 * Bidang gambar peta simulasi Makassar, dipakai peta dashboard dan form proyek.
 * Satuannya satuan SVG dengan viewBox 720 x 400.
 */
export const LEBAR_PETA = 720;
export const TINGGI_PETA = 400;

/** Area yang mewakili koordinat kota; di luarnya hanya hiasan. */
export const AREA_KOTA = { kiri: 48, kanan: 672, atas: 56, bawah: 352 };

const BUJUR = { min: 119.398, maks: 119.524 };
const LINTANG = { min: -5.196, maks: -5.104 };

export const NAMA_JALAN = [
    { x: 96, y: 134, teks: 'Jl. Penghibur' },
    { x: 276, y: 192, teks: 'Jl. Pengayoman' },
    { x: 256, y: 342, teks: 'Jl. Aroepala' },
    { x: 472, y: 86, teks: 'Jl. Perintis Kemerdekaan' },
];

export function projectToSvg([lng, lat]: [number, number]): [number, number] {
    const { kiri, kanan, atas, bawah } = AREA_KOTA;

    return [
        kiri + ((lng - BUJUR.min) / (BUJUR.maks - BUJUR.min)) * (kanan - kiri),
        bawah -
            ((lat - LINTANG.min) / (LINTANG.maks - LINTANG.min)) *
                (bawah - atas),
    ];
}

export function svgToProject(x: number, y: number): [number, number] {
    const { kiri, kanan, atas, bawah } = AREA_KOTA;
    const lng =
        BUJUR.min + ((x - kiri) / (kanan - kiri)) * (BUJUR.maks - BUJUR.min);
    const lat =
        LINTANG.min +
        ((bawah - y) / (bawah - atas)) * (LINTANG.maks - LINTANG.min);

    return [
        Number(Math.min(BUJUR.maks, Math.max(BUJUR.min, lng)).toFixed(6)),
        Number(Math.min(LINTANG.maks, Math.max(LINTANG.min, lat)).toFixed(6)),
    ];
}

/** SVG mengecil bersama layar, jadi huruf diperbesar agar tetap terbaca. */
export function ukuranHurufPeta(lebarWadah: number): number {
    return Math.min(
        22,
        Math.max(12, (12 * LEBAR_PETA) / Math.max(lebarWadah, 1)),
    );
}
