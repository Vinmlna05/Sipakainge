<?php

namespace App\Services;

use App\Models\Project;
use App\Support\Instansi;
use App\Support\Kelurahan;
use Carbon\CarbonImmutable;

/**
 * Pekerjaan yang boleh dilihat warga, untuk landing dan portal publik.
 * Hanya berisi data publik: tanpa PIC, catatan Admin, maupun konflik.
 */
class PekerjaanPublik
{
    /** Pekerjaan yang mulai lebih lama dari ini belum ditampilkan ke warga. */
    private const HARI_SEGERA_DIMULAI = 30;

    /** Gangguan akses terberat tampil lebih dulu. */
    private const BOBOT_DAMPAK = [
        'PENUTUPAN_TOTAL' => 3,
        'PENUTUPAN_SEBAGIAN' => 2,
        'PENYEMPITAN_LAJUR' => 1,
    ];

    /**
     * @return list<array<string, mixed>>
     */
    public function daftar(): array
    {
        $batas = CarbonImmutable::now('Asia/Makassar')
            ->addDays(self::HARI_SEGERA_DIMULAI)
            ->format('Y-m-d');

        return array_values(Project::query()
            ->visibleToPublic()
            ->get()
            ->filter(fn (Project $p): bool => $p->status_pelaksanaan !== 'DIRENCANAKAN' || $p->tanggal_mulai <= $batas)
            ->sortBy([
                fn (Project $a, Project $b): int => ($a->status_pelaksanaan === 'SELESAI') <=> ($b->status_pelaksanaan === 'SELESAI'),
                fn (Project $a, Project $b): int => (self::BOBOT_DAMPAK[$b->dampak_akses] ?? 0) <=> (self::BOBOT_DAMPAK[$a->dampak_akses] ?? 0),
                fn (Project $a, Project $b): int => $a->tanggal_selesai <=> $b->tanggal_selesai,
            ])
            ->map(fn (Project $p): array => $this->ringkas($p))
            ->all());
    }

    /**
     * @return array<string, mixed>
     */
    public function ringkas(Project $p): array
    {
        return [
            'id' => $p->kode(),
            'nama' => $p->nama,
            'ruas' => $p->ruas_jalan,
            'instansi' => Instansi::label($p->instansi),
            'jenis' => $p->jenisLabel(),
            'kelurahan' => $p->kelurahan,
            'kelurahanIds' => Kelurahan::idDariNama($p->kelurahan),
            'status' => match ($p->status_pelaksanaan) {
                'SEDANG_BERJALAN' => 'berjalan',
                'SELESAI' => 'selesai',
                default => 'segera',
            },
            'berjalan' => $p->status_pelaksanaan === 'SEDANG_BERJALAN',
            'mulai' => $p->tanggal_mulai,
            'selesai' => $p->tanggal_selesai,
            'progres' => $p->progres,
            'dampak' => $p->dampak_akses,
            'dampakLabel' => $p->dampakLabel(),
            'dampakKeterangan' => $p->dampak_keterangan,
            'koridor' => $p->koridor,
        ];
    }
}
