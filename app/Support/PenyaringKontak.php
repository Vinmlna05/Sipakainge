<?php

namespace App\Support;

/**
 * Menghapus kontak dari teks bebas sebelum dikirim ke AI. Nama orang selain
 * PIC tidak bisa dikenali, jadi form pendapat juga meminta petugas tidak menulisnya.
 */
final class PenyaringKontak
{
    private const POLA = [
        '/[\p{L}\d._%+-]+@[\p{L}\d.-]+\.\p{L}{2,}/u',
        // Nomor ponsel: 0812-3456-7890, +62 812 3456 7890.
        '/(?<!\d)(?:\+?62[\s.-]?|0)8[1-9](?:[\s.-]?\d){6,10}(?!\d)/',
        // Telepon kantor: 0411-123456, (0411) 123456.
        '/(?<!\d)\(?0[2-9]\d{1,2}\)?[\s.-]?\d{5,8}(?!\d)/',
    ];

    /**
     * @param  list<string|null>  $namaPic
     */
    public static function bersihkan(?string $teks, array $namaPic = []): ?string
    {
        if ($teks === null || trim($teks) === '') {
            return null;
        }

        $bersih = (string) preg_replace(self::POLA, '[kontak dihapus]', $teks);

        return str_ireplace(array_filter($namaPic), '[nama dihapus]', $bersih);
    }
}
