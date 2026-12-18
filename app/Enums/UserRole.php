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
            self::SUPER_ADMIN => 'Mengelola pengguna, menetapkan peran, dan memantau riwayat aktivitas login tanpa akses ke data proyek.',
            self::ADMIN_PEMKOT => 'Koordinator lintas instansi, memantau seluruh proyek/konflik kota, dan memvalidasi status izin.',
            self::DINAS_PU => 'Pengelola proyek jalan & drainase, penjaga jendela pengaspalan 90 hari, dan pemberi tinjauan teknis.',
            self::PDAM => 'Pengelola jaringan pipa air bersih dan koordinasi galian utilitas di sekitar koridor pipa.',
            self::PLN => 'Pengelola jaringan kabel listrik serta pemantau keselamatan galian di sekitar jalur kelistrikan.',
            self::ISP => 'Pengelola jaringan fiber optik dan pencari peluang galian bersama (dig once).',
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
