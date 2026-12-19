<?php

use App\Enums\UserRole;
use App\Http\Middleware\HandleInertiaRequests;
use App\Models\Conflict;
use App\Models\Project;
use App\Models\User;
use App\Services\GeminiRecommendationService;
use App\Services\ProjectRegistry;
use App\Support\ConflictDetector;
use Carbon\CarbonImmutable;
use Database\Seeders\ProjectSeeder;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    Http::preventStrayRequests();
    config(['services.sumopod.key' => 'uji']);
    $this->seed(ProjectSeeder::class);
    $this->pdam = User::factory()->withRole(UserRole::PDAM)->create();
});

/** Jawaban Gemini yang lolos validasi, untuk rekomendasi inti maupun sudut pandang. */
function jawabanGemini(string $ringkasan = 'Ringkasan uji', array $urutanKerja = [], ?array $dasar = null): Closure
{
    return fn (Request $request) => Http::response(['choices' => [['message' => ['content' => json_encode(
        str_contains((string) $request['messages'][0]['content'], 'sudutPandang')
            ? [
                'sudutPandang' => 'PDAM',
                'ringkasan' => $ringkasan,
                'prioritas' => ['a'],
                'risiko' => ['b'],
                'langkahUntukPeran' => ['c'],
                'pertanyaanUntukPihakLain' => ['d'],
            ]
            : [
                'ringkasan' => $ringkasan,
                'opsi1' => ['judul' => 'Dig Once', 'uraian' => 'Uraian', 'langkah' => ['a'], 'syarat' => ['b']],
                'opsi2' => ['judul' => 'Jadwal', 'uraian' => 'Uraian', 'urutanKerja' => $urutanKerja],
                'pertimbangan' => [['aspek' => 'Akses warga', 'catatan' => 'Catatan']],
                'dasar' => $dasar ?? [['id' => 'PDAM_LAYANAN', 'penerapan' => 'Warga diberi tahu.'], ['id' => 'UU_KARANGAN', 'penerapan' => 'Palsu.']],
            ],
    )]]]]);
}

/** Ganti perilaku Gemini di tengah tes. */
function geminiMenjadi(Closure $jawaban): void
{
    Http::swap(new Factory);
    Http::preventStrayRequests();
    Http::fake($jawaban);
}

/** @return array<string, mixed> */
function propSusulan(User $user, string $nama): array
{
    return test()->actingAs($user)->get(route('rekomendasi.show', 'S1__S2'), [
        'X-Inertia' => 'true',
        'X-Inertia-Version' => (string) app(HandleInertiaRequests::class)->version(request()),
        'X-Inertia-Partial-Component' => 'rekomendasi/show',
        'X-Inertia-Partial-Data' => $nama,
    ])->assertOk()->json('props.'.$nama);
}

test('halaman tampil tanpa menunggu Gemini, lalu memakai hasil tersimpan', function () {
    Http::fake(jawabanGemini());
    $buka = fn (): array => $this->actingAs($this->pdam)->get(route('rekomendasi.show', 'S1__S2'))->viewData('page');

    $halaman = $buka();
    expect($halaman['props'])->not->toHaveKeys(['recommendation', 'perspective'])
        ->and($halaman['deferredProps'])->toBe(['rekomendasi' => ['recommendation'], 'sudut-pandang' => ['perspective']]);
    Http::assertNothingSent();

    expect(propSusulan($this->pdam, 'recommendation')['source'])->toBe('gemini')
        ->and(propSusulan($this->pdam, 'perspective')['source'])->toBe('gemini');
    // Sudut pandang memakai rekomendasi inti yang sama, jadi hanya dua panggilan.
    Http::assertSentCount(2);

    expect($buka()['props'])->toHaveKeys(['recommendation', 'perspective']);
    Http::assertSentCount(2);
});

