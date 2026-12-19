<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Carbon;

/**
 * Notifikasi untuk satu instansi; status terbaca dicatat per pengguna.
 *
 * @property int $id
 * @property string $to_instansi
 * @property string $tipe
 * @property string $pesan
 * @property int|null $conflict_id
 * @property int|null $project_id
 * @property Carbon $created_at
 * @property-read Conflict|null $conflict
 */
#[Fillable(['to_instansi', 'tipe', 'pesan', 'conflict_id', 'project_id'])]
class AgencyNotification extends Model
{
    public const UPDATED_AT = null;

    /**
     * @return BelongsTo<Conflict, $this>
     */
    public function conflict(): BelongsTo
    {
        return $this->belongsTo(Conflict::class);
    }

    /** Halaman tempat pemberitahuan ini ditindaklanjuti. */
    public function tautan(): ?string
    {
        if ($this->conflict !== null) {
            return route('rekomendasi.show', $this->conflict->kode(), false);
        }

        return $this->project_id === null ? null : route('proyek.show', 'S'.$this->project_id, false);
    }

    /**
     * @return BelongsToMany<User, $this>
     */
    public function readers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'notification_reads');
    }
}
