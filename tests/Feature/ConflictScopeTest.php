<?php

use App\Enums\UserRole;
use App\Models\User;
use Database\Seeders\ProjectSeeder;
use Illuminate\Support\Facades\Http;

beforeEach(fn () => $this->seed(ProjectSeeder::class));

test('instansi tidak bisa membuat ulang rekomendasi untuk konflik pihak lain', function () {
    Http::fake();
    config(['services.sumopod.key' => null]);

    // S1__S2 melibatkan PDAM dan Dinas PU.
    $this->actingAs(User::factory()->withRole(UserRole::PLN)->create())
        ->post(route('rekomendasi.buat-ulang', 'S1__S2'))
        ->assertForbidden();

    foreach ([UserRole::PDAM, UserRole::ADMIN_PEMKOT] as $role) {
        $this->actingAs(User::factory()->withRole($role)->create())
            ->post(route('rekomendasi.buat-ulang', 'S1__S2'))
            ->assertRedirect();
    }

    Http::assertNothingSent();
});