test('data yang dikirim ke Gemini tidak memuat PIC', function () {
    Http::fake(jawabanGemini());
    Project::query()->update(['pic_nama' => 'PIC Rahasia', 'pic_kontak' => '0812-9999']);

    propSusulan($this->pdam, 'perspective');

    Http::assertSentCount(2);
    Http::assertNotSent(fn (Request $request): bool => str_contains($request->body(), 'PIC Rahasia')
        || str_contains($request->body(), '0812-9999'));
});

test('jawaban yang tidak sesuai skema dicoba sekali lagi', function () {
    $ke = 0;
    $benar = jawabanGemini();
    Http::fake(function (Request $request) use (&$ke, $benar) {
        return ++$ke === 1
            ? Http::response(['choices' => [['message' => ['content' => '{"ringkasan":""}']]]])
            : $benar($request);
    });

    expect(propSusulan($this->pdam, 'recommendation')['source'])->toBe('gemini');
    Http::assertSentCount(2);
});

test('saat Gemini gagal tanpa hasil lama, pesan galat tampil dan tidak dicoba terus-menerus', function () {
    Http::fake(fn () => Http::response(status: 503));

    $rekomendasi = propSusulan($this->pdam, 'recommendation');
    expect($rekomendasi['source'])->toBe('error')
        ->and($rekomendasi['data'])->toBeNull()
        ->and($rekomendasi['error'])->not->toBeNull();

    expect(propSusulan($this->pdam, 'perspective')['available'])->toBeFalse();
    Http::assertSentCount(2);

    // Setelah jeda, Gemini dicoba lagi.
    $this->travel(31)->seconds();
    geminiMenjadi(jawabanGemini());
    expect(propSusulan($this->pdam, 'recommendation')['source'])->toBe('gemini');
});

test('saat Gemini gagal, hasil lama tetap dipakai walaupun keadaan proyek sudah berubah', function () {
    Http::fake(jawabanGemini('Hasil lama'));
    propSusulan($this->pdam, 'recommendation');

    geminiMenjadi(fn () => Http::response(status: 503));
    Project::query()->whereKey(1)->update(['progres' => 60]);

    $rekomendasi = propSusulan($this->pdam, 'recommendation');
    expect($rekomendasi['source'])->toBe('gemini')
        ->and($rekomendasi['stale'])->toBeTrue()
        ->and($rekomendasi['data']['ringkasan'])->toBe('Hasil lama');

    // Tanggal di hasil lama belum tentu aman, jadi Opsi 2 ditolak.
    $this->post(route('rekomendasi.ajukan', 'S1__S2'), ['option' => 2])->assertSessionHas('error');
    expect(Conflict::denganKode('S1__S2')?->status)->toBe('BARU');
});

test('buat ulang yang gagal dilaporkan gagal dan tidak menghapus hasil lama', function () {
    Http::fake(jawabanGemini('Hasil lama'));
    propSusulan($this->pdam, 'recommendation');

    geminiMenjadi(fn () => Http::response(status: 503));
    $this->post(route('rekomendasi.buat-ulang', 'S1__S2'))
        ->assertSessionHas('error')
        ->assertSessionMissing('success');

    expect(propSusulan($this->pdam, 'recommendation'))
        ->source->toBe('gemini')
        ->stale->toBeFalse();
});

test('hasil proyek lama tidak dipakai untuk proyek baru dengan kode yang sama', function () {
    Http::fake(jawabanGemini('Hasil lama'));
    propSusulan($this->pdam, 'recommendation');

    geminiMenjadi(fn () => Http::response(status: 503));
    Project::query()->whereKey(1)->update([
        'nama' => 'Proyek lain',
        'tanggal_selesai' => CarbonImmutable::now('Asia/Makassar')->addDays(12)->format('Y-m-d'),
    ]);

    expect(propSusulan($this->pdam, 'recommendation')['data'])->toBeNull();
});

