<?php

use App\Enums\UserRole;
use App\Models\Conflict;
use App\Models\LoginEvent;
use App\Models\Project;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\AdminSeeder;
use Database\Seeders\ProjectSeeder;
use Database\Seeders\RoleUsersSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Http::preventStrayRequests();
    config(['services.sumopod.key' => null]);
});

function petugas(UserRole $peran, array $ubah = []): User
{
    return User::factory()->withRole($peran)->create($ubah);
}

function rencana(array $ubah = []): array
{
    $hari = fn (int $n): string => CarbonImmutable::now('Asia/Makassar')->addDays($n)->format('Y-m-d');

    return [
        'nama' => 'Pipa baru Pettarani',
        'instansi' => 'PDAM',
        'jenisPekerjaan' => 'PIPA_AIR',
        'ruasJalan' => 'Jl. Andi Pangerang Pettarani',
        'kelurahan' => ['Tamamaung'],
        'picNama' => 'Petugas Uji',
        'picKontak' => '0812-0000-0000',
        'tanggalMulai' => $hari(10),
        'tanggalSelesai' => $hari(20),
        'dampakAkses' => 'TIDAK_ADA',
        'koridor' => [[119.43752, -5.15073], [119.43762, -5.15173]],
        'caraKerja' => ['metode' => 'GALIAN_TERBUKA', 'posisi' => 'LUAR_BAHU', 'kedalaman' => 1.5, 'pemulihan' => 'SEMULA', 'lalulintas' => 'RAMBU'],
        'dokumen' => ['SURAT_PERMOHONAN', 'SURAT_PERNYATAAN', 'GAMBAR_TEKNIS', 'IZIN_USAHA', 'JAMINAN'],
        ...$ubah,
    ];
}

/** Sesi masuk di perangkat lain. */
function sesiLain(User $user): void
{
    DB::table('sessions')->insert([
        'id' => 'perangkat-lain-'.$user->id,
        'user_id' => $user->id,
        'payload' => '',
        'last_activity' => time(),
    ]);
}

// Halaman masuk

test('isian masuk yang rusak ditolak dengan pesan, bukan halaman galat', function (mixed $email, mixed $sandi) {
    $this->from('/login')
        ->post('/login', ['email' => $email, 'password' => $sandi])
        ->assertRedirect('/login')
        ->assertSessionHasErrors();

    expect(LoginEvent::query()->count())->toBe(0);
    $this->assertGuest();
})->with([
    'email berupa daftar' => [['a@b.c'], 'rahasia'],
    'sandi berupa daftar' => ['a@b.c', ['rahasia']],
    'email terlalu panjang' => [str_repeat('a', 300).'@contoh.id', 'rahasia'],
]);

test('menebak sandi banyak akun dari satu alamat ikut dibatasi', function () {
    foreach (range(1, 30) as $i) {
        $this->post('/login', ['email' => "akun{$i}@contoh.id", 'password' => 'salah'])->assertRedirect();
    }

    $this->post('/login', ['email' => 'akun31@contoh.id', 'password' => 'salah'])->assertTooManyRequests();
});

test('lupa kata sandi tidak membocorkan email mana yang terdaftar', function () {
    Notification::fake();
    $ada = petugas(UserRole::PDAM);

    $terdaftar = $this->from('/forgot-password')->post('/forgot-password', ['email' => $ada->email]);
    $pesan = session('status');
    $terdaftar->assertSessionHasNoErrors();

    $this->from('/forgot-password')
        ->post('/forgot-password', ['email' => 'tidak-ada@contoh.id'])
        ->assertSessionHasNoErrors()
        ->assertSessionHas('status', $pesan);

    $this->from('/forgot-password')
        ->post('/forgot-password', ['email' => $ada->email])
        ->assertSessionHasNoErrors()
        ->assertSessionHas('status', $pesan);
});

test('permintaan tautan sandi dibatasi', function () {
    Notification::fake();

    foreach (range(1, 6) as $i) {
        $this->post('/forgot-password', ['email' => "akun{$i}@contoh.id"])->assertRedirect();
    }

    $this->post('/forgot-password', ['email' => 'akun7@contoh.id'])->assertTooManyRequests();
});

// Sesi dan akun

