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

/** Disederhanakan dari OpenStreetMap. */
export const GARIS_JALAN: [number, number][][] = [
    // Urip Sumoharjo - Perintis Kemerdekaan
    [
        [119.42, -5.1335],
        [119.442, -5.1376],
        [119.4697, -5.1464],
        [119.4734, -5.145],
        [119.4779, -5.142],
        [119.4888, -5.141],
        [119.4917, -5.1398],
        [119.4973, -5.1349],
        [119.4992, -5.1291],
        [119.5063, -5.1243],
        [119.5117, -5.1168],
        [119.5121, -5.1153],
        [119.5108, -5.1049],
    ],
    // Andi Pangeran Pettarani
    [
        [119.4399, -5.1366],
        [119.4362, -5.1602],
        [119.4345, -5.1667],
    ],
    // Pengayoman
    [
        [119.4367, -5.1577],
        [119.4448, -5.1588],
        [119.4529, -5.1622],
    ],
    // Penghibur
    [
        [119.4058, -5.1386],
        [119.4082, -5.1441],
        [119.4096, -5.1486],
    ],
    // Aroepala - Tun Abdul Razak
    [
        [119.4528, -5.1705],
        [119.4558, -5.1751],
        [119.4635, -5.1791],
        [119.4777, -5.1897],
        [119.4827, -5.196],
    ],
];

export const NAMA_JALAN = [
    { x: 116, y: 176, teks: 'Jl. Penghibur' },
    { x: 206, y: 262, teks: 'Jl. Pengayoman' },
    { x: 372, y: 292, teks: 'Jl. Aroepala' },
    { x: 382, y: 160, teks: 'Jl. Perintis Kemerdekaan' },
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
        24,
        Math.max(14, (14 * LEBAR_PETA) / Math.max(lebarWadah, 1)),
    );
}
