<?php

namespace App\Services;

use App\Models\Project;
use App\Support\Instansi;

use function Illuminate\Support\defer;

/**
 * Penjelasan singkat pekerjaan untuk warga, disusun Gemini.
 *
 * Disusun saat izin keluar, bukan saat halaman dibuka: kunjungan warga tidak
 * boleh menunggu atau memicu panggilan Gemini.
 */
class RingkasanWarga
{
    public function __construct(private readonly GeminiRecommendationService $gemini) {}

    public function untuk(Project $project): ?string
    {
        return $this->gemini->ringkasanTersimpan($this->fakta($project));
    }

    /** Null bila Gemini belum dikonfigurasi atau sedang gagal. */
    public function susun(Project $project): ?string
    {
        return $this->gemini->ringkasWarga($this->fakta($project));
    }

    /** Susun setelah respons terkirim supaya petugas tidak menunggu. */
    public function jadwalkan(Project $project): void
    {
        if ($project->status_izin === 'BERIZIN') {
            defer(fn () => $this->susun($project));
        }
    }

    /**
     * Hanya data yang sudah tampil ke warga. Tanggal dan progres tidak ikut
     * karena sering berubah dan sudah punya tempat sendiri di halaman.
     *
     * @return array<string, mixed>
     */
    private function fakta(Project $project): array
    {
        return [
            'pekerjaan' => $project->nama,
            'jenis' => $project->jenisLabel(),
            'instansi' => Instansi::label($project->instansi),
            'jalan' => $project->ruas_jalan,
            'kelurahan' => $project->kelurahan,
            'aksesJalan' => $project->dampakLabel(),
            'keteranganAkses' => $project->dampak_keterangan,
        ];
    }
}
