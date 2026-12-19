<?php

use App\Enums\UserRole;
use App\Models\Project;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\ProjectSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(fn () => $this->seed(ProjectSeeder::class));

function projectFormPayload(array $overrides = []): array
{
    $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();

    return array_replace([
        'nama' => 'Uji fiber optik koridor A',
        'instansi' => 'ISP',
        'jenisPekerjaan' => 'FIBER_OPTIK',
        'ruasJalan' => 'Jl. Aroepala',
        'kelurahan' => ['Gunung Sari'],
        'picNama' => 'Fajar Pratama',
        'picKontak' => '0812-4100-2204',
        'tanggalMulai' => $today->addDays(8)->format('Y-m-d'),
        'tanggalSelesai' => $today->addDays(18)->format('Y-m-d'),
        'dampakAkses' => 'PENYEMPITAN_LAJUR',
        'dampakKeterangan' => 'Satu lajur ditutup sementara.',
        'koridor' => [[119.4566, -5.17603], [119.4572, -5.1763]],
    ], $overrides);
}

test('create form renders for internal role with locked instansi', function () {
    $isp = User::factory()->isp()->create();

    $this->actingAs($isp)
        ->get(route('proyek.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('proyek/form')
            ->where('mode', 'create')
            ->where('instansi', 'ISP')
            ->where('instansiLocked', true)
            ->where('initial.instansi', 'ISP')
            ->where('initial.jenisPekerjaan', 'FIBER_OPTIK')
            ->has('kelurahanGroups', 15)
            ->has('ruasJalan', 14)
            ->has('jenisPerInstansi.PLN.GARDU_LISTRIK')
            ->missing('jenisPerInstansi.PLN.PIPA_AIR')
        );
});

test('edit form enforces ownership and lets admin edit any project', function () {
    $isp = User::factory()->isp()->create();
    $admin = User::factory()->create();

    $this->actingAs($isp)
        ->get(route('proyek.edit', ['id' => 'S1']))
        ->assertForbidden();

    $this->actingAs($isp)
        ->get(route('proyek.edit', ['id' => 'S4']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('proyek/form')
            ->where('mode', 'edit')
            ->where('instansiLocked', true)
            ->where('initial.id', 'S4')
            ->has('initial.koridor', 2)
        );

    $this->actingAs($admin)
        ->get(route('proyek.edit', ['id' => 'S6']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('proyek/form')
            ->where('mode', 'edit')
            ->where('instansiLocked', false)
            ->where('initial.id', 'S6')
        );

    $this->actingAs($isp)
        ->put(route('proyek.update', ['id' => 'S1']), projectFormPayload())
        ->assertForbidden();
});

test('isp stores conflicting project, gets report, then resolves by editing dates', function () {
    $isp = User::factory()->isp()->create();
    $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();

    $this->actingAs($isp)
        ->post(route('proyek.store'), projectFormPayload())
        ->assertRedirect(route('proyek.edit', ['id' => 'S9']))
        ->assertSessionHas('projectConflictReport');

    $this->get(route('proyek.edit', ['id' => 'S9']))
        ->assertOk()
        ->assertInertia(function (Assert $page) {
            $report = $page->toArray()['props']['conflictReport'];

            expect($report['mode'])->toBe('create');
            expect($report['savedProjectId'])->toBe('S9');
            expect($report['conflicts'])->toHaveCount(2);
            expect(array_column($report['conflicts'], 'tipe'))->each->toBe('LOKASI_JADWAL');
            expect($report['suggestions'])->toHaveCount(2);
        });

    $this->put(route('proyek.update', ['id' => 'S9']), projectFormPayload([
        'tanggalMulai' => $today->addDays(35)->format('Y-m-d'),
        'tanggalSelesai' => $today->addDays(45)->format('Y-m-d'),
    ]))
        ->assertRedirect(route('proyek.edit', ['id' => 'S9']))
        ->assertSessionHas('projectConflictReport');

    $this->get(route('proyek.edit', ['id' => 'S9']))
        ->assertOk()
        ->assertInertia(function (Assert $page) {
            $report = $page->toArray()['props']['conflictReport'];

            expect($report['mode'])->toBe('edit');
            expect($report['conflicts'])->toHaveCount(0);
            expect($report['resolvedConflictIds'])->toHaveCount(2);
            expect($page->toArray()['props']['initial']['tanggalMulai'])
                ->toBe(CarbonImmutable::now('Asia/Makassar')->startOfDay()->addDays(35)->format('Y-m-d'));
        });
});

test('store validation rejects invalid dates and empty corridor', function () {
    $isp = User::factory()->isp()->create();
    $payload = projectFormPayload([
        'tanggalSelesai' => '2020-01-01',
        'koridor' => [],
    ]);

    $this->actingAs($isp)
        ->from(route('proyek.create'))
        ->post(route('proyek.store'), $payload)
        ->assertRedirect(route('proyek.create'))
        ->assertSessionHasErrors(['tanggalSelesai', 'koridor']);
});

test('peta form memuat zona proyek lain tanpa data internal', function () {
    $this->actingAs(User::factory()->create(['role' => 'PDAM']));
    Project::query()->whereKey(2)->update(['status_pelaksanaan' => 'SELESAI', 'progres' => 100]);

    $this->get('/proyek/S1/edit')->assertOk()->assertInertia(function (Assert $page) {
        $zona = collect($page->toArray()['props']['zonaTerpakai']);

        expect($zona->pluck('id'))
            ->toContain('S3')
            ->not->toContain('S1')
            ->not->toContain('S2');
        $zona->each(fn (array $satu) => expect(array_keys($satu))->toBe([
            'id', 'instansi', 'ruasJalan', 'tanggalMulai', 'tanggalSelesai', 'koridor',
        ]));
    });
});

test('tanggal memakai nama bulan bahasa Indonesia', function () {
    expect(CarbonImmutable::parse('2026-12-19')->translatedFormat('d M Y'))->toBe('19 Des 2026');
});

test('jenis pekerjaan harus milik instansi akun, bukan instansi yang dikirim form', function () {
    $pln = User::factory()->withRole(UserRole::PLN)->create();

    $this->actingAs($pln)
        ->post(route('proyek.store'), projectFormPayload([
            'instansi' => 'PDAM',
            'jenisPekerjaan' => 'PIPA_AIR',
        ]))
        ->assertSessionHasErrors('jenisPekerjaan');

    $this->actingAs($pln)
        ->post(route('proyek.store'), projectFormPayload(['jenisPekerjaan' => 'GARDU_LISTRIK']))
        ->assertSessionHasNoErrors();

    expect(Project::query()->latest('id')->first())
        ->instansi->toBe('PLN')
        ->jenis_pekerjaan->toBe('GARDU_LISTRIK');
});
