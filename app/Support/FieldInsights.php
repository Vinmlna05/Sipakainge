<?php

namespace App\Support;

use Carbon\CarbonImmutable;

/**
 * Wawasan lapangan per peran, dihitung dari proyek dan konflik aktif.
 * Dipakai dashboard dan halaman detail proyek.
 */
final class FieldInsights
{
    private const HARI_PROTEKSI_ASPAL = ConflictDetector::POST_PAVING_DAYS;

    private const JENIS_BISA_DITUMPANGI = ['PIPA_AIR', 'KABEL_LISTRIK', 'DRAINASE'];

    private const JEDA_TUMPANGAN_MAKS = 30;

    /** @var array<string, array<string, mixed>> */
    private array $projects;

    /** @var list<array<string, mixed>> */
    private array $conflicts;

    /**
     * @param  list<array<string, mixed>>  $projects
     * @param  list<array<string, mixed>>  $conflicts
     */
    public function __construct(array $projects, array $conflicts, private readonly CarbonImmutable $hariIni)
    {
        $this->projects = array_column($projects, null, 'id');
        $this->conflicts = array_values(array_filter(
            $conflicts,
            fn (array $c): bool => $c['status'] !== 'TERSELESAIKAN',
        ));
    }

    /**
     * Pekerjaan pihak lain di sekitar proyek ini.
     *
     * @param  array<string, mixed>  $project
     * @return list<array<string, mixed>>
     */
    public function zonaSekitar(array $project): array
    {
        return array_map(fn (array $pasangan): array => [
            'id' => $pasangan['lain']['id'],
            'instansi' => $pasangan['lain']['instansi'],
            'jenisLabel' => $pasangan['lain']['jenisLabel'],
            'ruasJalan' => $pasangan['lain']['ruasJalan'],
            'tanggalMulai' => $pasangan['lain']['tanggalMulai'],
            'tanggalSelesai' => $pasangan['lain']['tanggalSelesai'],
            'jarakM' => $pasangan['konflik']['jarakM'],
            'relasi' => $pasangan['konflik']['tipeLabel'].' • '.$pasangan['konflik']['ringkasanWaktu'],
            'severity' => $pasangan['konflik']['tingkat'],
        ], $this->pasangan($project));
    }

    /**
     * Masa perlindungan setelah pengaspalan, atau null bila bukan pengaspalan.
     *
     * @param  array<string, mixed>  $project
     * @return array<string, mixed>|null
     */
    public function jendelaPengaspalan(array $project): ?array
    {
        if ($project['jenisPekerjaan'] !== 'PENGASPALAN') {
            return null;
        }

        $selesai = (string) $project['tanggalSelesai'];
        $galian = [];

        foreach ($this->pasangan($project) as ['lain' => $lain, 'konflik' => $konflik]) {
            if ($konflik['tipe'] !== 'GALI_TUTUP_GALI') {
                continue;
            }

            $galian[] = [
                'id' => $lain['id'],
                'instansi' => $lain['instansi'],
                'jenisLabel' => $lain['jenisLabel'],
                'tanggalMulai' => $lain['tanggalMulai'],
                'tanggalSelesai' => $lain['tanggalSelesai'],
                'daysAfterPaving' => $this->selisihHari($selesai, (string) $lain['tanggalMulai']),
                'jarakM' => $konflik['jarakM'],
                'status' => $konflik['tipe'],
            ];
        }

        return [
            'pavingId' => $project['id'],
            'pavingName' => $project['nama'],
            'ruasJalan' => $project['ruasJalan'],
            'pavingEnd' => $selesai,
            'protectionEndsAt' => CarbonImmutable::parse($selesai)->addDays(self::HARI_PROTEKSI_ASPAL)->format('Y-m-d'),
            'daysElapsed' => max(0, $this->selisihHari($selesai, $this->hariIni->format('Y-m-d'))),
            'excavations' => $galian,
        ];
    }

    /**
     * Galian pihak lain yang bisa ditumpangi proyek fiber optik ini.
     *
     * @param  array<string, mixed>  $project
     * @return list<array<string, mixed>>
     */
    public function peluangGaliBersama(array $project): array
    {
        $peluang = [];

        foreach ($this->pasangan($project) as ['lain' => $lain, 'konflik' => $konflik]) {
            $jeda = $this->selisihHari((string) $lain['tanggalSelesai'], (string) $project['tanggalMulai']);

            if ($lain['instansi'] === 'ISP'
                || ! in_array($lain['jenisPekerjaan'], self::JENIS_BISA_DITUMPANGI, true)
                || $jeda < 0
                || $jeda > self::JEDA_TUMPANGAN_MAKS) {
                continue;
            }

            $peluang[] = [
                'targetId' => $lain['id'],
                'ownProjectId' => $project['id'],
                'instansi' => $lain['instansi'],
                'jenisLabel' => $lain['jenisLabel'],
                'ruasJalan' => $lain['ruasJalan'],
                'targetMulai' => $lain['tanggalMulai'],
                'targetSelesai' => $lain['tanggalSelesai'],
                'ownMulai' => $project['tanggalMulai'],
                'ownSelesai' => $project['tanggalSelesai'],
                'jarakM' => $konflik['jarakM'],
                'gapHari' => $jeda,
            ];
        }

        return $peluang;
    }

    /**
     * @param  array<string, mixed>  $project
     * @return list<array{lain: array<string, mixed>, konflik: array<string, mixed>}>
     */
    private function pasangan(array $project): array
    {
        $hasil = [];

        foreach ($this->conflicts as $konflik) {
            $idLain = match ($project['id']) {
                $konflik['projectAId'] => $konflik['projectBId'],
                $konflik['projectBId'] => $konflik['projectAId'],
                default => null,
            };

            if ($idLain !== null && isset($this->projects[$idLain])) {
                $hasil[] = ['lain' => $this->projects[$idLain], 'konflik' => $konflik];
            }
        }

        return $hasil;
    }

    private function selisihHari(string $dari, string $sampai): int
    {
        return (int) round(CarbonImmutable::parse($dari)->diffInDays(CarbonImmutable::parse($sampai)));
    }
}