test('mengganti sandi mengeluarkan perangkat lain', function () {
    $user = petugas(UserRole::PDAM);
    sesiLain($user);
    $tokenLama = $user->remember_token;

    $this->actingAs($user)->put(route('user-password.update'), [
        'current_password' => 'password',
        'password' => 'sandi-baru-sekali',
        'password_confirmation' => 'sandi-baru-sekali',
    ])->assertSessionHasNoErrors();

    expect(DB::table('sessions')->where('id', 'perangkat-lain-'.$user->id)->exists())->toBeFalse()
        ->and($user->refresh()->remember_token)->not->toBe($tokenLama);
    $this->assertAuthenticatedAs($user);
});

test('mengatur ulang sandi lewat email mengeluarkan semua perangkat', function () {
    $user = petugas(UserRole::PDAM);
    sesiLain($user);

    $this->post(route('password.update'), [
        'token' => Password::createToken($user),
        'email' => $user->email,
        'password' => 'sandi-baru-sekali',
        'password_confirmation' => 'sandi-baru-sekali',
    ])->assertSessionHasNoErrors();

    expect(DB::table('sessions')->where('user_id', $user->id)->exists())->toBeFalse();
});

test('akun nonaktif tidak bisa memakai halaman pengaturan', function (string $metode, string $rute) {
    $this->actingAs(petugas(UserRole::PDAM, ['is_active' => false]))
        ->{$metode}(route($rute))
        ->assertRedirect(route('login'));

    $this->assertGuest();
})->with([
    ['get', 'profile.edit'],
    ['patch', 'profile.update'],
    ['get', 'security.edit'],
    ['put', 'user-password.update'],
    ['delete', 'profile.destroy'],
]);

test('Super Admin aktif terakhir tidak bisa menghapus akunnya', function () {
    $terakhir = petugas(UserRole::SUPER_ADMIN);
    petugas(UserRole::SUPER_ADMIN, ['is_active' => false]);

    $this->actingAs($terakhir)->from(route('profile.edit'))
        ->delete(route('profile.destroy'), ['password' => 'password'])
        ->assertSessionHasErrors('password');
    expect($terakhir->fresh())->not->toBeNull();

    petugas(UserRole::SUPER_ADMIN);
    $this->actingAs($terakhir)->delete(route('profile.destroy'), ['password' => 'password']);
    expect($terakhir->fresh())->toBeNull();
});

test('email akun baru tidak bisa kembar walau beda huruf besar', function () {
    petugas(UserRole::PDAM, ['email' => 'petugas@contoh.id']);

    $this->actingAs(petugas(UserRole::SUPER_ADMIN))
        ->post(route('superadmin.users.store'), [
            'name' => 'Kembar', 'email' => 'Petugas@Contoh.id', 'role' => 'PLN', 'password' => 'sandi-cukup-panjang',
        ])
        ->assertSessionHasErrors('email');
});

test('menjalankan seeder lagi tidak mengembalikan sandi bawaan', function () {
    $this->seed([AdminSeeder::class, RoleUsersSeeder::class]);
    User::query()->each(fn (User $u) => $u->update(['password' => 'sudah-diganti', 'is_active' => true]));

    $this->seed([AdminSeeder::class, RoleUsersSeeder::class]);

    foreach (User::query()->get() as $u) {
        expect(Hash::check('sudah-diganti', $u->password))->toBeTrue($u->email);
        expect($u->is_active)->toBeTrue();
    }
});

// Hak akses

test('tidak ada rute dalam yang bisa dibuka tamu atau peran yang salah', function () {
    $this->seed(ProjectSeeder::class);
    $peran = petugas(UserRole::SUPER_ADMIN);
    $diperiksa = 0;

    foreach (app('router')->getRoutes() as $rute) {
        if (! in_array('auth', $rute->gatherMiddleware(), true)) {
            continue;
        }

        $alamat = '/'.str_replace(['{id}', '{konflikId}', '{targetUser}'], ['S1', 'S1__S2', (string) $peran->id], $rute->uri());

        foreach (array_diff($rute->methods(), ['HEAD', 'OPTIONS']) as $metode) {
            auth()->logout();
            $this->call($metode, $alamat)->assertRedirect(route('login'));
            $diperiksa++;

            $operasional = in_array('role:ADMIN_PEMKOT,DINAS_PU,PDAM,PLN,ISP', $rute->gatherMiddleware(), true);
            $khususSuper = in_array('role:SUPER_ADMIN', $rute->gatherMiddleware(), true);

            if ($operasional) {
                $this->actingAs($peran)->call($metode, $alamat)->assertForbidden();
            } elseif ($khususSuper) {
                $this->actingAs(petugas(UserRole::ADMIN_PEMKOT))->call($metode, $alamat)->assertForbidden();
            }
        }
    }

    expect($diperiksa)->toBeGreaterThan(30);
});

