<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Tanggapan satu instansi atas usulan koordinasi sebuah konflik.
 *
 * @property int $id
 * @property int $conflict_id
 * @property string $instansi
 * @property string $status
 * @property string|null $alasan
 * @property int|null $user_id
 * @property Carbon|null $ditanggapi_pada
 */
#[Fillable(['conflict_id', 'instansi', 'status', 'alasan', 'user_id', 'ditanggapi_pada'])]
class ConflictReview extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['ditanggapi_pada' => 'datetime'];
    }
}
