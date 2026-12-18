<?php

namespace App\Support;

use Illuminate\Support\Str;

/**
 * Daftar kelurahan Kota Makassar (Perda No. 3 Tahun 2015 Pasal 9).
 */
final class Kelurahan
{
    /**
     * @var list<array{kecamatan: string, kelurahan: list<string>}>
     */
    public const GRUP = [
        ['kecamatan' => 'Biringkanaya', 'kelurahan' => ['Bulurokeng', 'Sudiang', 'Untia', 'Pai', 'Daya', 'Paccerakkang', 'Berua', 'Katimbang', 'Bakung', 'Sudiang Raya', 'Laikang']],
        ['kecamatan' => 'Tamalanrea', 'kelurahan' => ['Bira', 'Parang Loe', 'Kapasa', 'Kapasa Raya', 'Tamalanrea', 'Buntusu', 'Tamalanrea Jaya', 'Tamalanrea Indah']],
        ['kecamatan' => 'Bontoala', 'kelurahan' => ['Bontoala', 'Bontoala Tua', 'Bontoala Parang', 'Baraya', 'Bunga Ejaya', 'Gaddong', 'Layang', 'Malimongan Baru', 'Parang Layang', 'Timongan Lompoa', 'Tompo Balang', 'Wajo Baru']],
        ['kecamatan' => 'Mariso', 'kelurahan' => ['Bontorannu', 'Kunjung Mae', 'Kampung Buyang', 'Lette', 'Mariso', 'Mario', 'Mattoanging', 'Panambungan', 'Tamarunang']],
        ['kecamatan' => 'Mamajang', 'kelurahan' => ['Bonto Biraeng', 'Baji Mappakasunggu', 'Labuang Baji', 'Bonto Lebang', 'Karang Anyer', 'Mamajang Dalam', 'Mamajang Luar', 'Maricaya Selatan', 'Mandala', 'Parang', "Pa'Batang", 'Sambung Jawa', 'Tamparang Keke']],
        ['kecamatan' => 'Makassar', 'kelurahan' => ['Bara-Baraya', 'Barana', 'Bara-Baraya Utara', 'Bara-Baraya Selatan', 'Bara-Baraya Timur', 'Lariang Bangi', 'Maccini', 'Maccini Gusung', 'Maccini Parang', 'Maricaya', 'Maricaya Baru', 'Maradekaya', 'Maradekaya Utara', 'Maradekaya Selatan']],
        ['kecamatan' => 'Manggala', 'kelurahan' => ['Antang', 'Batua', 'Borong', 'Bangkala', 'Manggala', 'Tamangapa', 'Biring Romang', 'Bitowa']],
        ['kecamatan' => 'Rappocini', 'kelurahan' => ['Buakana', 'Banta-Bantaeng', 'Balla Parang', 'Bonto Makkio', 'Gunung Sari', 'Minasa Upa', 'Karunrung', 'Kassi-Kassi', 'Mappala', 'Rappocini', 'Tidung']],
        ['kecamatan' => 'Tamalate', 'kelurahan' => ['Bongaya', 'Balang Baru', 'Barombong', 'Jongaya', 'Mangasa', 'Manuruki', 'Maccini Sombala', 'Parang Tambung', 'Bonto Duri', "Pa'baeng-Baeng", 'Tanjung Mardeka']],
        ['kecamatan' => 'Tallo', 'kelurahan' => ['Buloa', 'Bunga Ejaya Beru', 'Kaluku Bodoa', 'Kalukuang', 'Lembo', 'Lakkang', "La'latang", 'Pannampu', 'Rappojawa', 'Rappokalling', 'Suangga', 'Tallo', 'Tammua', 'Ujung Pandang Baru', 'Wala-walaya']],
        ['kecamatan' => 'Ujung Pandang', 'kelurahan' => ['Bulo Gading', 'Baru', 'Lajangiru', 'Lae-Lae', 'Maloku', 'Losari', 'Mangkura', 'Sawerigading', 'Pisang Utara', 'Pisang Selatan']],
        ['kecamatan' => 'Panakkukang', 'kelurahan' => ['Karampuang', 'Karuwisi', 'Karuwisi Utara', 'Masale', 'Pampang', 'Panaikang', 'Pandang', 'Paropo', 'Sinrijala', 'Tamamaung', 'Tello Baru']],
        ['kecamatan' => 'Wajo', 'kelurahan' => ['Butung', 'Ende', 'Malimongan', 'Malimongan Tua', 'Mampu', 'Melayu', 'Melayu Baru', 'Pattunuang']],
        ['kecamatan' => 'Ujung Tanah', 'kelurahan' => ['Cambaya', 'Camba Berua', 'Gusung', 'Tabaringan', 'Totaka', 'Tamalabba', 'Ujung Tanah', 'Patingalloang', 'Patingalloang Baru']],
        ['kecamatan' => 'Kepulauan Sangkarrang', 'kelurahan' => ['Barrang Caddi', 'Barrang Lompo', 'Kodingareng']],
    ];

    /**
     * Id sama dengan portal publik (`public/sipakainge/data.js`), sehingga
     * tautan `/publik?kel=` membuka kelurahan yang sama.
     *
     * @return list<array{id: string, nama: string, kecamatan: string}>
     */
    public static function daftar(): array
    {
        $daftar = [];

        foreach (self::GRUP as $grup) {
            foreach ($grup['kelurahan'] as $nama) {
                $daftar[] = [
                    'id' => Str::slug($grup['kecamatan'].' '.$nama),
                    'nama' => $nama,
                    'kecamatan' => $grup['kecamatan'],
                ];
            }
        }

        return $daftar;
    }

    /**
     * @param  list<string>  $nama
     * @return list<string>
     */
    public static function idDariNama(array $nama): array
    {
        $peta = array_column(self::daftar(), 'id', 'nama');

        return array_values(array_filter(array_map(
            fn (string $n): ?string => $peta[$n] ?? null,
            $nama,
        )));
    }
}
