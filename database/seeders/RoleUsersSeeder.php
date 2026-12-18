<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\LoginEvent;
use App\Models\RoleAudit;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

class RoleUsersSeeder extends Seeder
{
   
    public function run(): void
    {
        $now = CarbonImmutable::now('Asia/Makassar');

        $accounts = [
            [
                'name' => 'Hafzi',
                'email' => 'superadmin@gmail.com',
                'role' => UserRole::SUPER_ADMIN,
                'is_active' => true,
                'last_login_at' => $now->subHours(2),
            ],
            [
                'name' => 'Shaqil',
                'email' => 'pu@gmail.com',
                'role' => UserRole::DINAS_PU,
                'is_active' => true,
                'last_login_at' => $now->subHours(4),
            ],
            [
                'name' => 'Faiz',
                'email' => 'pdam@gmail.com',
                'role' => UserRole::PDAM,
                'is_active' => true,
                'last_login_at' => $now->subHours(1),
            ],
            [
                'name' => 'alvin',
                'email' => 'pln@gmail.com',
                'role' => UserRole::PLN,
                'is_active' => true,
                'last_login_at' => $now->subHours(6),
            ],
            [
                'name' => 'Arya',
                'email' => 'isp@gmail.com',
                'role' => UserRole::ISP,
                'is_active' => true,
                'last_login_at' => $now->subMinutes(35),
            ],
            [
                'name' => 'Gilang',
                'email' => 'pdam2@sipakainge.id',
                'role' => UserRole::PDAM,
                'is_active' => true,
                'last_login_at' => $now->subDays(2),
            ],
            [
                'name' => 'Fajar ',
                'email' => 'isp2@sipakainge.id',
                'role' => UserRole::ISP,
                'is_active' => true,
                'last_login_at' => $now->subDays(3),
            ],
            [
                'name' => 'hallo',
                'email' => 'nonaktif@gmail.com',
                'role' => UserRole::DINAS_PU,
                'is_active' => false,
                'last_login_at' => $now->subDays(12),
            ],
        ];

        $seededUsers = [];

        foreach ($accounts as $account) {
            /** @var UserRole $role */
            $role = $account['role'];

            $user = User::query()->updateOrCreate(
                ['email' => $account['email']],
                [
                    'name' => $account['name'],
                    'password' => '12345678',
                    'role' => $role->value,
                    'instansi' => $role->instansi(),
                    'is_active' => $account['is_active'],
                    'last_login_at' => $account['last_login_at'],
                    'email_verified_at' => now(),
                ],
            );

            $seededUsers[$account['email']] = $user;
        }

        $admin = User::query()->where('email', 'alvin@gmail.com')->first();
        if ($admin && ! $admin->last_login_at) {
            $admin->forceFill(['last_login_at' => $now->subMinutes(15)])->save();
        }

        if (LoginEvent::query()->count() === 0) {
            $events = [
                ['email' => 'alvin@gmail.com', 'role' => 'ADMIN_PEMKOT', 'instansi' => 'PEMKOT', 'status' => 'BERHASIL', 'ip' => '114.122.xx.xx', 'browser' => 'Chrome 131', 'os' => 'Windows 11', 'tipe' => 'Desktop', 'hoursAgo' => 1],
                ['email' => 'isp@gmail.com', 'role' => 'ISP', 'instansi' => 'ISP', 'status' => 'BERHASIL', 'ip' => '103.47.xx.xx', 'browser' => 'Edge 131', 'os' => 'Windows 11', 'tipe' => 'Desktop', 'hoursAgo' => 2],
                ['email' => 'pdam@gmail.com', 'role' => 'PDAM', 'instansi' => 'PDAM', 'status' => 'BERHASIL', 'ip' => '182.2.xx.xx', 'browser' => 'Safari 18', 'os' => 'macOS', 'tipe' => 'Desktop', 'hoursAgo' => 3],
                ['email' => 'pu@gmail.com', 'role' => 'DINAS_PU', 'instansi' => 'DINAS_PU', 'status' => 'BERHASIL', 'ip' => '36.84.xx.xx', 'browser' => 'Chrome 131', 'os' => 'Android', 'tipe' => 'Mobile', 'hoursAgo' => 5],
                ['email' => 'pln@gmail.com', 'role' => 'PLN', 'instansi' => 'PLN', 'status' => 'BERHASIL', 'ip' => '114.125.xx.xx', 'browser' => 'Firefox 133', 'os' => 'Windows 11', 'tipe' => 'Desktop', 'hoursAgo' => 8],
                ['email' => 'nonaktif@gmail.com', 'role' => 'DINAS_PU', 'instansi' => 'DINAS_PU', 'status' => 'GAGAL', 'ip' => '103.10.xx.xx', 'browser' => 'Chrome 131', 'os' => 'Windows 10', 'tipe' => 'Desktop', 'hoursAgo' => 14],
                ['email' => 'superadmin@gmail.com', 'role' => 'SUPER_ADMIN', 'instansi' => null, 'status' => 'BERHASIL', 'ip' => '114.122.xx.xx', 'browser' => 'Chrome 131', 'os' => 'Windows 11', 'tipe' => 'Desktop', 'hoursAgo' => 26],
                ['email' => 'pdam2@sipakainge.id', 'role' => 'PDAM', 'instansi' => 'PDAM', 'status' => 'BERHASIL', 'ip' => '180.244.xx.xx', 'browser' => 'Safari 18', 'os' => 'iOS', 'tipe' => 'Mobile', 'hoursAgo' => 48],
                ['email' => 'isp2@sipakainge.id', 'role' => 'ISP', 'instansi' => 'ISP', 'status' => 'BERHASIL', 'ip' => '118.96.xx.xx', 'browser' => 'Chrome 130', 'os' => 'Linux', 'tipe' => 'Desktop', 'hoursAgo' => 72],
            ];

            foreach ($events as $item) {
                $userModel = $seededUsers[$item['email']] ?? $admin;
                $uaString = $item['browser'].'|'.$item['os'].'|'.$item['tipe'];

                LoginEvent::query()->create([
                    'user_id' => $userModel?->id,
                    'email' => $item['email'],
                    'role' => $item['role'],
                    'instansi' => $item['instansi'],
                    'status' => $item['status'],
                    'metode' => 'EMAIL',
                    'ua' => [
                        'browser' => $item['browser'],
                        'os' => $item['os'],
                        'tipe' => $item['tipe'],
                    ],
                    'ua_hash' => hash('sha256', $uaString),
                    'ip_masked' => $item['ip'],
                    'created_at' => $now->subHours($item['hoursAgo']),
                ]);
            }
        }

        $superAdmin = $seededUsers['superadmin@gmail.com'] ?? null;
        $inactiveUser = $seededUsers['nonaktif@gmail.com'] ?? null;

        if ($superAdmin && $inactiveUser && RoleAudit::query()->count() === 0) {
            RoleAudit::query()->create([
                'oleh_user_id' => $superAdmin->id,
                'target_user_id' => $inactiveUser->id,
                'field' => 'aktif',
                'dari' => 'Aktif',
                'ke' => 'Nonaktif',
                'created_at' => $now->subDays(4),
            ]);
        }
    }
}
