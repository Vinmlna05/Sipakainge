<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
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
 */
#[Fillable(['to_instansi', 'tipe', 'pesan', 'conflict_id', 'project_id'])]
class AgencyNotification extends Model
{
    public const UPDATED_AT = null;

    /**
     * @return BelongsToMany<User, $this>
     */
    public function readers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'notification_reads');
    }
}
