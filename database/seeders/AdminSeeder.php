<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    /**
     * Seed the default admin account.
     */
    public function run(): void
    {
        User::query()->updateOrCreate(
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