test('instansi tidak bisa membaca atau mengubah milik pihak lain', function () {
    $this->seed(ProjectSeeder::class);
    $this->actingAs(petugas(UserRole::PLN));
    $sebelum = Project::query()->find(1)->toArray();

    // S1 milik PDAM, S1__S2 antara PDAM dan Dinas PU.
    $this->get('/proyek/S1')->assertForbidden();
    $this->get('/proyek/S1/edit')->assertForbidden();
    $this->put('/proyek/S1', rencana())->assertForbidden();
    $this->patch('/proyek/S1/izin', ['statusIzin' => 'BERIZIN'])->assertForbidden();
    $this->patch('/proyek/S1/pelaksanaan', ['statusPelaksanaan' => 'SELESAI', 'progres' => 100])->assertForbidden();
    $this->get('/konflik/S1__S2')->assertForbidden();
    $this->get('/rekomendasi/S1__S2')->assertForbidden();
    $this->get('/rekomendasi/S1__S2/tahap')->assertForbidden();

    foreach (['ajukan' => ['option' => 1], 'setujui' => [], 'minta-penyesuaian' => ['alasan' => 'Coba saja'], 'terapkan-jadwal' => [], 'pendapat' => ['sikap' => 'MENDUKUNG'], 'buat-ulang' => []] as $aksi => $isi) {
        $this->post("/rekomendasi/S1__S2/{$aksi}", $isi)->assertForbidden();
    }

    expect(Project::query()->find(1)->toArray())->toBe($sebelum);
});

test('kolom izin, pemilik, dan progres tidak bisa diselipkan lewat form proyek', function () {
    $pembuat = petugas(UserRole::PDAM);

    $this->actingAs($pembuat)->post('/proyek', rencana([
        'instansi' => 'PLN', 'status_izin' => 'BERIZIN', 'statusIzin' => 'BERIZIN', 'progres' => 99,
        'status_pelaksanaan' => 'SELESAI', 'created_by' => 999, 'id' => 77,
    ]))->assertSessionHasNoErrors();

    $proyek = Project::query()->sole();
    expect($proyek->only(['instansi', 'status_izin', 'progres', 'status_pelaksanaan', 'created_by']))->toBe([
        'instansi' => 'PDAM', 'status_izin' => 'DALAM_PENGAJUAN', 'progres' => 0,
        'status_pelaksanaan' => 'DIRENCANAKAN', 'created_by' => $pembuat->id,
    ]);

    $this->actingAs($pembuat)->patch(route('profile.update'), ['name' => 'Baru', 'email' => $pembuat->email, 'role' => 'SUPER_ADMIN', 'is_active' => true]);
    expect($pembuat->refresh()->role)->toBe('PDAM');
});

// Isian rusak

test('isian proyek yang rusak ditolak dengan pesan', function (array $ubah, string $kolom) {
    $this->actingAs(petugas(UserRole::ADMIN_PEMKOT))
        ->post('/proyek', rencana($ubah))
        ->assertRedirect()
        ->assertSessionHasErrors($kolom);

    expect(Project::query()->count())->toBe(0);
})->with([
    'instansi berupa daftar' => [['instansi' => ['PDAM']], 'instansi'],
    'cara kerja berupa teks' => [['caraKerja' => 'x'], 'caraKerja'],
    'metode berupa daftar' => [['caraKerja' => ['metode' => ['GALIAN_TERBUKA'], 'posisi' => 'LUAR_BAHU', 'pemulihan' => 'SEMULA', 'lalulintas' => 'RAMBU', 'kedalaman' => 2]], 'caraKerja.metode'],
    'kelurahan bukan teks' => [['kelurahan' => [['Losari']]], 'kelurahan'],
    'koordinat tak hingga' => [['koridor' => [['1e309', '-5.1']]], 'koridor'],
    'koordinat di luar Makassar' => [['koridor' => [[106.8, -6.2], [106.81, -6.21]]], 'koridor'],
    'tahun terlalu jauh' => [['tanggalMulai' => '9000-01-01', 'tanggalSelesai' => '9000-02-01'], 'tanggalSelesai'],
    'tahun nol' => [['tanggalMulai' => '0000-01-01'], 'tanggalMulai'],
]);

