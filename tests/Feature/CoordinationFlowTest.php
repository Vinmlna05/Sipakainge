<?php

use App\Enums\UserRole;
use App\Http\Middleware\HandleInertiaRequests;
use App\Models\Conflict;
use App\Models\Project;
use App\Models\User;
use App\Services\ProjectRegistry;
use Carbon\CarbonImmutable;
use Database\Seeders\ProjectSeeder;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Http::preventStrayRequests();
    config(['services.sumopod.key' => null]);
    $this->seed(ProjectSeeder::class);
});

function pengguna(UserRole $role): User
{
    return User::factory()->withRole($role)->create();
}

function hari(int $n): string
{
    return CarbonImmutable::now('Asia/Makassar')->addDays($n)->format('Y-m-d');
}

/** @return array<string, mixed> */
function isianProyek(array $ubah = []): array
{
    return [
        'nama' => 'Galian fiber Aroepala',
        'instansi' => 'ISP',
        'jenisPekerjaan' => 'FIBER_OPTIK',
        'ruasJalan' => 'Jl. Aroepala',
        'kelurahan' => ['Gunung Sari'],
        'picNama' => 'Nama PIC Rahasia',
        'picKontak' => '0812-0000-0000',
        'tanggalMulai' => hari(8),
        'tanggalSelesai' => hari(18),
        'dampakAkses' => 'PENYEMPITAN_LAJUR',
        'dampakKeterangan' => null,
        'koridor' => [[119.4566, -5.17603], [119.4572, -5.1763]],
        'caraKerja' => ['metode' => 'GALIAN_TERBUKA', 'posisi' => 'LUAR_BAHU', 'kedalaman' => 1.5, 'pemulihan' => 'SEMULA', 'lalulintas' => 'BERGANTIAN'],
        'dokumen' => ['SURAT_PERMOHONAN', 'SURAT_PERNYATAAN', 'GAMBAR_TEKNIS', 'IZIN_USAHA', 'JAMINAN'],
        ...$ubah,
    ];
}

test('data awal menghasilkan angka dashboard sesuai PRD', function () {
    $this->actingAs(pengguna(UserRole::ADMIN_PEMKOT))
        ->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('metrics.totalProyek', 8)
            ->where('metrics.sedangBerjalan', 2)
            ->where('metrics.potensiKonflik', 3)
            ->where('metrics.perluKoordinasi', 6)
            ->where('metrics.perluVerifikasi', 3));

    // Menjalankan seeder lagi tidak menimpa atau menggandakan data.
    $this->seed(ProjectSeeder::class);
    expect(Project::query()->count())->toBe(8)
        ->and(Conflict::query()->count())->toBe(3);
});

test('proyek baru langsung terlihat oleh instansi lain beserta konflik dan notifikasinya', function () {
    $this->actingAs(pengguna(UserRole::ISP))
        ->post(route('proyek.store'), isianProyek())
        ->assertRedirect(route('proyek.edit', 'S9'));

    $this->actingAs(pengguna(UserRole::ADMIN_PEMKOT))
        ->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('metrics.totalProyek', 9)
            ->where('metrics.potensiKonflik', 5)
            ->where('metrics.perluKoordinasi', 7));

    $dinasPu = pengguna(UserRole::DINAS_PU);
    $this->actingAs($dinasPu)
        ->get(route('konflik.show', 'S2__S9'))
        ->assertOk()
        ->assertInertia(function (Assert $page) {
            $terbaru = $page->toArray()['props']['notifications'][0];

            expect($terbaru['tipe'])->toBe('KONFLIK_BARU')
                ->and($terbaru['pesan'])->toContain('Dinas PU × ISP')
                ->and($terbaru['unread'])->toBeTrue();
        });

    $this->actingAs($dinasPu)->post(route('notifikasi.terbaca'))->assertRedirect();
    $this->actingAs($dinasPu)->get(route('dashboard'))->assertInertia(
        fn (Assert $page) => expect(array_column($page->toArray()['props']['notifications'], 'unread'))->not->toContain(true),
    );
});

