<?php

namespace App\Models;

use App\Support\JenisPekerjaan;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Tanggal sengaja tidak di-cast: aturan konflik membandingkan tanggal kalender
 * sebagai string `Y-m-d`.
 *
 * @property int $id
 * @property string $nama
 * @property string $instansi
 * @property string $jenis_pekerjaan
 * @property string $ruas_jalan
 * @property list<string> $kelurahan
 * @property string $pic_nama
 * @property string $pic_kontak
 * @property string $tanggal_mulai
 * @property string $tanggal_selesai
 * @property list<array{0: float|int, 1: float|int}> $koridor
 * @property array<string, string|float|int>|null $cara_kerja
 * @property list<string>|null $dokumen
 * @property string $status_izin
 * @property string|null $catatan_admin
 * @property string $status_pelaksanaan
 * @property int $progres
 * @property string $dampak_akses
 * @property string|null $dampak_keterangan
 * @property int|null $created_by
 * @property-read User|null $pembuat
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'nama',
    'instansi',
    'jenis_pekerjaan',
    'ruas_jalan',
    'kelurahan',
    'pic_nama',
    'pic_kontak',
    'tanggal_mulai',
    'tanggal_selesai',
    'koridor',
    'cara_kerja',
    'dokumen',
    'status_izin',
    'catatan_admin',
    'status_pelaksanaan',
    'progres',
    'dampak_akses',
    'dampak_keterangan',
    'created_by',
])]
class Project extends Model
{
    /** Pekerjaan selesai masih tampil ke warga selama ini. */
    public const HARI_BARU_SELESAI = 14;

    public const DAMPAK_LABEL = [
        'TIDAK_ADA' => 'Tidak ada gangguan',
        'PENYEMPITAN_LAJUR' => 'Penyempitan lajur',
        'PENUTUPAN_SEBAGIAN' => 'Penutupan sebagian',
        'PENUTUPAN_TOTAL' => 'Penutupan total',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'kelurahan' => 'array',
            'koridor' => 'array',
            'cara_kerja' => 'array',
            'dokumen' => 'array',
            'progres' => 'integer',
        ];
    }

    /**
     * Akun yang mendaftarkan proyek, kosong untuk data contoh.
     *
     * @return BelongsTo<User, $this>
     */
    public function pembuat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** Kode yang dilihat pengguna dan dipakai di URL, misalnya `S9`. */
    public function kode(): string
    {
        return 'S'.$this->id;
    }

    public static function idDariKode(string $kode): ?int
    {
        return preg_match('/^S([1-9]\d{0,9})$/', $kode, $cocok) === 1 ? (int) $cocok[1] : null;
    }

    public function jenisLabel(): string
    {
        return JenisPekerjaan::label($this->jenis_pekerjaan);
    }

    public function dampakLabel(): string
    {
        return self::DAMPAK_LABEL[$this->dampak_akses] ?? 'Tidak ada gangguan';
    }

    /**
     * Satu-satunya syarat proyek boleh dilihat warga (PRD 5.3).
     *
     * @param  Builder<Project>  $query
     */
    public function scopeVisibleToPublic(Builder $query): void
    {
        $batas = CarbonImmutable::now('Asia/Makassar')
            ->subDays(self::HARI_BARU_SELESAI)
            ->format('Y-m-d');

        $query->where('status_izin', 'BERIZIN')
            ->where(fn (Builder $q) => $q
                ->where('status_pelaksanaan', '!=', 'SELESAI')
                ->orWhere('tanggal_selesai', '>=', $batas));
    }
}
