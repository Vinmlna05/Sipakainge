<?php

use App\Enums\UserRole;
use App\Models\Conflict;
use App\Models\Project;
use App\Models\User;
use App\Services\ProjectRegistry;
use App\Support\PenyaringKontak;
use Database\Seeders\ProjectSeeder;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Http::preventStrayRequests();
    config(['services.sumopod.key' => 'uji']);
    $this->seed(ProjectSeeder::class);
    $this->pdam = User::factory()->withRole(UserRole::PDAM)->create();
    $this->pu = User::factory()->withRole(UserRole::DINAS_PU)->create();
});

/** Gemini palsu: menjawab saran inti, sudut pandang, atau jalan tengah sesuai petunjuknya. */
function geminiPenengah(array $ubah = []): Closure
{
    return function (Request $request) use ($ubah) {
        $petunjuk = (string) $request['messages'][0]['content'];
        $isi = match (true) {
            str_contains($petunjuk, 'penengah netral') => [
                'ringkasan' => 'Keduanya ingin memakai ruas yang sama.',
                'keinginan' => [
                    ['instansi' => 'PDAM', 'isi' => 'Pipa selesai dulu.'],
                    ['instansi' => 'DINAS_PU', 'isi' => 'Jalan tidak dibongkar lagi.'],
                ],
                'titikTemu' => ['Galian cukup dibuka sekali.'],
                'opsi' => 1,
                'usulan' => 'Opsi ini menjaga pekerjaan keduanya.',
                'syarat' => ['PDAM menutup galian, lalu DINAS_PU memulihkan jalan.'],
                'belumTerjawab' => [],
                ...$ubah,
            ],
            str_contains($petunjuk, 'sudutPandang') => [
                'sudutPandang' => 'PDAM', 'ringkasan' => 'r', 'prioritas' => ['a'], 'risiko' => ['b'],
                'langkahUntukPeran' => ['c'], 'pertanyaanUntukPihakLain' => ['d'],
            ],
            default => [
                'ringkasan' => 'r',
                'opsi1' => ['judul' => 'Bersama', 'uraian' => 'u', 'langkah' => ['a'], 'syarat' => ['b']],
                'opsi2' => ['judul' => 'Jadwal', 'uraian' => 'u', 'urutanKerja' => []],
                'pertimbangan' => [['aspek' => 'Akses warga', 'catatan' => 'c']],
                'dasar' => [['id' => 'PDAM_LAYANAN', 'penerapan' => 'p']],
            ],
        };

        return Http::response(['choices' => [['message' => ['content' => json_encode($isi)]]]]);
    };
}

function berpendapat(User $user, string $sikap, ?string $catatan = null): void
{
    test()->actingAs($user)
        ->post(route('rekomendasi.pendapat', 'S1__S2'), ['sikap' => $sikap, 'catatan' => $catatan])
        ->assertSessionHas('success');
}

function keduanyaBuntu(): void
{
    berpendapat(test()->pdam, 'KEBERATAN', 'Pipa bocor harus selesai dulu.');
    berpendapat(test()->pu, 'MENDUKUNG_DENGAN_SYARAT', 'Aspal jangan dibongkar dua kali.');
}

/** @return array<string, mixed>|null */
function panelJalanTengah(User $user): ?array
{
    return test()->actingAs($user)->get(route('rekomendasi.show', 'S1__S2'))->viewData('page')['props']['jalanTengah'];
}

test('panel muncul hanya saat buntu dan menyebut siapa yang ditunggu', function () {
    Http::fake(geminiPenengah());
    expect(panelJalanTengah($this->pdam))->toBeNull();

    berpendapat($this->pdam, 'MENDUKUNG');
    berpendapat($this->pu, 'MENDUKUNG');
    expect(panelJalanTengah($this->pdam))->toBeNull();

    Conflict::denganKode('S1__S2')->update(['pendapat' => null]);
    berpendapat($this->pdam, 'KEBERATAN', 'Pipa harus selesai dulu.');
    expect(panelJalanTengah($this->pu))->toMatchArray(['bisaDicari' => false, 'menunggu' => ['Dinas PU']]);

    $this->post(route('rekomendasi.jalan-tengah', 'S1__S2'))->assertSessionHas('error');

    berpendapat($this->pu, 'MENDUKUNG');
    expect(panelJalanTengah($this->pu))->toMatchArray(['bisaDicari' => true, 'menunggu' => []]);
    Http::assertNothingSent();
});