test('izin terkunci sampai semua pihak sepakat, lalu proyek tampil ke warga tanpa data PIC', function () {
    $admin = pengguna(UserRole::ADMIN_PEMKOT);
    $izinkan = fn () => $this->actingAs($admin)->patch(route('proyek.izin', 'S2'), ['statusIzin' => 'BERIZIN']);

    $izinkan()->assertSessionHas('error');
    expect(Project::query()->findOrFail(2)->status_izin)->toBe('DALAM_PENGAJUAN');
    $this->get(route('publik.proyek', 'S2'))->assertNotFound();

    $this->actingAs(pengguna(UserRole::PDAM))
        ->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1])
        ->assertSessionHas('success');
    $izinkan()->assertSessionHas('error');

    $this->actingAs(pengguna(UserRole::DINAS_PU))
        ->post(route('rekomendasi.setujui', 'S1__S2'))
        ->assertSessionHas('success');
    expect(Conflict::denganKode('S1__S2')?->status)->toBe('DISEPAKATI');

    $izinkan()->assertSessionMissing('error');

    auth()->logout();
    $this->get(route('publik.proyek', 'S2'))->assertOk();
    $publik = $this->get(route('publik'))->assertInertia(
        fn (Assert $page) => expect(array_column($page->toArray()['props']['pekerjaan'], 'id'))->toContain('S2')->not->toContain('S4'),
    );
    $landing = $this->get(route('home'))->assertInertia(
        fn (Assert $page) => expect(array_column($page->toArray()['props']['pekerjaan'], 'id'))->toContain('S2'),
    );

    foreach ([(string) $publik->getContent(), (string) $landing->getContent()] as $isi) {
        expect($isi)->not->toContain('Andi Baso')->not->toContain('0812-');
    }
});

test('instansi pengaju tidak bisa menyetujui usulannya sendiri dan pihak luar ditolak', function () {
    $pdam = pengguna(UserRole::PDAM);
    $this->actingAs($pdam)->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1]);

    $this->actingAs($pdam)->post(route('rekomendasi.setujui', 'S1__S2'))->assertSessionHas('error');
    $this->actingAs(pengguna(UserRole::PLN))->post(route('rekomendasi.setujui', 'S1__S2'))->assertForbidden();
    $this->actingAs(pengguna(UserRole::ADMIN_PEMKOT))->post(route('rekomendasi.setujui', 'S1__S2'))->assertForbidden();

    expect(Conflict::denganKode('S1__S2')?->status)->toBe('DALAM_KOORDINASI');
});

test('permintaan penyesuaian membuka pengajuan ulang', function () {
    $pdam = pengguna(UserRole::PDAM);
    $pu = pengguna(UserRole::DINAS_PU);
    $this->actingAs($pdam)->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1]);
    $this->actingAs($pdam)->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1])->assertSessionHas('error');

    $this->actingAs($pu)
        ->post(route('rekomendasi.minta-penyesuaian', 'S1__S2'), ['alasan' => 'Alat berat belum siap'])
        ->assertSessionHas('success');
    $this->actingAs($pu)->post(route('rekomendasi.setujui', 'S1__S2'))->assertSessionHas('error');

    $this->actingAs($pdam)->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 2])->assertSessionHas('success');
    $this->actingAs($pu)->post(route('rekomendasi.setujui', 'S1__S2'))->assertSessionHas('success');

    expect(Conflict::denganKode('S1__S2')?->opsi_dipilih)->toBe(2);
});

test('menerapkan jadwal yang disepakati menyelesaikan konflik', function () {
    $pu = pengguna(UserRole::DINAS_PU);
    $this->actingAs($pu)->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 2]);
    $this->actingAs(pengguna(UserRole::PDAM))->post(route('rekomendasi.setujui', 'S1__S2'));

    $this->actingAs($pu)->post(route('rekomendasi.terapkan-jadwal', 'S1__S2'))->assertSessionHas('success');

    $konflik = Conflict::denganKode('S1__S2');
    expect($konflik?->tipe === 'LOKASI_JADWAL' && ! $konflik->selesai())->toBeFalse()
        ->and($konflik?->jadwal_diterapkan)->toHaveKey('S2')
        ->and(Project::query()->findOrFail(2)->tanggal_mulai)->toBeGreaterThan(hari(11));
});

test('mengubah jadwal di luar kesepakatan menggugurkan persetujuan', function () {
    $this->actingAs(pengguna(UserRole::PDAM))->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1]);
    $pu = pengguna(UserRole::DINAS_PU);
    $this->actingAs($pu)->post(route('rekomendasi.setujui', 'S1__S2'));

    $isian = isianProyek(['jenisPekerjaan' => 'DRAINASE', 'koridor' => [[119.45604, -5.17562], [119.45677, -5.176], [119.45756, -5.17635], [119.4583, -5.17668]]]);

    // Mengganti nama saja tidak memengaruhi kesepakatan.
    $this->actingAs($pu)->put(route('proyek.update', 'S2'), [...$isian, 'tanggalMulai' => hari(5), 'tanggalSelesai' => hari(20)]);
    expect(Conflict::denganKode('S1__S2')?->status)->toBe('DISEPAKATI');

    $this->actingAs($pu)->put(route('proyek.update', 'S2'), [...$isian, 'tanggalMulai' => hari(6), 'tanggalSelesai' => hari(21)]);
    $konflik = Conflict::denganKode('S1__S2');
    expect($konflik?->status)->toBe('BARU')
        ->and($konflik?->reviews()->count())->toBe(0);
});

