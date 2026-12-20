<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Satu pasangan proyek hanya punya satu konflik. Fakta (tipe, jarak, waktu)
 * ditulis detektor; kolom lain mencatat koordinasi antarinstansi.
 *
 * @property int $id
 * @property int $project_a_id
 * @property int $project_b_id
 * @property string $tipe
 * @property string $tingkat
 * @property int $jarak_m
 * @property string $ringkasan_waktu
 * @property array{0: float, 1: float} $pusat
 * @property string $status
 * @property int|null $opsi_dipilih
 * @property string|null $diajukan_oleh
 * @property Carbon|null $diajukan_pada
 * @property list<array<string, mixed>>|null $jadwal_disepakati
 * @property array<string, array<string, string>>|null $jadwal_diterapkan
 * @property array<string, array{sikap: string, catatan: string|null, waktu: string}>|null $pendapat Per instansi.
 * @property array<string, mixed>|null $jalan_tengah Usulan AI dari pendapat kedua pihak.
 * @property Carbon $detected_at
 * @property Carbon|null $resolved_at
 * @property-read Project $projectA
 * @property-read Project $projectB
 * @property-read Collection<int, ConflictReview> $reviews
 */
#[Fillable([
    'project_a_id',
    'project_b_id',
    'tipe',
    'tingkat',
    'jarak_m',
    'ringkasan_waktu',
    'pusat',
    'status',
    'opsi_dipilih',
    'diajukan_oleh',
    'diajukan_pada',
    'jadwal_disepakati',
    'jadwal_diterapkan',
    'pendapat',
    'jalan_tengah',
    'detected_at',
    'resolved_at',
])]
class Conflict extends Model
{
    /** Jenis konflik yang mengunci izin (PRD 5.3). */
    public const TIPE_PENGUNCI_IZIN = ['LOKASI_JADWAL', 'GALI_TUTUP_GALI'];

