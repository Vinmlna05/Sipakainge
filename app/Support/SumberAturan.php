<?php

namespace App\Support;

/**
 * Aturan resmi yang menjadi dasar saran AI.
 *
 * Isi tiap butir diringkas dari teks aslinya (dibaca 19 Desember 2026). AI hanya
 * boleh menunjuk `id`; judul dan tautan selalu diambil dari sini, bukan dari AI.
 */
final class SumberAturan
{
    private const PERMEN_PU = 'https://peraturan.go.id/files/bn713-2010.pdf';

    private const UTILITAS = ['PDAM', 'PLN', 'ISP'];

    /** `untuk`: instansi yang terikat. Kosong berarti semua pekerjaan di jalan. */
    private const DAFTAR = [
        [
            'id' => 'PU_PETUNJUK',
            'untuk' => [],
            'instansi' => 'Dinas PU Makassar',
            'judul' => 'Tugas Seksi Pengawasan dan Manajemen Konstruksi',
            'pasal' => null,
            'isi' => 'Dinas PU Makassar memberi petunjuk teknis pemakaian jalan untuk pemasangan utilitas, mengawasinya, dan mendata utilitas yang ada di jalan.',
            'url' => 'https://dpu.makassarkota.go.id/seksi-pengawasan-dan-manajemen-konstruksi/',
        ],
        [
            'id' => 'PERMEN_SYARAT',
            'untuk' => self::UTILITAS,
            'instansi' => 'Kementerian PU',
            'judul' => 'Permen PU 20/PRT/M/2010',
            'pasal' => 'Pasal 8, 9, dan 13',
            'isi' => 'Izin utilitas di ruang jalan membutuhkan lokasi, jadwal, gambar teknis rinci, metode pelaksanaan, jaminan pelaksanaan dan pemeliharaan, serta asuransi pihak ketiga.',
            'url' => self::PERMEN_PU,
        ],
        [
            'id' => 'PERMEN_LETAK',
            'untuk' => self::UTILITAS,
            'instansi' => 'Kementerian PU',
            'judul' => 'Permen PU 20/PRT/M/2010',
            'pasal' => 'Pasal 12',
            'isi' => 'Di kawasan perkotaan, utilitas ditempatkan paling sedikit 1 m di luar bahu jalan atau trotoar, atau di sisi terluar ruang milik jalan bila tidak ada ruang. Utilitas bawah tanah paling sedikit 1,5 m dalamnya dan jalurnya diberi tanda permanen.',
            'url' => self::PERMEN_PU,
        ],
        [
            'id' => 'PERMEN_PELAKSANAAN',
            'untuk' => self::UTILITAS,
            'instansi' => 'Kementerian PU',
            'judul' => 'Permen PU 20/PRT/M/2010',
            'pasal' => 'Pasal 14 dan 42',
            'isi' => 'Pemegang izin wajib mengatur lalu lintas selama bekerja dan bertanggung jawab atas kerusakan jalan. Penggalian, pemasangan, dan pengembalian jalan wajib diawasi petugas yang ditunjuk penyelenggara jalan.',
            'url' => self::PERMEN_PU,
        ],
        [
            'id' => 'PERDA_JALAN',
            'untuk' => self::UTILITAS,
            'instansi' => 'Pemkot Makassar',
            'judul' => 'Perda Kota Makassar 7/2024',
            'pasal' => 'Pasal 64 ayat (2)',
            'isi' => 'Di jalan umum, utilitas kota dan saluran bawah tanah bersama (ducting sharing) boleh dibangun dengan syarat. Pemakaian ruang jalan tidak boleh mengganggu kelancaran lalu lintas dan keselamatan.',
            'url' => 'https://sulsel.bpk.go.id/wp-content/uploads/2025/06/Kota-Makassar-Perda-7-2024.pdf',
        ],
        [
            'id' => 'PDAM_LAYANAN',
            'untuk' => ['PDAM'],
            'instansi' => 'Aturan untuk PDAM',
            'judul' => 'PP 122/2015 tentang Sistem Penyediaan Air Minum',
            'pasal' => 'Pasal 28 dan 29',
            'isi' => 'Perbaikan jaringan boleh menghentikan layanan air sementara, tetapi tidak untuk seluruh layanan, dan masyarakat harus diberi tahu lebih dulu.',
            'url' => 'https://peraturan.bpk.go.id/Details/5701/pp-no-122-tahun-2015',
        ],
        [
            'id' => 'PLN_KESELAMATAN',
            'untuk' => ['PLN'],
            'instansi' => 'Aturan untuk PLN',
            'judul' => 'UU 30/2009 tentang Ketenagalistrikan',
            'pasal' => 'Pasal 27, 28, dan 44',
            'isi' => 'Jaringan listrik boleh melintasi jalan umum dengan mengikuti peraturan yang berlaku, dan setiap pekerjaan wajib memenuhi keselamatan ketenagalistrikan.',
            'url' => 'https://peraturan.bpk.go.id/Details/38767/uu-no-30-tahun-2009',
        ],
        [
            'id' => 'ISP_PERSETUJUAN',
            'untuk' => ['ISP'],
            'instansi' => 'Aturan untuk ISP',
            'judul' => 'UU 36/1999 tentang Telekomunikasi',
            'pasal' => 'Pasal 12 dan 15',
            'isi' => 'Jaringan telekomunikasi di tanah negara dibangun setelah instansi pemerintah yang bertanggung jawab menyetujui. Kerugian akibat kelalaian penyelenggara wajib diganti.',
            'url' => 'https://peraturan.bpk.go.id/Details/45357/uu-no-36-tahun-1999',
        ],
        [
            'id' => 'ISP_BERBAGI',
            'untuk' => ['ISP'],
            'instansi' => 'Aturan untuk ISP',
            'judul' => 'Permenkominfo 5/2021',
            'pasal' => 'Pasal 22 dan 26',
            'isi' => 'Infrastruktur pasif yang sudah ada di suatu lokasi dapat dipakai bersama sesuai kebutuhan, kapasitas, dan kemampuan teknisnya.',
            'url' => 'https://peraturan.bpk.go.id/Details/203070/permenkominfo-no-5-tahun-2021',
        ],
    ];

    /**
     * Aturan yang mengikat salah satu instansi ini.
     *
     * @param  list<string>  $instansi
     * @return list<array{id: string, untuk: list<string>, instansi: string, judul: string, pasal: string|null, isi: string, url: string}>
     */
    public static function untuk(array $instansi): array
    {
        return array_values(array_filter(
            self::DAFTAR,
            fn (array $aturan): bool => $aturan['untuk'] === []
                || array_intersect($aturan['untuk'], $instansi) !== [],
        ));
    }

    /**
     * Gabungkan pilihan AI dengan judul dan tautan resminya.
     *
     * @param  list<array{id: string, penerapan: string}>  $dasar
     * @return list<array{id: string, instansi: string, judul: string, pasal: string|null, penerapan: string, url: string}>
     */
    public static function lengkapi(array $dasar): array
    {
        $perId = array_column(self::DAFTAR, null, 'id');
        $lengkap = [];

        foreach ($dasar as ['id' => $id, 'penerapan' => $penerapan]) {
            if (isset($perId[$id])) {
                $lengkap[] = [
                    'id' => $id,
                    'instansi' => $perId[$id]['instansi'],
                    'judul' => $perId[$id]['judul'],
                    'pasal' => $perId[$id]['pasal'],
                    'penerapan' => $penerapan,
                    'url' => $perId[$id]['url'],
                ];
            }
        }

        return $lengkap;
    }
}
