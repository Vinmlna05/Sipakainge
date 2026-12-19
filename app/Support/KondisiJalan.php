<?php

namespace App\Support;

/**
 * Panjang jalan menurut kondisi dari portal Satu Data Kota Makassar.
 * Disalin 20 Desember 2026; 2024 adalah tahun terbaru yang terisi di portal.
 */
final class KondisiJalan
{
    /**
     * @return array{tahun: int, sumber: string, url: string, kondisi: list<array{kode: string, label: string, km: float}>}
     */
    public static function terbaru(): array
    {
        return [
            'tahun' => 2024,
            'sumber' => 'Satu Data Kota Makassar',
            'url' => 'https://data.makassarkota.go.id/datasektoral/8?f_kelompok=287&f_tahun=2024',
            'kondisi' => [
                ['kode' => 'baik', 'label' => 'Baik', 'km' => 681.32],
                ['kode' => 'sedang', 'label' => 'Sedang', 'km' => 76.93],
                ['kode' => 'rusak', 'label' => 'Rusak', 'km' => 8.49],
                ['kode' => 'rusak-berat', 'label' => 'Rusak berat', 'km' => 0.95],
            ],
        ];
    }
}
