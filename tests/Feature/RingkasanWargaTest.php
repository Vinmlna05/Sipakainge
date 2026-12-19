<?php

use App\Enums\UserRole;
use App\Models\Project;
use App\Models\User;
use App\Services\ProjectRegistry;
use App\Services\RingkasanWarga;
use Database\Seeders\ProjectSeeder;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Http::preventStrayRequests();
    config(['services.sumopod.key' => 'uji']);
    $this->seed(ProjectSeeder::class);
    $this->proyek = Project::query()->findOrFail(1);
});

function jawabanRingkasan(string $teks): void
{
    Http::fake(fn () => Http::response(['choices' => [['message' => ['content' => json_encode(['ringkasan' => $teks])]]]]));
}

test('ringkasan tampil di halaman warga tanpa memanggil Gemini saat halaman dibuka', function () {
    jawabanRingkasan('Pipa air diganti agar aliran lancar.');
    $halaman = fn () => $this->get(route('publik.proyek', 'S1'))->assertOk();

    $halaman()->assertInertia(fn (Assert $page) => $page->where('pekerjaan.ringkasan', null));
    Http::assertNothingSent();

    app(RingkasanWarga::class)->susun($this->proyek);

    $halaman()->assertInertia(fn (Assert $page) => $page->where('pekerjaan.ringkasan', 'Pipa air diganti agar aliran lancar.'));
    Http::assertSentCount(1);
});

test('data penanggung jawab dan catatan Admin tidak dikirim ke Gemini', function () {
    $this->proyek->update(['pic_nama' => 'Nama Rahasia', 'pic_kontak' => '081234567890', 'catatan_admin' => 'Catatan rahasia']);
    jawabanRingkasan('Pipa air diganti.');

    app(RingkasanWarga::class)->susun($this->proyek);

    Http::assertSent(fn (Request $request) => ! str_contains($request->body(), 'ahasia')
        && ! str_contains($request->body(), '081234567890'));
});

test('ringkasan yang memuat angka karangan atau tahap pekerjaan ditolak', function (string $teks) {
    jawabanRingkasan($teks);

    expect(app(RingkasanWarga::class)->susun($this->proyek))->toBeNull();
})->with(['Pekerjaan selesai dalam 987 hari.', 'PDAM sedang mengganti pipa.']);

test('ringkasan disusun setelah izin disetujui, bukan sebelumnya', function () {
    $this->withoutDefer();
    jawabanRingkasan('Pekerjaan jalan.');
    $registry = app(ProjectRegistry::class);

    $registry->ubahIzin('S8', 'PERLU_REVISI', 'Lengkapi', null);
    Http::assertNothingSent();

    $registry->ubahIzin('S8', 'BERIZIN', null, null);
    Http::assertSentCount(1);
});

test('data untuk aplikasi lain terbuka tanpa masuk dan hanya berisi data publik', function () {
    $this->proyek->update(['pic_nama' => 'Nama Rahasia', 'pic_kontak' => '081234567890', 'catatan_admin' => 'Catatan rahasia']);

    $respons = $this->getJson('/api/pekerjaan')->assertOk()
        ->assertJsonPath('keterangan', 'Data simulasi bukan informasi aktual')
        ->assertJsonStructure(['diambil_pada', 'data' => [['id', 'pekerjaan', 'instansi', 'jalan', 'progres', 'perkiraan_selesai', 'akses_jalan', 'koordinat', 'tautan']]]);

    expect(array_column($respons->json('data'), 'id'))->toBe(['S8', 'S1', 'S3', 'S7', 'S5'])
        ->and($respons->getContent())->not->toContain('ahasia', '081234567890');
    Http::assertNothingSent();
});

test('kondisi jalan hanya dikirim ke Admin Pemkot', function (UserRole $peran, bool $ada) {
    $this->actingAs(User::factory()->withRole($peran)->create())
        ->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $ada
            ? $page->where('kondisiJalan.tahun', 2024)->has('kondisiJalan.kondisi', 4)
            : $page->where('kondisiJalan', null));
})->with([[UserRole::ADMIN_PEMKOT, true], [UserRole::PDAM, false]]);