test('alamat yang tidak masuk akal menghasilkan 404, bukan galat server', function (string $alamat) {
    $this->seed(ProjectSeeder::class);

    $this->actingAs(petugas(UserRole::ADMIN_PEMKOT))->get($alamat)->assertNotFound();
})->with([
    '/proyek/S0', '/proyek/S99999999999999999999', '/proyek/S1%27%20OR%201=1', '/proyek/S1%20/edit', '/konflik/S1', '/konflik/S2__S1',
    '/rekomendasi/S1__S99', '/publik/proyek/S2', '/publik/proyek/abc',
]);

test('teks berisi skrip disimpan apa adanya dan dikirim sebagai data, bukan HTML', function () {
    $jahat = '</script><script>alert(1)</script>';
    $this->actingAs(petugas(UserRole::PDAM))->post('/proyek', rencana(['nama' => $jahat]));

    $this->get('/proyek')->assertOk()->assertDontSee($jahat, false);
});

// Biaya dan kebocoran

test('buat ulang saran dibatasi supaya biaya Gemini tidak membengkak', function () {
    $this->seed(ProjectSeeder::class);
    $this->actingAs(petugas(UserRole::PDAM));

    foreach (range(1, 5) as $_) {
        $this->post('/rekomendasi/S1__S2/buat-ulang')->assertRedirect();
    }

    $this->post('/rekomendasi/S1__S2/buat-ulang')->assertTooManyRequests();
});

test('halaman terlindung dari penyematan dan tebakan jenis berkas', function (string $alamat) {
    $this->get($alamat)
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
        ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
        ->assertHeader('Content-Security-Policy');
})->with(['/', '/login', '/publik', '/api/pekerjaan', '/tidak-ada']);

// Halaman galat

test('galat tampil dalam bahasa Indonesia dengan jalan pulang', function () {
    $this->seed(ProjectSeeder::class);

    $this->get('/alamat-yang-tidak-ada')->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page->component('errors/galat')->where('status', 404)->where('homeUrl', '/'));

    $this->actingAs(petugas(UserRole::PLN))->get('/proyek/S1')->assertForbidden()
        ->assertInertia(fn (Assert $page) => $page->component('errors/galat')->where('status', 403)->where('homeUrl', '/dashboard'));

    $this->getJson('/api/tidak-ada')->assertNotFound()->assertJsonStructure(['message']);
});

// Alur

test('konflik dengan proyek Pemkot tidak buntu saat pihak lain yang mengusulkan', function () {
    $this->actingAs($admin = petugas(UserRole::ADMIN_PEMKOT))
        ->post('/proyek', rencana(['instansi' => 'PEMKOT', 'jenisPekerjaan' => 'LAINNYA', 'caraKerja' => ['lalulintas' => 'RAMBU']]))
        ->assertSessionHasNoErrors();
    $this->actingAs(petugas(UserRole::PDAM))->post('/proyek', rencana())->assertSessionHasNoErrors();
    $kode = Conflict::query()->sole()->kode();

    $this->post("/rekomendasi/{$kode}/ajukan", ['option' => 1]);

    $this->actingAs($admin)->get("/rekomendasi/{$kode}")
        ->assertInertia(fn (Assert $page) => $page->where('permissions.canApprove', true)->where('permissions.canGiveOpinion', true));
    $this->post("/rekomendasi/{$kode}/setujui");

    expect(Conflict::query()->sole()->status)->toBe('DISEPAKATI');
});

test('dua proyek satu instansi: jadwal usulan diterapkan ke proyek yang benar', function () {
    $hari = fn (int $n): string => CarbonImmutable::now('Asia/Makassar')->addDays($n)->format('Y-m-d');
    $this->actingAs(petugas(UserRole::PDAM));
    $this->post('/proyek', rencana(['nama' => 'Pendek', 'tanggalMulai' => $hari(10), 'tanggalSelesai' => $hari(12)]));
    $this->post('/proyek', rencana(['nama' => 'Panjang', 'tanggalMulai' => $hari(11), 'tanggalSelesai' => $hari(40)]));
    $konflik = Conflict::query()->sole();

    $this->get("/rekomendasi/{$konflik->kode()}");
    $this->post("/rekomendasi/{$konflik->kode()}/ajukan", ['option' => 2]);
    $this->post("/rekomendasi/{$konflik->kode()}/terapkan-jadwal")->assertSessionHas('success');

    $lama = fn (Project $p): int => (int) CarbonImmutable::parse($p->tanggal_mulai)->diffInDays($p->tanggal_selesai);
    expect($lama(Project::query()->where('nama', 'Pendek')->sole()))->toBe(2)
        ->and($lama(Project::query()->where('nama', 'Panjang')->sole()))->toBe(29)
        ->and($konflik->refresh()->status)->toBe('TERSELESAIKAN');
});
