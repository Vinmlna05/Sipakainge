<?php

namespace App\Support;

final class Instansi
{
    public const PEMKOT = 'PEMKOT';

    private const LABEL = [
        'PEMKOT' => 'Pemkot',
        'DINAS_PU' => 'Dinas PU',
        'PDAM' => 'PDAM',
        'PLN' => 'PLN',
        'ISP' => 'ISP',
    ];

    public static function label(?string $kode): string
    {
        return self::LABEL[$kode ?? ''] ?? ($kode ?? '-');
    }
}
