<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    /**
     * Akun Admin awal. Akun yang sudah ada tidak disentuh, supaya sandi yang sudah diganti tidak kembali.
     */
    public function run(): void
    {
        User::query()->firstOrCreate(
            ['email' => 'alvin@gmail.com'],
            [
                'name' => 'Alvin',
                'password' => '12345678',
                'role' => 'ADMIN_PEMKOT',
                'instansi' => 'PEMKOT',
                'is_active' => true,
                'email_verified_at' => now(),
            ],
        );
    }
}