test('AI membaca pendapat kedua pihak, lalu jalan tengah diajukan dan disepakati', function () {
    Http::fake(geminiPenengah());
    keduanyaBuntu();

    $this->actingAs($this->pdam)->post(route('rekomendasi.jalan-tengah', 'S1__S2'))->assertSessionHas('success');
    Http::assertSent(fn (Request $r): bool => str_contains($r['messages'][0]['content'], 'penengah netral')
        && str_contains($r['messages'][1]['content'], 'Pipa bocor harus selesai dulu.')
        && str_contains($r['messages'][1]['content'], 'Aspal jangan dibongkar dua kali.'));

    $panel = panelJalanTengah($this->pu);
    expect($panel['basi'])->toBeFalse()
        ->and($panel['data']['opsi'])->toBe(1)
        ->and($panel['data']['syarat'])->toBe(['PDAM menutup galian, lalu Dinas PU memulihkan jalan.']);

    $this->actingAs($this->pdam)
        ->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1, 'jalanTengah' => true])
        ->assertSessionHas('success');

    // Syarat yang disetujui tidak boleh diganti selagi menunggu jawaban.
    $this->post(route('rekomendasi.jalan-tengah', 'S1__S2'))->assertSessionHas('error');
    expect(panelJalanTengah($this->pu))->toMatchArray(['terbuka' => false, 'basi' => false, 'bisaDicari' => false]);

    $this->actingAs($this->pu)->post(route('rekomendasi.setujui', 'S1__S2'))->assertSessionHas('success');
    expect(Conflict::denganKode('S1__S2')->status)->toBe('DISEPAKATI')
        ->and(panelJalanTengah($this->pu)['data']['opsi'])->toBe(1);
});

test('usulan yang diminta berubah langsung bisa dicarikan jalan tengah', function () {
    Http::fake(geminiPenengah());
    $this->actingAs($this->pdam)->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1]);
    $this->actingAs($this->pu)->post(route('rekomendasi.minta-penyesuaian', 'S1__S2'), ['alasan' => 'Tim belum siap.']);

    expect(panelJalanTengah($this->pu)['bisaDicari'])->toBeTrue();
    $this->post(route('rekomendasi.jalan-tengah', 'S1__S2'))->assertSessionHas('success');
    Http::assertSent(fn (Request $r): bool => str_contains($r['messages'][1]['content'], 'Tim belum siap.'));
});

test('pendapat yang berubah membuat jalan tengah basi dan tidak bisa diajukan', function () {
    Http::fake(geminiPenengah());
    keduanyaBuntu();
    $this->actingAs($this->pdam)->post(route('rekomendasi.jalan-tengah', 'S1__S2'));
    berpendapat($this->pu, 'KEBERATAN', 'Alat kami belum ada.');

    expect(panelJalanTengah($this->pdam))->toMatchArray(['basi' => true, 'bisaDicari' => true]);
    $this->actingAs($this->pdam)
        ->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1, 'jalanTengah' => true])
        ->assertSessionHas('error');
    expect(Conflict::denganKode('S1__S2')->status)->toBe('BARU');
});

test('usulan biasa tidak membawa syarat jalan tengah', function () {
    Http::fake(geminiPenengah());
    keduanyaBuntu();
    $this->actingAs($this->pdam)->post(route('rekomendasi.jalan-tengah', 'S1__S2'));
    $this->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1])->assertSessionHas('success');

    expect(panelJalanTengah($this->pu)['data'])->toBeNull();
});

