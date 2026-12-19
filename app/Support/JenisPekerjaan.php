<?php

namespace App\Support;

/**
 * Jenis pekerjaan menurut instansi yang biasa mengerjakannya.
 *
 * Dinas PU mengikuti seksi di dpu.makassarkota.go.id. PDAM mengikuti istilah
 * jaringan distribusi dan sambungan langsung di PP 122/2015.
 */
final class JenisPekerjaan
{
    public const LAINNYA = 'LAINNYA';

    private const PER_INSTANSI = [
        'DINAS_PU' => ['DRAINASE', 'PENGASPALAN', 'PAVING_TROTOAR', 'JEMBATAN'],
        'PDAM' => ['PIPA_AIR', 'SAMBUNGAN_AIR', 'KEBOCORAN_PIPA'],
        'PLN' => ['KABEL_LISTRIK', 'TIANG_LISTRIK', 'GARDU_LISTRIK'],
        'ISP' => ['FIBER_OPTIK', 'SALURAN_KABEL', 'TIANG_TELEKOMUNIKASI'],
    ];

    private const LABEL = [
        'DRAINASE' => 'Drainase',
        'PENGASPALAN' => 'Rehabilitasi jalan (pengaspalan)',
        'PAVING_TROTOAR' => 'Trotoar dan jalan lingkungan',
        'JEMBATAN' => 'Jembatan',
        'PIPA_AIR' => 'Pipa distribusi air',
        'SAMBUNGAN_AIR' => 'Sambungan air pelanggan',
        'KEBOCORAN_PIPA' => 'Perbaikan pipa bocor',
        'KABEL_LISTRIK' => 'Kabel listrik bawah tanah',
        'TIANG_LISTRIK' => 'Tiang dan jaringan listrik udara',
        'GARDU_LISTRIK' => 'Gardu distribusi listrik',
        'FIBER_OPTIK' => 'Kabel fiber optik',
        'SALURAN_KABEL' => 'Saluran kabel bersama (ducting)',
        'TIANG_TELEKOMUNIKASI' => 'Tiang telekomunikasi',
        self::LAINNYA => 'Lainnya',
    ];

    /** Pekerjaan permukaan, jadi tidak membongkar aspal yang baru selesai. */
    private const TANPA_GALIAN = ['PENGASPALAN', 'PAVING_TROTOAR'];

    public static function label(string $jenis): string
    {
        return self::LABEL[$jenis] ?? self::LABEL[self::LAINNYA];
    }

    /**
     * Yang pertama menjadi pilihan awal di form.
     *
     * @return array<string, string>
     */
    public static function untuk(string $instansi): array
    {
        $kode = [...(self::PER_INSTANSI[$instansi] ?? []), self::LAINNYA];

        return array_combine($kode, array_map(self::label(...), $kode));
    }

    public static function menggali(?string $jenis): bool
    {
        return $jenis !== null && ! in_array($jenis, self::TANPA_GALIAN, true);
    }
}
