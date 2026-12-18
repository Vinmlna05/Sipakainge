export type Bagian = {
    id: string;
    nama: string;
    keterangan: string;
};

/** Urutan bagian sama dengan urutan putaran gambar dunia (72 derajat per bagian). */
export const BAGIAN: Bagian[] = [
    { id: 'beranda', nama: 'Beranda', keterangan: 'Halaman depan' },
    { id: 'pekerjaan', nama: 'Pekerjaan', keterangan: 'Kabar jalan terbaru' },
    { id: 'tentang', nama: 'Tentang', keterangan: 'Apa itu Sipakainge' },
    { id: 'koordinasi', nama: 'Koordinasi', keterangan: 'Cara kerjanya' },
    { id: 'instansi', nama: 'Instansi', keterangan: 'Siapa yang terlibat' },
    { id: 'penutup', nama: 'Penutup', keterangan: 'Sampai jumpa di jalan' },
];

export type Pekerjaan = {
    id: string;
    nama: string;
    ruas: string;
    instansi: string;
    status: string;
    mulai: number;
};

/**
 * Data simulasi, sama dengan portal publik (`public/sipakainge/data.js`).
 * `mulai` adalah selisih hari dari hari ini.
 */
export const PEKERJAAN: Pekerjaan[] = [
    {
        id: 'S8',
        nama: 'Perbaikan jaringan listrik',
        ruas: 'Jl. Perintis Kemerdekaan',
        instansi: 'PLN',
        status: 'Sedang berjalan',
        mulai: -10,
    },
    {
        id: 'S1',
        nama: 'Peremajaan pipa air',
        ruas: 'Jl. Aroepala',
        instansi: 'PDAM',
        status: 'Sedang berjalan',
        mulai: -3,
    },
    {
        id: 'S3',
        nama: 'Penataan kabel listrik',
        ruas: 'Jl. Pengayoman',
        instansi: 'PLN',
        status: 'Segera dimulai',
        mulai: 2,
    },
];

export const CERITA: string[][] = [
    [
        'Jalan baru diaspal, lalu digali lagi',
        'untuk pipa, kabel, atau fiber optik.',
        'Warga Makassar sudah hafal ceritanya.',
    ],
    [
        'Sipakainge berarti saling mengingatkan.',
        'Setiap instansi mendaftarkan rencana galian',
        'sebelum pekerjaan dimulai.',
        'Kalau lokasi dan jadwalnya bertabrakan,',
        'semua pihak diperingatkan lebih awal.',
    ],
];

export type Langkah = {
    judul: string;
    isi: string;
    gambar: string;
    posisi: string;
};

export const LANGKAH: Langkah[] = [
    {
        judul: 'Daftarkan rencana',
        isi: 'Instansi menandai ruas jalan dan jadwal pekerjaannya.',
        gambar: '/sipakainge/images/roadworks.webp',
        posisi: '20% 60%',
    },
    {
        judul: 'Temukan bentrokan',
        isi: 'Sistem membandingkan lokasi dan tanggal semua proyek.',
        gambar: '/sipakainge/images/roadworks.webp',
        posisi: '96% 55%',
    },
    {
        judul: 'Sepakati jadwal',
        isi: 'Pihak yang bentrok memilih tanggal aman atau menggali bersama.',
        gambar: '/sipakainge/images/makassar-coast.webp',
        posisi: '70% 50%',
    },
    {
        judul: 'Warga ikut tahu',
        isi: 'Pekerjaan yang sudah berizin tampil di peta publik.',
        gambar: '/sipakainge/images/makassar-panorama.webp',
        posisi: '45% 60%',
    },
];

export type Instansi = {
    nama: string;
    panjang: string;
    tugas: string;
    warna: string;
    gambar: string;
    posisi: string;
    tokoh?: string;
};

export const INSTANSI: Instansi[] = [
    {
        nama: 'Dinas PU',
        panjang: 'Pekerjaan Umum',
        tugas: 'Jalan, drainase, dan pengaspalan',
        warna: '#ccdc41',
        gambar: '/sipakainge/images/roadworks.webp',
        posisi: '92% 50%',
    },
    {
        nama: 'PDAM',
        panjang: 'Air Minum',
        tugas: 'Jaringan pipa air bersih',
        warna: '#4db5d8',
        gambar: '/sipakainge/images/makassar-coast.webp',
        posisi: '30% 50%',
        tokoh: '/landing/petugas-catat.webp',
    },
    {
        nama: 'PLN',
        panjang: 'Listrik',
        tugas: 'Kabel dan gardu listrik',
        warna: '#f5b83d',
        gambar: '/sipakainge/images/makassar-panorama.webp',
        posisi: '58% 40%',
        tokoh: '/landing/petugas-ukur.webp',
    },
    {
        nama: 'ISP',
        panjang: 'Internet',
        tugas: 'Galian dan kabel fiber optik',
        warna: '#b9a3e3',
        gambar: '/sipakainge/images/roadworks.webp',
        posisi: '35% 50%',
        tokoh: '/landing/kerucut.webp',
    },
    {
        nama: 'Pemkot',
        panjang: 'Pemerintah Kota',
        tugas: 'Memfasilitasi dan memberi izin',
        warna: '#1bab65',
        gambar: '/sipakainge/images/makassar-panorama.webp',
        posisi: '40% 60%',
        tokoh: '/landing/petugas.webp',
    },
];

export function tanggalDari(selisihHari: number): {
    atas: string;
    bawah: string;
} {
    const d = new Date();
    d.setDate(d.getDate() + selisihHari);
    const dua = (n: number) => String(n).padStart(2, '0');
    return {
        atas: `${d.getFullYear()}.`,
        bawah: `${dua(d.getMonth() + 1)}.${dua(d.getDate())}`,
    };
}