test('jawaban AI yang mengarang ditolak', function (array $ubah) {
    Http::fake(geminiPenengah($ubah));
    keduanyaBuntu();

    $this->actingAs($this->pdam)->post(route('rekomendasi.jalan-tengah', 'S1__S2'))->assertSessionHas('error');
    expect(Conflict::denganKode('S1__S2')->jalan_tengah)->toBeNull();
})->with([
    'opsi di luar pilihan' => [['opsi' => 3]],
    'opsi 2 tanpa jadwal' => [['opsi' => 2]],
    'angka karangan' => [['syarat' => ['PDAM membayar 750 juta.']]],
    'tanggal karangan' => [['syarat' => ['PDAM selesai 1 Januari.']]],
    'satu pihak dilewatkan' => [['keinginan' => [['instansi' => 'PDAM', 'isi' => 'x']]]],
    'instansi asing' => [['keinginan' => [['instansi' => 'PDAM', 'isi' => 'x'], ['instansi' => 'PLN', 'isi' => 'y']]]],
    'tanpa syarat' => [['syarat' => []]],
]);

test('kontak dan nama PIC tidak ikut terkirim ke AI', function () {
    Http::fake(geminiPenengah());
    Project::query()->whereKey(1)->update(['pic_nama' => 'Budi Rahasia']);
    berpendapat($this->pdam, 'KEBERATAN', 'Hubungi Budi Rahasia di 0812-3456-7890 atau budi@pdam.test.');
    berpendapat($this->pu, 'KEBERATAN', 'Telepon (0411) 123456.');
    $this->actingAs($this->pdam)->post(route('rekomendasi.jalan-tengah', 'S1__S2'))->assertSessionHas('success');

    Http::assertNotSent(fn (Request $r): bool => preg_match('/Budi Rahasia|3456|budi@|123456/', $r->body()) === 1);
});

test('penyaring kontak tidak merusak tanggal dan ukuran', function () {
    $teks = 'Mulai 08-12-2026 sampai 2026-12-31, galian 1,5 m sepanjang 1200 m.';
    expect(PenyaringKontak::bersihkan($teks))->toBe($teks);
});

test('pihak luar ditolak, Admin Pemkot boleh memfasilitasi', function () {
    Http::fake(geminiPenengah());
    keduanyaBuntu();

    $this->actingAs(User::factory()->withRole(UserRole::PLN)->create())
        ->post(route('rekomendasi.jalan-tengah', 'S1__S2'))->assertForbidden();
    $this->actingAs(User::factory()->withRole(UserRole::ADMIN_PEMKOT)->create())
        ->post(route('rekomendasi.jalan-tengah', 'S1__S2'))->assertSessionHas('success');
});

test('tanpa kunci atau saat Gemini gagal, alur lama tetap berjalan', function () {
    keduanyaBuntu();
    Http::fake(fn () => Http::response(status: 503));
    $this->actingAs($this->pdam)->post(route('rekomendasi.jalan-tengah', 'S1__S2'))->assertSessionHas('error');

    config(['services.sumopod.key' => null]);
    $this->post(route('rekomendasi.jalan-tengah', 'S1__S2'))->assertSessionHas('error');
    $this->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1])->assertSessionHas('success');
});

test('kesepakatan yang gugur ikut menghapus jalan tengah', function () {
    Http::fake(geminiPenengah());
    keduanyaBuntu();
    $this->actingAs($this->pdam)->post(route('rekomendasi.jalan-tengah', 'S1__S2'));
    $this->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 1, 'jalanTengah' => true]);
    $this->actingAs($this->pu)->post(route('rekomendasi.setujui', 'S1__S2'));

    $hariIni = app(ProjectRegistry::class)->hariIni();
    $proyek = collect(app(ProjectRegistry::class)->projects())->firstWhere('id', 'S2');
    $this->put(route('proyek.update', 'S2'), [
        ...$proyek,
        'tanggalMulai' => $hariIni->addDays(6)->format('Y-m-d'),
        'tanggalSelesai' => $hariIni->addDays(21)->format('Y-m-d'),
    ])->assertSessionHasNoErrors();

    expect(Conflict::denganKode('S1__S2'))->status->toBe('BARU')->jalan_tengah->toBeNull();
});

test('polling panel tidak memanggil Gemini', function () {
    Http::fake(geminiPenengah());
    keduanyaBuntu();
    $this->actingAs($this->pdam)->get(route('rekomendasi.show', 'S1__S2'))
        ->assertInertia(fn (Assert $page) => $page->where('jalanTengah.bisaDicari', true));
    Http::assertNothingSent();
});