test('izin dicabut hanya bila pemiliknya sendiri menimbulkan konflik baru', function () {
    $izinS1 = fn () => Project::query()->findOrFail(1)->status_izin;

    // Proyek pihak lain yang datang belakangan tidak mencabut izin S1.
    $this->actingAs(pengguna(UserRole::ISP))->post(route('proyek.store'), isianProyek());
    expect($izinS1())->toBe('BERIZIN');

    // S7 berizin lalu dipindahkan PDAM ke koridor yang sudah dipakai.
    $this->actingAs(pengguna(UserRole::PDAM))->put(route('proyek.update', 'S7'), isianProyek(['jenisPekerjaan' => 'PIPA_AIR']));
    expect(Project::query()->findOrFail(7)->status_izin)->toBe('DALAM_PENGAJUAN');
});

test('proyek ke-10 memakai urutan pasangan yang sama dari dua arah', function () {
    $isp = pengguna(UserRole::ISP);
    $this->actingAs($isp)->post(route('proyek.store'), isianProyek());
    $this->actingAs($isp)->post(route('proyek.store'), isianProyek(['nama' => 'Kedua']));

    app(ProjectRegistry::class)->periksaSemua();

    expect(Conflict::denganKode('S2__S10'))->not->toBeNull()
        ->and(Conflict::denganKode('S10__S2'))->toBeNull()
        ->and(Conflict::query()->whereColumn('project_a_id', '>', 'project_b_id')->exists())->toBeFalse();
});

test('hanya Admin yang mengubah izin dan revisi wajib bercatatan', function () {
    $this->actingAs(pengguna(UserRole::PLN))
        ->patch(route('proyek.izin', 'S4'), ['statusIzin' => 'BERIZIN'])
        ->assertForbidden();

    $admin = pengguna(UserRole::ADMIN_PEMKOT);
    $this->actingAs($admin)
        ->patch(route('proyek.izin', 'S4'), ['statusIzin' => 'PERLU_REVISI'])
        ->assertSessionHasErrors('catatan');
    $this->actingAs($admin)
        ->patch(route('proyek.izin', 'S4'), ['statusIzin' => 'PERLU_REVISI', 'catatan' => 'Lengkapi gambar kerja'])
        ->assertSessionHas('success');

    $this->actingAs(pengguna(UserRole::ISP))
        ->get(route('proyek.show', 'S4'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('project.statusIzin', 'PERLU_REVISI')
            ->where('project.catatanAdmin', 'Lengkapi gambar kerja'));
});

test('progres tersimpan, tidak bisa mundur oleh pemilik, dan selesai menutup konflik', function () {
    $pdam = pengguna(UserRole::PDAM);
    $kirim = fn (User $siapa, string $status, int $progres) => $this->actingAs($siapa)
        ->patch(route('proyek.pelaksanaan', 'S1'), ['statusPelaksanaan' => $status, 'progres' => $progres]);

    $kirim(pengguna(UserRole::PLN), 'SEDANG_BERJALAN', 50)->assertForbidden();
    $kirim($pdam, 'SEDANG_BERJALAN', 100)->assertSessionHasErrors('progres');
    $kirim($pdam, 'SEDANG_BERJALAN', 60)->assertSessionHas('success');
    $this->get(route('publik.proyek', 'S1'))
        ->assertInertia(fn (Assert $page) => $page->where('pekerjaan.progres', 60));

    $kirim($pdam, 'DIRENCANAKAN', 0)->assertSessionHas('error');
    $kirim($pdam, 'SELESAI', 10)->assertSessionHas('success');
    expect(Project::query()->findOrFail(1)->progres)->toBe(100)
        ->and(Conflict::denganKode('S1__S2')?->selesai())->toBeTrue();
});

test('polling halaman rekomendasi tidak memanggil Gemini', function () {
    config(['services.sumopod.key' => 'uji']);
    Http::fake();

    $this->actingAs(pengguna(UserRole::PDAM))
        ->get(route('rekomendasi.show', 'S1__S2'), [
            'X-Inertia' => 'true',
            'X-Inertia-Version' => (string) app(HandleInertiaRequests::class)->version(request()),
            'X-Inertia-Partial-Component' => 'rekomendasi/show',
            'X-Inertia-Partial-Data' => 'coordination,reviews',
        ])
        ->assertOk()
        ->assertJsonPath('props.coordination.active', false)
        ->assertJsonMissingPath('props.recommendation');

    Http::assertNothingSent();
});

test('dashboard mengurutkan konflik dari yang paling mendesak dan menyembunyikan yang selesai', function () {
    $admin = pengguna(UserRole::ADMIN_PEMKOT);
    $urutan = function () use ($admin): array {
        $props = $this->actingAs($admin)->get(route('dashboard'))->viewData('page')['props'];

        return array_column($props['conflicts'], 'id');
    };

    // Merah, ungu, lalu kuning.
    expect($urutan())->toBe(['S1__S2', 'S5__S6', 'S3__S4']);

    // Yang sudah disepakati turun ke bawah.
    $this->actingAs(pengguna(UserRole::PDAM))->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1]);
    $this->actingAs(pengguna(UserRole::DINAS_PU))->post(route('rekomendasi.setujui', 'S1__S2'));
    expect($urutan())->toBe(['S5__S6', 'S3__S4', 'S1__S2']);

    // Yang terselesaikan tidak lagi menjadi peringatan.
    $this->actingAs($admin)->patch(route('proyek.pelaksanaan', 'S1'), ['statusPelaksanaan' => 'SELESAI', 'progres' => 100]);
    expect($urutan())->toBe(['S5__S6', 'S3__S4']);
});

