<?php

namespace App\Models;

use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string $role
 * @property string|null $instansi
 * @property bool $is_active
 * @property Carbon|null $last_login_at
 * @property int|null $created_by
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'role', 'instansi', 'is_active', 'last_login_at', 'created_by'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'last_login_at' => 'datetime',
        ];
    }

    public function roleEnum(): UserRole
    {
        return UserRole::tryFrom($this->role ?? '') ?? UserRole::ADMIN_PEMKOT;
    }

    public function homeRouteName(): string
    {
        return $this->roleEnum()->homeRouteName();
    }

    /** Cabut sesi dan "ingat saya" di semua perangkat, kecuali sesi yang disebut. */
    public function keluarkanPerangkat(?string $kecualiSesi = null): void
    {
        $this->forceFill(['remember_token' => Str::random(60)])->save();

        DB::table('sessions')
            ->where('user_id', $this->id)
            ->when($kecualiSesi !== null, fn ($q) => $q->where('id', '!=', $kecualiSesi))
            ->delete();
    }

    /**
     * Kunci lalu hitung Super Admin aktif, dipakai di dalam transaksi supaya dua
     * perubahan bersamaan tidak menghabiskan semuanya.
     */
    public static function jumlahSuperAdminAktif(): int
    {
        return self::query()
            ->where('role', UserRole::SUPER_ADMIN->value)
            ->where('is_active', true)
            ->lockForUpdate()
            ->count();
    }

    public function isSuperAdmin(): bool
    {
        return $this->roleEnum() === UserRole::SUPER_ADMIN;
    }

    public function isAdminPemkot(): bool
    {
        return $this->roleEnum() === UserRole::ADMIN_PEMKOT;
    }

    /**
     * @param  list<string>  $roles
     */
    public function hasAnyRole(array $roles): bool
    {
        return in_array($this->roleEnum()->value, $roles, true);
    }

    /**
     * @return HasMany<LoginEvent, $this>
     */
    public function loginEvents(): HasMany
    {
        return $this->hasMany(LoginEvent::class);
    }
}
