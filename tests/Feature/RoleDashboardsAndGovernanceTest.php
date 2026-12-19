<?php

use App\Enums\UserRole;
use App\Models\Conflict;
use App\Models\LoginEvent;
use App\Models\Project;
use App\Models\RoleAudit;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

test('all 6 seeded role accounts authenticate via email and route to their proper dashboard', function () {
    $this->seed(DatabaseSeeder::class);

    $operationalCases = [
        ['email' => 'alvin@gmail.com', 'role' => 'ADMIN_PEMKOT', 'isAdmin' => true],
        ['email' => 'pu@gmail.com', 'role' => 'DINAS_PU', 'isAdmin' => false],
        ['email' => 'pdam@gmail.com', 'role' => 'PDAM', 'isAdmin' => false],
        ['email' => 'pln@gmail.com', 'role' => 'PLN', 'isAdmin' => false],
        ['email' => 'isp@gmail.com', 'role' => 'ISP', 'isAdmin' => false],
    ];

    foreach ($operationalCases as $case) {
        $response = $this->post(route('login.store'), [
            'email' => $case['email'],
            'password' => '12345678',
        ]);

        $response->assertRedirect(route('dashboard', absolute: false));

        $this->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('role', $case['role'])
                ->where('isAdmin', $case['isAdmin'])
            );

        $this->post(route('logout'));
        $this->assertGuest();
    }

    $superResponse = $this->post(route('login.store'), [
        'email' => 'superadmin@gmail.com',
        'password' => '12345678',
    ]);

    $superResponse->assertRedirect(route('superadmin', absolute: false));

    $this->get(route('superadmin'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('superadmin/dashboard')
            ->has('stats')
            ->has('users')
            ->has('loginEvents')
            ->missing('projects')
            ->missing('conflicts')
        );
});

test('non-admin operational roles only receive occupied zone metadata for other agencies', function () {
    $this->seed(DatabaseSeeder::class);
    $pdam = User::query()->where('email', 'pdam@gmail.com')->firstOrFail();

    $this->actingAs($pdam)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(function (Assert $page) {
            $projects = $page->toArray()['props']['projects'];
            $otherProjects = array_filter($projects, fn (array $p) => $p['instansi'] !== 'PDAM');
            $ownProjects = array_filter($projects, fn (array $p) => $p['instansi'] === 'PDAM');

            expect($ownProjects)->not->toBeEmpty();
            foreach ($ownProjects as $own) {
                expect($own['isZoneOnly'])->toBeFalse();
            }
            foreach ($otherProjects as $other) {
                expect($other['isZoneOnly'])->toBeTrue();
                expect($other['statusIzin'])->toBeNull();
                expect($other['progres'])->toBeNull();
            }
        });
});

test('role separation blocks super admin from operational dashboard and operational roles from superadmin', function () {
    $superAdmin = User::factory()->superAdmin()->create();
    $dinasPu = User::factory()->dinasPu()->create();

    $this->actingAs($superAdmin)
        ->get(route('dashboard'))
        ->assertForbidden();

    $this->actingAs($dinasPu)
        ->get(route('superadmin'))
        ->assertForbidden();

    $this->actingAs($dinasPu)
        ->post(route('superadmin.users.store'), [
            'name' => 'Test',
            'email' => 'unauthorized@sipakainge.id',
            'role' => UserRole::PDAM->value,
            'password' => '12345678',
        ])
        ->assertForbidden();
});

test('inactive accounts cannot authenticate and login attempts are recorded with masked IP', function () {
    $this->seed(DatabaseSeeder::class);

    $response = $this->post(route('login.store'), [
        'email' => 'nonaktif@gmail.com',
        'password' => '12345678',
    ]);

    $response->assertSessionHasErrors([
        'email' => 'Akun Anda berstatus nonaktif. Hubungi Super Admin.',
    ]);
    $this->assertGuest();

    $event = LoginEvent::query()
        ->where('email', 'nonaktif@gmail.com')
        ->latest('id')
        ->first();

    expect($event)->not->toBeNull();
    expect($event->status)->toBe('GAGAL');
    expect($event->ip_masked)->toContain('xx.xx');
});

