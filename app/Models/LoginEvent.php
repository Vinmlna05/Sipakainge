<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string $email
 * @property string|null $role
 * @property string|null $instansi
 * @property string $status
 * @property string $metode
 * @property array{browser?: string, os?: string, tipe?: string}|null $ua
 * @property string|null $ua_hash
 * @property string|null $ip_masked
 * @property Carbon $created_at
 */
#[Fillable([
    'user_id',
    'email',
    'role',
    'instansi',
    'status',
    'metode',
    'ua',
    'ua_hash',
    'ip_masked',
    'created_at',
])]
class LoginEvent extends Model
{
    public $timestamps = false;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'ua' => 'array',
            'created_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