    public const STATUS_BELUM_SEPAKAT = ['BARU', 'DALAM_KOORDINASI'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'jarak_m' => 'integer',
            'pusat' => 'array',
            'opsi_dipilih' => 'integer',
            'diajukan_pada' => 'datetime',
            'jadwal_disepakati' => 'array',
            'jadwal_diterapkan' => 'array',
            'pendapat' => 'array',
            'jalan_tengah' => 'array',
            'detected_at' => 'datetime',
            'resolved_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function projectA(): BelongsTo
    {
        return $this->belongsTo(Project::class, 'project_a_id');
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function projectB(): BelongsTo
    {
        return $this->belongsTo(Project::class, 'project_b_id');
    }

    /**
     * @return HasMany<ConflictReview, $this>
     */
    public function reviews(): HasMany
    {
        return $this->hasMany(ConflictReview::class);
    }

    public function kode(): string
    {
        return 'S'.$this->project_a_id.'__S'.$this->project_b_id;
    }

    public static function denganKode(string $kode): ?self
    {
        [$a, $b] = [...explode('__', $kode, 2), ''];
        $idA = Project::idDariKode($a);
        $idB = Project::idDariKode($b);

        return $idA === null || $idB === null
            ? null
            : self::query()->where('project_a_id', $idA)->where('project_b_id', $idB)->first();
    }

    /**
     * @return list<string>
     */
    public function pihak(): array
    {
        return array_values(array_unique([$this->projectA->instansi, $this->projectB->instansi]));
    }

    public function selesai(): bool
    {
        return $this->status === 'TERSELESAIKAN';
    }

    public function melibatkan(Project $project): bool
    {
        return $this->project_a_id === $project->id || $this->project_b_id === $project->id;
    }

    public function dimintaPenyesuaian(): bool
    {
        return $this->reviews->contains('status', 'MINTA_PENYESUAIAN');
    }

    /** Pengajuan baru hanya bisa dibuat selama tidak ada usulan yang menunggu jawaban. */
    public function bisaDiajukan(): bool
    {
        return $this->status === 'BARU'
            || ($this->status === 'DALAM_KOORDINASI' && $this->dimintaPenyesuaian());
    }

    /**
     * Posisi tiap pihak: pendapat, usulan, dan permintaan perubahannya.
     * Pihak yang belum menyampaikan apa pun tidak tercantum.
     *
     * @return array<string, array{sikap: string|null, catatan: string|null, mengusulkanOpsi: int|null, mintaPerubahan: string|null}>
     */
    public function suara(): array
    {
        $suara = [];

        foreach ($this->pihak() as $instansi) {
            $pendapat = $this->pendapat[$instansi] ?? null;
            $satu = [
                'sikap' => $pendapat['sikap'] ?? null,
                'catatan' => $pendapat['catatan'] ?? null,
                'mengusulkanOpsi' => $this->diajukan_oleh === $instansi ? $this->opsi_dipilih : null,
                'mintaPerubahan' => $this->reviews
                    ->where('status', 'MINTA_PENYESUAIAN')
                    ->firstWhere('instansi', $instansi)?->alasan,
            ];

            if (array_filter($satu, fn (mixed $isi): bool => $isi !== null) !== []) {
                $suara[$instansi] = $satu;
            }
        }

        return $suara;
    }

    /** Dua pihak berbeda, dan paling sedikit satu belum setuju penuh. */
    public function buntu(): bool
    {
        return count($this->pihak()) > 1 && collect($this->suara())->contains(
            fn (array $s): bool => $s['mintaPerubahan'] !== null || ! in_array($s['sikap'], [null, 'MENDUKUNG'], true),
        );
    }

    /**
     * Langkah berikutnya per instansi: USULKAN, JAWAB, atau TERAPKAN.
     * Instansi yang sedang menunggu pihak lain tidak tercantum.
     *
     * @return array<string, string>
     */
    public function tugas(): array
    {
        if ($this->bisaDiajukan()) {
            return array_fill_keys($this->pihak(), 'USULKAN');
        }

        if ($this->status === 'DALAM_KOORDINASI') {
            $sepakat = $this->reviews->where('status', 'SEPAKAT')->pluck('instansi')->all();

            return array_fill_keys(
                array_diff($this->pihak(), $sepakat, [$this->diajukan_oleh]),
                'JAWAB',
            );
        }

        if ($this->status !== 'DISEPAKATI' || $this->opsi_dipilih !== 2) {
            return [];
        }

        $tugas = [];

        foreach ($this->pihak() as $instansi) {
            if (in_array(false, array_column($this->jadwalUntuk($instansi), 'diterapkan'), true)) {
                $tugas[$instansi] = 'TERAPKAN';
            }
        }

        return $tugas;
    }

    /**
     * Jadwal sepakat untuk proyek instansi ini. Satu instansi bisa memiliki kedua
     * proyek, jadi proyeknya dicari lewat `projectId`, bukan lewat instansi saja.
     *
     * @return list<array{proyek: Project, mulai: string, selesai: string, diterapkan: bool}>
     */
    public function jadwalUntuk(string $instansi): array
    {
        $hasil = [];

        foreach ($this->jadwal_disepakati ?? [] as $jadwal) {
            $proyek = collect([$this->projectA, $this->projectB])->first(
                fn (Project $p): bool => $p->instansi === $instansi
                    && (isset($jadwal['projectId'])
                        ? $p->kode() === $jadwal['projectId']
                        : $p->instansi === $jadwal['instansi']),
            );

            if ($proyek !== null) {
                $hasil[] = [
                    'proyek' => $proyek,
                    'mulai' => (string) $jadwal['mulai'],
                    'selesai' => (string) $jadwal['selesai'],
                    'diterapkan' => $jadwal['mulai'] === $proyek->tanggal_mulai && $jadwal['selesai'] === $proyek->tanggal_selesai,
                ];
            }
        }

        return $hasil;
    }

    public function mengunciIzin(): bool
    {
        return in_array($this->tipe, self::TIPE_PENGUNCI_IZIN, true)
            && in_array($this->status, self::STATUS_BELUM_SEPAKAT, true);
    }

    /**
     * @param  Builder<Conflict>  $query
     */
    public function scopeMelibatkanProyek(Builder $query, int $projectId): void
    {
        $query->where(fn (Builder $q) => $q
            ->where('project_a_id', $projectId)
            ->orWhere('project_b_id', $projectId));
    }
}