test('super admin can update user role with audit trail and cannot deactivate self', function () {
    $superAdmin = User::factory()->superAdmin()->create();
    $target = User::factory()->pdam()->create();

    $this->actingAs($superAdmin)
        ->patch(route('superadmin.users.update', $target), [
            'role' => UserRole::ISP->value,
            'is_active' => true,
        ])
        ->assertRedirect();

    $target->refresh();
    expect($target->role)->toBe(UserRole::ISP->value);
    expect($target->instansi)->toBe('ISP');

    $audit = RoleAudit::query()->where('target_user_id', $target->id)->latest('id')->first();
    expect($audit)->not->toBeNull();
    expect($audit->dari)->toBe('PDAM');
    expect($audit->ke)->toBe('ISP');

    $selfAttempt = $this->actingAs($superAdmin)
        ->patch(route('superadmin.users.update', $superAdmin), [
            'role' => UserRole::SUPER_ADMIN->value,
            'is_active' => false,
        ]);

    $selfAttempt->assertSessionHasErrors('role');
    expect($superAdmin->fresh()->is_active)->toBeTrue();
});

test('waktu login tampil dalam WITA, bukan maju delapan jam', function () {
    $this->travelTo(CarbonImmutable::parse('2026-12-19 13:43:00', 'UTC'));
    $superAdmin = User::factory()->withRole(UserRole::SUPER_ADMIN)->create(['password' => 'rahasia-uji']);

    $this->post(route('login.store'), ['email' => $superAdmin->email, 'password' => 'rahasia-uji']);

    $this->get(route('superadmin.aktivitas'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('loginEvents.0.timeFormatted', '19 Des 2026, 21:43 WITA'));
});

test('super admin melihat konflik jadwal tanpa data proyek lainnya', function () {
    $this->seed(DatabaseSeeder::class);
    $isp = User::query()->where('email', 'isp@gmail.com')->firstOrFail();
    Project::query()->whereKey(4)->update(['created_by' => $isp->id, 'pic_nama' => 'PIC Rahasia', 'nama' => 'Nama Rahasia']);

    $this->actingAs(User::query()->where('email', 'superadmin@gmail.com')->firstOrFail())
        ->get(route('superadmin'))
        ->assertOk()
        ->assertDontSee('PIC Rahasia')
        ->assertDontSee('Nama Rahasia')
        ->assertInertia(function (Assert $page) use ($isp) {
            $bentrok = collect($page->toArray()['props']['bentrok']);

            expect($bentrok)->toHaveCount(Conflict::query()->where('status', '!=', 'TERSELESAIKAN')->count())
                ->and($bentrok->flatMap(fn (array $k) => $k['pihak'])->pluck('akun'))->toContain($isp->name)
                ->and(array_keys($bentrok->first()))->toBe(['id', 'ruasJalan', 'tipe', 'status', 'ringkasanWaktu', 'pihak']);
        });
});

test('super admin membuka rincian konflik tanpa kontak PIC dan tanpa memanggil Gemini', function () {
    $this->seed(DatabaseSeeder::class);
    Http::fake();
    Project::query()->whereKey(1)->update(['pic_nama' => 'PIC Rahasia', 'pic_kontak' => '0812-RAHASIA']);

    $this->actingAs(User::query()->where('email', 'superadmin@gmail.com')->firstOrFail())
        ->get(route('superadmin.konflik', 'S1__S2'))
        ->assertOk()
        ->assertDontSee('PIC Rahasia')
        ->assertDontSee('0812-RAHASIA')
        ->assertInertia(fn (Assert $page) => $page
            ->component('superadmin/konflik')
            ->where('conflict.projectA.nama', Project::query()->findOrFail(1)->nama)
            ->has('conflict.projectA.caraKerja.0.nilai')
            ->has('reviews', 2)
            ->where('recommendation', null));
    Http::assertNothingSent();

    $this->get(route('superadmin.konflik', 'S98__S99'))->assertNotFound();
    $this->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1])->assertForbidden();
    $this->actingAs(User::query()->where('email', 'pdam@gmail.com')->firstOrFail())
        ->get(route('superadmin.konflik', 'S1__S2'))
        ->assertForbidden();
});