test('opsi 2 boleh mempertahankan jadwal satu pihak, tetapi bukan semuanya', function () {
    $proyek = fn (int $id): array => Project::query()->findOrFail($id)->only(['tanggal_mulai', 'tanggal_selesai']);
    $urutan = fn (string $instansi, array $jadwal): array => [
        'instansi' => $instansi,
        'mulai' => CarbonImmutable::parse($jadwal['tanggal_mulai'])->format('Y-m-d'),
        'selesai' => CarbonImmutable::parse($jadwal['tanggal_selesai'])->format('Y-m-d'),
        'catatan' => '',
    ];
    $tetap = [$urutan('PDAM', $proyek(1)), $urutan('DINAS_PU', $proyek(2))];

    Http::fake(jawabanGemini('Tidak ada yang bergeser', $tetap));
    expect(propSusulan($this->pdam, 'recommendation')['source'])->toBe('error');

    $registry = app(ProjectRegistry::class);
    $semua = $registry->projects();
    $pu = collect($semua)->firstWhere('id', 'S2');
    $saran = (new ConflictDetector)->safeDateSuggestions($pu, $semua, $registry->hariIni()->format('Y-m-d'))[0];
    $bergeser = [...$tetap[1], 'mulai' => $saran['tanggalMulai'], 'selesai' => $saran['tanggalSelesai']];

    Cache::flush();
    geminiMenjadi(jawabanGemini('Dinas PU bergeser', [$tetap[0], $bergeser]));
    expect(propSusulan($this->pdam, 'recommendation')['source'])->toBe('gemini');
});

test('AI menerima cara kerja dan aturan, dan sumber di luar daftar dibuang', function () {
    Http::fake(jawabanGemini());

    expect(propSusulan($this->pdam, 'recommendation')['dasar'])->toBe([[
        'id' => 'PDAM_LAYANAN',
        'instansi' => 'Aturan untuk PDAM',
        'judul' => 'PP 122/2015 tentang Sistem Penyediaan Air Minum',
        'pasal' => 'Pasal 28 dan 29',
        'penerapan' => 'Warga diberi tahu.',
        'url' => 'https://peraturan.bpk.go.id/Details/5701/pp-no-122-tahun-2015',
    ]]);

    Http::assertSent(function (Request $request): bool {
        $masukan = json_decode($request['messages'][1]['content'], true);

        return in_array('PDAM_LAYANAN', array_column($masukan['aturan'] ?? [], 'id'), true)
            && ! in_array('PLN_KESELAMATAN', array_column($masukan['aturan'], 'id'), true)
            && $masukan['proyek'][0]['caraKerja']['Kedalaman'] === '1,5 m';
    });
});

test('tahap penyusunan mengikuti proses, hanya untuk pihak yang terlibat', function () {
    $tahap = fn () => $this->actingAs($this->pdam)->getJson(route('rekomendasi.tahap', 'S1__S2'));
    $saatMenyusun = null;
    $benar = jawabanGemini();
    Http::fake(function (Request $request) use (&$saatMenyusun, $benar) {
        $saatMenyusun ??= app(GeminiRecommendationService::class)->tahap('S1__S2');

        return $benar($request);
    });

    $tahap()->assertExactJson(['tahap' => null]);
    $this->actingAs($this->pdam)->post(route('rekomendasi.buat-ulang', 'S1__S2'))->assertSessionHas('success');

    expect($saatMenyusun)->toBe(GeminiRecommendationService::TAHAP_MENYUSUN);
    $tahap()->assertExactJson(['tahap' => null]);
    $this->actingAs(User::factory()->withRole(UserRole::PLN)->create())
        ->getJson(route('rekomendasi.tahap', 'S1__S2'))
        ->assertForbidden();
});

test('aturan khusus instansi tetap tampil walau AI melewatkannya', function () {
    Http::fake(jawabanGemini(dasar: [['id' => 'PU_PETUNJUK', 'penerapan' => 'Dinas PU mengawasi.']]));

    expect(array_column(propSusulan($this->pdam, 'recommendation')['dasar'], 'id'))
        ->toBe(['PU_PETUNJUK', 'PDAM_LAYANAN']);
});
