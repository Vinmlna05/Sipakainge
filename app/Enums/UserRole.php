<?php

namespace App\Enums;

enum UserRole: string
{
    case SUPER_ADMIN = 'SUPER_ADMIN';
    case ADMIN_PEMKOT = 'ADMIN_PEMKOT';
    case DINAS_PU = 'DINAS_PU';
    case PDAM = 'PDAM';
    case PLN = 'PLN';
    case ISP = 'ISP';

    public function label(): string
    {
        return match ($this) {
            self::SUPER_ADMIN => 'Super Admin',
            self::ADMIN_PEMKOT => 'Admin Pemkot / Kominfo',
            self::DINAS_PU => 'Dinas PU',
            self::PDAM => 'PDAM',
            self::PLN => 'PLN',
            self::ISP => 'ISP',
        };
    }

    public function shortLabel(): string
    {
        return match ($this) {
            self::SUPER_ADMIN => 'Super Admin',
            self::ADMIN_PEMKOT => 'Admin Pemkot',
            self::DINAS_PU => 'Dinas PU',
            self::PDAM => 'PDAM',
            self::PLN => 'PLN',
            self::ISP => 'ISP',
        };
    }

    public function instansi(): ?string
    {
        return match ($this) {
            self::SUPER_ADMIN => null,
            self::ADMIN_PEMKOT => 'PEMKOT',
            self::DINAS_PU => 'DINAS_PU',
            self::PDAM => 'PDAM',
            self::PLN => 'PLN',
            self::ISP => 'ISP',
        };
    }

    public function homeRouteName(): string
    {
        return match ($this) {
            self::SUPER_ADMIN => 'superadmin',
            default => 'dashboard',
        };
    }

    public function isOperational(): bool
    {
        return $this !== self::SUPER_ADMIN;
    }

    public function description(): string
    {
        return match ($this) {
            self::SUPER_ADMIN => 'Mengatur akun petugas. Tidak melihat data proyek.',
            self::ADMIN_PEMKOT => 'Melihat semua proyek dan memeriksa izin.',
            self::DINAS_PU => 'Mengerjakan jalan dan drainase. Memberi pendapat teknis soal galian.',
            self::PDAM => 'Mengerjakan pipa air bersih.',
            self::PLN => 'Mengerjakan kabel, tiang, dan gardu listrik.',
            self::ISP => 'Mengerjakan kabel internet.',
        };
    }

    /**
     * @return list<array{value: string, label: string, instansi: string|null, description: string}>
     */
    public static function metadata(): array
    {
        return array_map(fn (self $role): array => [
            'value' => $role->value,
            'label' => $role->label(),
            'instansi' => $role->instansi(),
            'description' => $role->description(),
        ], self::cases());
    }
}
