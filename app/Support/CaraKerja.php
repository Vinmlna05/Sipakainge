<?php

namespace App\Support;

use Illuminate\Validation\Rule;

/**
 * Cara kerja dan dokumen izin yang diisi tiap instansi, mengikuti
 * Permen PU 20/PRT/M/2010 tentang izin utilitas di ruang jalan.
 *
 * Dinas PU mengurus jalannya sendiri, jadi cukup mengisi pengaturan lalu lintas.
 */
final class CaraKerja
{
    /** Pasal 12 ayat (5), dalam meter. */
    public const KEDALAMAN_MINIMAL = 1.5;

    public const TANPA_GALIAN = 'TANPA_GALIAN';

    /** Pasal 12 (posisi) dan Pasal 14 (metode pelaksanaan). */
    private const PILIHAN = [
        'metode' => [
            'GALIAN_TERBUKA' => 'Galian terbuka',
            'BOR_MENDATAR' => 'Bor mendatar di bawah jalan',
            self::TANPA_GALIAN => 'Tanpa galian, jaringan di udara',
        ],
        'posisi' => [
            'LUAR_BAHU' => 'Di luar bahu jalan atau trotoar',
            'TROTOAR' => 'Di trotoar atau bahu jalan',
            'BADAN_JALAN' => 'Di badan jalan',
        ],
        'pemulihan' => [
            'SEMULA' => 'Langsung dikembalikan seperti semula',
            'SEMENTARA' => 'Ditutup sementara, lalu diaspal ulang',
            'BERSAMA' => 'Digabung dengan pekerjaan Dinas PU',
        ],
        'lalulintas' => [
            'RAMBU' => 'Rambu dan pembatas',
            'BERGANTIAN' => 'Satu lajur bergantian, dijaga petugas',
            'ALIH_ARUS' => 'Arus dialihkan ke jalan lain',
        ],
    ];

    private const LABEL = [
        'metode' => 'Cara menggali',
        'posisi' => 'Posisi di jalan',
        'kedalaman' => 'Kedalaman',
        'pemulihan' => 'Pengembalian jalan',
        'lalulintas' => 'Pengaturan lalu lintas',
    ];

    /** Pasal 7, Pasal 9 ayat (5), dan Pasal 13. */
    private const DOKUMEN = [
        'SURAT_PERMOHONAN' => 'Surat permohonan',
        'SURAT_PERNYATAAN' => 'Surat pernyataan tanggung jawab',
        'GAMBAR_TEKNIS' => 'Gambar lokasi dan konstruksi',
        'IZIN_USAHA' => 'Izin usaha',
        'JAMINAN' => 'Jaminan bank dan asuransi',
    ];

    private const INSTANSI_UTILITAS = ['PDAM', 'PLN', 'ISP'];

    public static function utilitas(string $instansi): bool
    {
        return in_array($instansi, self::INSTANSI_UTILITAS, true);
    }

    /**
     * Bahan untuk menggambar form.
     *
     * @return array{instansiUtilitas: list<string>, pilihan: array<string, array<string, string>>, dokumen: array<string, string>, kedalamanMinimal: float}
     */
    public static function form(): array
    {
        return [
            'instansiUtilitas' => self::INSTANSI_UTILITAS,
            'pilihan' => self::PILIHAN,
            'dokumen' => self::DOKUMEN,
            'kedalamanMinimal' => self::KEDALAMAN_MINIMAL,
        ];
    }

    /**
     * @return array<string, list<mixed>>
     */
    public static function aturan(string $instansi, mixed $metode): array
    {
        $aturan = [
            'caraKerja' => ['required', 'array'],
            'caraKerja.lalulintas' => ['required', Rule::in(array_keys(self::PILIHAN['lalulintas']))],
        ];

        if (! self::utilitas($instansi)) {
            return $aturan;
        }

        foreach (['metode', 'posisi', 'pemulihan'] as $isian) {
            $aturan['caraKerja.'.$isian] = ['required', Rule::in(array_keys(self::PILIHAN[$isian]))];
        }

        if ($metode !== self::TANPA_GALIAN) {
            $aturan['caraKerja.kedalaman'] = ['required', 'numeric', 'min:0.1', 'max:30'];
        }

        return [
            ...$aturan,
            'dokumen' => ['present', 'array'],
            'dokumen.*' => ['string', Rule::in(array_keys(self::DOKUMEN))],
        ];
    }

    /**
     * @return array<string, string>
     */
    public static function pesan(): array
    {
        return [
            'caraKerja.required' => 'Cara kerja wajib diisi.',
            'caraKerja.metode.*' => 'Pilih cara menggali.',
            'caraKerja.posisi.*' => 'Pilih posisi di jalan.',
            'caraKerja.pemulihan.*' => 'Pilih cara mengembalikan jalan.',
            'caraKerja.lalulintas.*' => 'Pilih pengaturan lalu lintas.',
            'caraKerja.kedalaman.required' => 'Kedalaman wajib diisi.',
            'caraKerja.kedalaman.*' => 'Kedalaman harus antara 0,1 dan 30 meter.',
        ];
    }

    /**
     * Buang isian yang tidak berlaku bagi instansi dan cara menggali ini.
     *
     * @param  array<string, mixed>  $isian
     * @return array<string, string|float>
     */
    public static function rapikan(string $instansi, array $isian): array
    {
        if (! self::utilitas($instansi)) {
            return ['lalulintas' => (string) $isian['lalulintas']];
        }

        $rapi = [
            'metode' => (string) $isian['metode'],
            'posisi' => (string) $isian['posisi'],
            'pemulihan' => (string) $isian['pemulihan'],
            'lalulintas' => (string) $isian['lalulintas'],
        ];

        return $rapi['metode'] === self::TANPA_GALIAN
            ? $rapi
            : [...$rapi, 'kedalaman' => round((float) $isian['kedalaman'], 2)];
    }

    /**
     * Cara kerja dalam kata-kata yang bisa dibaca orang dan AI.
     *
     * @param  array<string, mixed>|null  $isian
     * @return list<array{label: string, nilai: string}>
     */
    public static function baca(?array $isian): array
    {
        $baris = [];

        foreach (self::LABEL as $kunci => $label) {
            $nilai = $isian[$kunci] ?? null;

            if ($nilai === null) {
                continue;
            }

            $baris[] = [
                'label' => $label,
                'nilai' => $kunci === 'kedalaman'
                    ? str_replace('.', ',', (string) (float) $nilai).' m'
                    : (self::PILIHAN[$kunci][$nilai] ?? (string) $nilai),
            ];
        }

        return $baris;
    }

    /**
     * @param  array<string, mixed>|null  $isian
     */
    public static function terlaluDangkal(?array $isian): bool
    {
        return isset($isian['kedalaman']) && (float) $isian['kedalaman'] < self::KEDALAMAN_MINIMAL;
    }

    /**
     * Nama dokumen yang belum ada.
     *
     * @param  list<string>|null  $dokumen
     * @return list<string>
     */
    public static function dokumenKurang(string $instansi, ?array $dokumen): array
    {
        return self::utilitas($instansi)
            ? array_values(array_diff_key(self::DOKUMEN, array_flip($dokumen ?? [])))
            : [];
    }

    /**
     * @return list<string>
     */
    public static function semuaDokumen(string $instansi): array
    {
        return self::utilitas($instansi) ? array_keys(self::DOKUMEN) : [];
    }
}