test('dashboard instansi hanya berisi konflik miliknya dan progres terbaru', function () {
    $pdam = pengguna(UserRole::PDAM);
    $this->actingAs($pdam)->patch(route('proyek.pelaksanaan', 'S1'), ['statusPelaksanaan' => 'SEDANG_BERJALAN', 'progres' => 62]);

    $props = $this->actingAs($pdam)->get(route('dashboard'))->viewData('page')['props'];

    expect(array_column($props['conflicts'], 'id'))->toBe(['S1__S2'])
        ->and(collect($props['projects'])->firstWhere('id', 'S1')['progres'])->toBe(62);
});

test('beranda menyebut tugas berikutnya untuk tiap instansi dan pemberitahuannya menuju konflik', function () {
    $pdam = pengguna(UserRole::PDAM);
    $pu = pengguna(UserRole::DINAS_PU);
    $tugas = fn (User $user): array => collect(
        $this->actingAs($user)->get(route('konflik.index'))->inertiaProps('conflicts'),
    )->firstWhere('id', 'S1__S2')['tugas'];

    expect($tugas($pdam))->toBe(['PDAM' => 'USULKAN', 'DINAS_PU' => 'USULKAN']);

    $this->actingAs($pdam)->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1]);
    expect($tugas($pu))->toBe(['DINAS_PU' => 'JAWAB']);

    $this->actingAs($pu)->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('notifications.0.tautan', route('rekomendasi.show', 'S1__S2', false)));

    $this->actingAs($pu)->post(route('rekomendasi.setujui', 'S1__S2'));
    expect($tugas($pu))->toBe([]);
});

test('setiap pihak konflik bisa memberi pendapat tanpa menimpa pendapat pihak lain', function () {
    $kirim = fn (UserRole $role, string $sikap, ?string $catatan = null) => $this->actingAs(pengguna($role))
        ->post(route('rekomendasi.pendapat', 'S3__S4'), ['sikap' => $sikap, 'catatan' => $catatan]);

    $kirim(UserRole::PLN, 'KEBERATAN', 'Kabel tegangan menengah')->assertSessionHasNoErrors();
    $kirim(UserRole::ISP, 'MENDUKUNG')->assertSessionHasNoErrors();

    $konflik = Conflict::denganKode('S3__S4');
    expect($konflik->pendapat['PLN'])->toMatchArray(['sikap' => 'KEBERATAN', 'catatan' => 'Kabel tegangan menengah'])
        ->and($konflik->pendapat['ISP']['sikap'])->toBe('MENDUKUNG')
        ->and($konflik->status)->toBe('BARU');

    $this->actingAs(pengguna(UserRole::ISP))->get(route('rekomendasi.show', 'S3__S4'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('permissions.canGiveOpinion', true)
            ->where('conflict.pendapat.PLN.catatan', 'Kabel tegangan menengah'));
});

test('pendapat dari luar pihak konflik ditolak dan keberatan wajib beralasan', function () {
    foreach ([UserRole::PDAM, UserRole::DINAS_PU, UserRole::ADMIN_PEMKOT] as $role) {
        $this->actingAs(pengguna($role))
            ->post(route('rekomendasi.pendapat', 'S3__S4'), ['sikap' => 'MENDUKUNG'])
            ->assertForbidden();
    }

    $this->actingAs(pengguna(UserRole::ISP))
        ->post(route('rekomendasi.pendapat', 'S3__S4'), ['sikap' => 'KEBERATAN'])
        ->assertSessionHasErrors('catatan');

    expect(Conflict::denganKode('S3__S4')->pendapat)->toBeNull();
});
