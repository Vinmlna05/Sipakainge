<?php

namespace App\Services;

use App\Support\ConflictDetector;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

class GeminiRecommendationService
{
    private const CACHE_PREFIX = 'sipakainge.gemini.';

    private const PERSPECTIVE_ROLES = [
        'PEMKOT' => 'Pemkot sebagai fasilitator',
        'DINAS_PU' => 'Pemilik ruas jalan',
        'PDAM' => 'Jaringan pipa dan kontinuitas layanan',
        'PLN' => 'Jaringan kabel dan keselamatan kerja',
        'ISP' => 'Fiber optik dan peluang berbagi galian',
    ];

    /**
     * @param  array<string, mixed>  $conflict
     * @param  array<string, mixed>  $projectA
     * @param  array<string, mixed>  $projectB
     * @param  list<array<string, mixed>>  $projects
     * @return array<string, mixed>
     */
    public function core(
        array $conflict,
        array $projectA,
        array $projectB,
        array $projects,
        string $today,
        bool $force = false,
    ): array {
        $detector = new ConflictDetector;
        $suggestionsA = $detector->safeDateSuggestions($projectA, $projects, $today);
        $suggestionsB = $detector->safeDateSuggestions($projectB, $projects, $today);

        $context = $this->coreContext($conflict, $projectA, $projectB, $suggestionsA, $suggestionsB, $today);
        $inputHash = hash('sha256', (string) json_encode($context));
        $cacheKey = self::CACHE_PREFIX.'core.'.$inputHash;
        $previous = Cache::get($cacheKey);

        if (! $force && is_array($previous)) {
            return $previous;
        }

        $generatedAt = CarbonImmutable::now('Asia/Makassar')->toIso8601String();

        if (blank(config('services.sumopod.key'))) {
            $data = $this->fallbackCore($conflict, $projectA, $projectB, $suggestionsA, $suggestionsB, $today);
            $result = $this->buildResult(
                $data,
                $this->validateProposedSchedule($data, $projectA, $projectB, $projects),
                'demo',
                null,
                $generatedAt,
                $inputHash,
            );
            Cache::forever($cacheKey, $result);

            return $result;
        }

        try {
            $data = $this->validateCore($this->callGemini(
                $this->coreSystemPrompt(),
                $context,
            ), [$projectA['instansi'], $projectB['instansi']]);

            $this->assertDatesFromSuggestions($data, $projectA, $projectB, $suggestionsA, $suggestionsB);

            $result = $this->buildResult(
                $data,
                $this->validateProposedSchedule($data, $projectA, $projectB, $projects),
                'gemini',
                (string) config('services.sumopod.model'),
                $generatedAt,
                $inputHash,
            );

            Cache::forever($cacheKey, $result);

            return $result;
        } catch (Throwable $exception) {
            report($exception);

            if (is_array($previous)) {
                return [
                    ...$previous,
                    'stale' => true,
                    'error' => 'Gemini sedang tidak dapat dihubungi. Menampilkan rekomendasi tersimpan sebelumnya.',
                ];
            }

            return [
                'source' => 'error',
                'model' => (string) config('services.sumopod.model'),
                'generatedAt' => $generatedAt,
                'inputHash' => $inputHash,
                'data' => null,
                'validasiAlgoritma' => null,
                'stale' => false,
                'error' => 'Gemini sedang tidak dapat dihubungi. Coba buat ulang beberapa saat lagi.',
            ];
        }
    }

    /**
     * @param  array<string, mixed>  $conflict
     * @param  array<string, mixed>  $projectA
     * @param  array<string, mixed>  $projectB
     * @param  array<string, mixed>  $core
     * @return array<string, mixed>
     */
    public function perspective(
        string $role,
        string $recommendationHash,
        array $conflict,
        array $projectA,
        array $projectB,
        array $core,
    ): array {
        $perspectiveRole = array_key_exists($role, self::PERSPECTIVE_ROLES) ? $role : 'PEMKOT';
        $cacheKey = self::CACHE_PREFIX.'perspective.'.$role.'.'.$recommendationHash;
        $previous = Cache::get($cacheKey);

        if (is_array($previous)) {
            return $previous;
        }

        $generatedAt = CarbonImmutable::now('Asia/Makassar')->toIso8601String();

        if (blank(config('services.sumopod.key'))) {
            $result = [
                'role' => $perspectiveRole,
                'roleLabel' => $this->perspectiveRoleLabel($perspectiveRole),
                'source' => 'demo',
                'model' => null,
                'generatedAt' => $generatedAt,
                'available' => true,
                'error' => null,
                'data' => $this->fallbackPerspective($perspectiveRole, $conflict, $projectA, $projectB),
            ];
            Cache::forever($cacheKey, $result);

            return $result;
        }

        $context = [
            'peran' => $perspectiveRole,
            'konflik' => $this->coreContext($conflict, $projectA, $projectB, [], [], ''),
            'rekomendasiInti' => $core,
        ];

        try {
            $data = $this->validatePerspective($this->callGemini(
                $this->perspectiveSystemPrompt(),
                $context,
            ), $perspectiveRole);

            $result = [
                'role' => $perspectiveRole,
                'roleLabel' => $this->perspectiveRoleLabel($perspectiveRole),
                'source' => 'gemini',
                'model' => (string) config('services.sumopod.model'),
                'generatedAt' => $generatedAt,
                'available' => true,
                'error' => null,
                'data' => $data,
            ];
            Cache::forever($cacheKey, $result);

            return $result;
        } catch (Throwable $exception) {
            report($exception);

            return [
                'role' => $perspectiveRole,
                'roleLabel' => $this->perspectiveRoleLabel($perspectiveRole),
                'source' => 'error',
                'model' => (string) config('services.sumopod.model'),
                'generatedAt' => $generatedAt,
                'available' => false,
                'error' => 'Sudut pandang belum tersedia.',
                'data' => null,
            ];
        }
    }

    /**
     * @param  array<string, mixed>  $conflict
     * @param  array<string, mixed>  $projectA
     * @param  array<string, mixed>  $projectB
     * @param  list<array<string, mixed>>  $suggestionsA
     * @param  list<array<string, mixed>>  $suggestionsB
     * @return array<string, mixed>
     */
    private function coreContext(
        array $conflict,
        array $projectA,
        array $projectB,
        array $suggestionsA,
        array $suggestionsB,
        string $today,
    ): array {
        return [
            'tanggalHariIni' => $today,
            'konflik' => [
                'id' => $conflict['id'],
                'tipe' => $conflict['tipe'],
                'tingkat' => $conflict['tingkat'],
                'ruasJalan' => $conflict['ruasJalan'],
                'jarakM' => $conflict['jarakM'],
                'ringkasanWaktu' => $conflict['ringkasanWaktu'],
            ],
            'proyek' => [
                $this->geminiProject($projectA),
                $this->geminiProject($projectB),
            ],
            'saranTanggalAman' => [
                [
                    'projectId' => $projectA['id'],
                    'instansi' => $projectA['instansi'],
                    'saran' => $suggestionsA,
                ],
                [
                    'projectId' => $projectB['id'],
                    'instansi' => $projectB['instansi'],
                    'saran' => $suggestionsB,
                ],
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $project
     * @return array<string, mixed>
     */
    private function geminiProject(array $project): array
    {
        return [
            'id' => $project['id'],
            'instansi' => $project['instansi'],
            'jenisPekerjaan' => $project['jenisPekerjaan'],
            'jenisLabel' => $project['jenisLabel'],
            'ruasJalan' => $project['ruasJalan'],
            'tanggalMulai' => $project['tanggalMulai'],
            'tanggalSelesai' => $project['tanggalSelesai'],
            'statusIzin' => $project['statusIzin'],
            'statusPelaksanaan' => $project['statusPelaksanaan'],
            'progres' => $project['progres'],
            'dampakLabel' => $project['dampakLabel'],
        ];
    }

    private function coreSystemPrompt(): string
    {
        return implode("\n", [
            'Anda adalah asisten koordinasi infrastruktur kota Makassar.',
            'Keluarkan HANYA JSON valid sesuai skema, tanpa markdown dan tanpa teks tambahan.',
            'Jangan menentukan ada atau tidaknya konflik; konflik sudah diberikan oleh detektor.',
            'Jangan mengarang fakta, instansi, atau tanggal. Tanggal usulan hanya boleh diambil persis dari saran tanggal aman yang diberikan.',
            'Jangan membuat keputusan final dan gunakan bahasa Indonesia yang lugas.',
            'Skema: {"ringkasan":string,"opsi1":{"judul":string,"uraian":string,"langkah":string[],"syarat":string[]},"opsi2":{"judul":string,"uraian":string,"urutanKerja":[{"instansi":string,"mulai":"YYYY-MM-DD","selesai":"YYYY-MM-DD","catatan":string}]},"pertimbangan":[{"aspek":string,"catatan":string}]}.',
            'Untuk opsi2, urutanKerja hanya boleh berisi instansi yang terlibat dan tanggal yang ada di saranTanggalAman. Opsi1 tidak wajib mengubah tanggal.',
            'Pertimbangan wajib mencakup Kesiapan izin, Kebutuhan teknis, Akses warga, dan Ketersediaan tim.',
        ]);
    }

    private function perspectiveSystemPrompt(): string
    {
        return implode("\n", [
            'Anda adalah asisten koordinasi infrastruktur kota Makassar yang menyusun sudut pandang untuk satu peran.',
            'Keluarkan HANYA JSON valid sesuai skema tanpa markdown.',
            'Skema: {"sudutPandang":string,"ringkasan":string,"prioritas":string[],"risiko":string[],"langkahUntukPeran":string[],"pertanyaanUntukPihakLain":string[]}.',
            'Blok ini TIDAK boleh memuat tanggal atau jadwal baru dan tidak boleh bertentangan dengan rekomendasi inti.',
            'Jangan menyatakan fakta teknis spesifik yang tidak ada di masukan; sampaikan sebagai pertimbangan untuk dikonfirmasi tim teknis.',
            'Isi sudutPandang dengan kode peran yang diberikan. Jangan memuat nama atau kontak PIC.',
        ]);
    }

    /**
     * @param  array<string, mixed>  $context
     * @return array<string, mixed>
     */
    private function callGemini(string $systemPrompt, array $context): array
    {
        $response = Http::withToken((string) config('services.sumopod.key'))
            ->acceptJson()
            ->timeout(20)
            ->retry(2, 150, throw: false)
            ->post((string) config('services.sumopod.url'), [
                'model' => (string) config('services.sumopod.model'),
                'messages' => [
                    ['role' => 'system', 'content' => $systemPrompt],
                    ['role' => 'user', 'content' => json_encode($context, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)],
                ],
                'temperature' => 0.3,
                'response_format' => ['type' => 'json_object'],
            ]);

        if (! $response->successful()) {
            throw new RuntimeException('Gemini request failed with status '.$response->status());
        }

        $content = data_get($response->json(), 'choices.0.message.content');

        if (! is_string($content) || trim($content) === '') {
            throw new RuntimeException('Gemini returned empty content.');
        }

        $content = trim($content);
        $content = preg_replace('/^```(?:json)?\s*|\s*```$/i', '', $content) ?? $content;
        $decoded = json_decode($content, true);

        if (! is_array($decoded)) {
            throw new RuntimeException('Gemini returned invalid JSON.');
        }

        return $decoded;
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  list<string>  $allowedInstansi
     * @return array<string, mixed>
     */
    private function validateCore(array $data, array $allowedInstansi): array
    {
        $ringkasan = $data['ringkasan'] ?? null;
        $opsi1 = $data['opsi1'] ?? null;
        $opsi2 = $data['opsi2'] ?? null;
        $pertimbangan = $data['pertimbangan'] ?? null;

        if (! is_string($ringkasan) || trim($ringkasan) === '' || ! is_array($opsi1) || ! is_array($opsi2) || ! is_array($pertimbangan)) {
            throw new RuntimeException('Gemini core output does not match the required schema.');
        }

        $cleanOpsi1 = [
            'judul' => $this->requiredString($opsi1['judul'] ?? null, 'opsi1.judul'),
            'uraian' => $this->requiredString($opsi1['uraian'] ?? null, 'opsi1.uraian'),
            'langkah' => $this->stringList($opsi1['langkah'] ?? null, 'opsi1.langkah'),
            'syarat' => $this->stringList($opsi1['syarat'] ?? null, 'opsi1.syarat'),
        ];

        $urutanKerja = [];

        if (! is_array($opsi2['urutanKerja'] ?? null)) {
            throw new RuntimeException('opsi2.urutanKerja must be an array.');
        }

        foreach ($opsi2['urutanKerja'] as $item) {
            if (! is_array($item)) {
                throw new RuntimeException('opsi2.urutanKerja item must be an object.');
            }

            $instansi = $this->requiredString($item['instansi'] ?? null, 'opsi2.urutanKerja.instansi');

            if (! in_array($instansi, $allowedInstansi, true)) {
                throw new RuntimeException('Gemini proposed an unknown instansi.');
            }

            $mulai = $this->requiredDate($item['mulai'] ?? null);
            $selesai = $this->requiredDate($item['selesai'] ?? null);

            if ($selesai < $mulai) {
                throw new RuntimeException('Gemini proposed an invalid date range.');
            }

            $urutanKerja[] = [
                'instansi' => $instansi,
                'mulai' => $mulai,
                'selesai' => $selesai,
                'catatan' => is_string($item['catatan'] ?? null) ? trim($item['catatan']) : '',
            ];
        }

        $cleanPertimbangan = [];

        foreach ($pertimbangan as $item) {
            if (! is_array($item)) {
                throw new RuntimeException('pertimbangan item must be an object.');
            }

            $cleanPertimbangan[] = [
                'aspek' => $this->requiredString($item['aspek'] ?? null, 'pertimbangan.aspek'),
                'catatan' => $this->requiredString($item['catatan'] ?? null, 'pertimbangan.catatan'),
            ];
        }

        return [
            'ringkasan' => trim($ringkasan),
            'opsi1' => $cleanOpsi1,
            'opsi2' => [
                'judul' => $this->requiredString($opsi2['judul'] ?? null, 'opsi2.judul'),
                'uraian' => $this->requiredString($opsi2['uraian'] ?? null, 'opsi2.uraian'),
                'urutanKerja' => $urutanKerja,
            ],
            'pertimbangan' => $cleanPertimbangan,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<string, mixed>  $projectA
     * @param  array<string, mixed>  $projectB
     * @param  list<array<string, mixed>>  $suggestionsA
     * @param  list<array<string, mixed>>  $suggestionsB
     */
    private function assertDatesFromSuggestions(
        array $data,
        array $projectA,
        array $projectB,
        array $suggestionsA,
        array $suggestionsB,
    ): void {
        $allowedByInstansi = [
            $projectA['instansi'] => array_map(
                fn (array $item): string => $item['tanggalMulai'].'|'.$item['tanggalSelesai'],
                $suggestionsA,
            ),
            $projectB['instansi'] => array_map(
                fn (array $item): string => $item['tanggalMulai'].'|'.$item['tanggalSelesai'],
                $suggestionsB,
            ),
        ];

        foreach ($data['opsi2']['urutanKerja'] as $item) {
            $key = $item['mulai'].'|'.$item['selesai'];

            if (! in_array($key, $allowedByInstansi[$item['instansi']] ?? [], true)) {
                throw new RuntimeException('Gemini proposed dates outside the safe date suggestions.');
            }
        }
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<string, mixed>  $projectA
     * @param  array<string, mixed>  $projectB
     * @param  list<array<string, mixed>>  $projects
     * @return array{konflikBaru: bool, rincian: list<string>}
     */
    private function validateProposedSchedule(array $data, array $projectA, array $projectB, array $projects): array
    {
        if ($data['opsi2']['urutanKerja'] === []) {
            return ['konflikBaru' => false, 'rincian' => []];
        }

        $trials = [];

        foreach ($data['opsi2']['urutanKerja'] as $item) {
            $project = $item['instansi'] === $projectA['instansi'] ? $projectA : $projectB;
            $trials[$project['id']] = array_replace($project, [
                'tanggalMulai' => $item['mulai'],
                'tanggalSelesai' => $item['selesai'],
            ]);
        }

        $trialProjects = array_map(
            fn (array $project): array => $trials[$project['id']] ?? $project,
            $projects,
        );

        $detector = new ConflictDetector;
        $found = [];

        foreach ($trials as $trial) {
            $others = array_values(array_filter(
                $trialProjects,
                fn (array $project): bool => $project['id'] !== $trial['id'],
            ));

            foreach ($detector->detect($trial, $others) as $conflict) {
                if (isset($conflict['projectAId'], $conflict['projectBId'])
                    && isset($trials[$conflict['projectAId']], $trials[$conflict['projectBId']])
                    && $conflict['projectAId'] !== $trial['id']
                    && $conflict['projectBId'] !== $trial['id']) {
                    continue;
                }

                $found[$conflict['id']] = $conflict;
            }
        }

        $rincian = [];

        foreach ($found as $conflict) {
            $rincian[] = $conflict['tipeLabel'].' dengan '.$conflict['instansiA'].' / '.$conflict['instansiB']
                .' di '.$conflict['ruasJalan'].' (jarak '.$conflict['jarakM'].' m)';
        }

        return [
            'konflikBaru' => $rincian !== [],
            'rincian' => array_values(array_unique($rincian)),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array{konflikBaru: bool, rincian: list<string>}  $validation
     * @return array<string, mixed>
     */
    private function buildResult(
        array $data,
        array $validation,
        string $source,
        ?string $model,
        string $generatedAt,
        string $inputHash,
    ): array {
        return [
            'source' => $source,
            'model' => $model,
            'generatedAt' => $generatedAt,
            'inputHash' => $inputHash,
            'data' => $data,
            'validasiAlgoritma' => $validation,
            'stale' => false,
            'error' => null,
        ];
    }

    /**
     * @param  array<string, mixed>  $conflict
     * @param  array<string, mixed>  $projectA
     * @param  array<string, mixed>  $projectB
     * @param  list<array<string, mixed>>  $suggestionsA
     * @param  list<array<string, mixed>>  $suggestionsB
     * @return array<string, mixed>
     */
    private function fallbackCore(
        array $conflict,
        array $projectA,
        array $projectB,
        array $suggestionsA,
        array $suggestionsB,
        string $today,
    ): array {
        $preferred = in_array($projectB['statusPelaksanaan'] ?? null, ['DIRENCANAKAN', null], true)
            && $suggestionsB !== []
            ? ['project' => $projectB, 'suggestions' => $suggestionsB]
            : ['project' => $projectA, 'suggestions' => $suggestionsA];

        if ($preferred['suggestions'] === []) {
            $preferred = ['project' => $projectA, 'suggestions' => $suggestionsA];
        }

        $urutanKerja = [];
        $safeSuggestion = null;

        if ($preferred['suggestions'] !== []) {
            $safeSuggestion = collect($preferred['suggestions'])
                ->first(fn (array $item): bool => $item['label'] === 'Bebas semua konflik')
                ?? $preferred['suggestions'][0];

            $urutanKerja[] = [
                'instansi' => $preferred['project']['instansi'],
                'mulai' => $safeSuggestion['tanggalMulai'],
                'selesai' => $safeSuggestion['tanggalSelesai'],
                'catatan' => $safeSuggestion['catatan'],
            ];
        }

        $agencyA = $this->instansiLabel($projectA['instansi']);
        $agencyB = $this->instansiLabel($projectB['instansi']);
        $scheduleNote = $safeSuggestion !== null
            ? 'Penyesuaian jadwal '.$agencyB.' ke '.$this->formatDateId($safeSuggestion['tanggalMulai']).' - '.$this->formatDateId($safeSuggestion['tanggalSelesai'])
                .' memberi ruang kerja yang lebih aman berdasarkan saran detektor.'
            : 'Koordinasi lapangan diperlukan karena jadwal salah satu pihak belum dapat digeser tanpa konfirmasi teknis.';

        $ringkasan = 'Terdapat '.strtolower($conflict['tipeLabel']).' antara '.$agencyA.' dan '.$agencyB
            .' di '.$conflict['ruasJalan'].' dengan jarak koridor '.$conflict['jarakM'].' m ('.$conflict['ringkasanWaktu'].'). '
            .$scheduleNote;

        $opsi1Description = 'Gabungkan tahapan galian yang berdekatan dalam satu rangkaian kerja agar ruas '.$conflict['ruasJalan']
            .' hanya dibuka dan dipulihkan sekali. Kesepakatan ini tidak wajib mengubah tanggal.';
        $opsi2Description = 'Atur ulang urutan dan rentang waktu pekerjaan '.$projectA['nama'].' ('.$agencyA.') dan '
            .$projectB['nama'].' ('.$agencyB.') mengikuti saran tanggal aman dari detektor.';

        return [
            'ringkasan' => $ringkasan,
            'opsi1' => [
                'judul' => 'Koordinasi Dig Once',
                'uraian' => $opsi1Description,
                'langkah' => [
                    'Sepakati satu titik koordinasi lapangan dan urutan pembukaan ruas oleh '.$agencyA.' dan '.$agencyB.'.',
                    'Satukan jadwal galian pada segmen berdekatan '.$conflict['jarakM'].' m agar pemulihan permukaan cukup dilakukan sekali.',
                    'Catat pembagian biaya dan penanggung jawab pemulihan jalan dalam berita acara koordinasi.',
                ],
                'syarat' => [
                    'Konfirmasi ketersediaan jaringan dan utilitas bawah tanah dari kedua instansi.',
                    'Persetujuan teknis pemilik ruas serta rencana pengaturan dampak akses warga.',
                ],
            ],
            'opsi2' => [
                'judul' => 'Penyesuaian jadwal',
                'uraian' => $opsi2Description,
                'urutanKerja' => $urutanKerja,
            ],
            'pertimbangan' => [
                [
                    'aspek' => 'Kesiapan izin',
                    'catatan' => 'Periksa status izin '.$agencyA.' ('.$this->izinLabel($projectA['statusIzin']).') dan '.$agencyB.' ('.$this->izinLabel($projectB['statusIzin']).') sebelum jadwal baru dijalankan.',
                ],
                [
                    'aspek' => 'Kebutuhan teknis',
                    'catatan' => 'Pastikan kedalaman galian, posisi jaringan, dan kebutuhan pemulihan jalan dapat disatukan atau diurutkan tanpa merusak pekerjaan lain.',
                ],
                [
                    'aspek' => 'Akses warga',
                    'catatan' => 'Tinjau dampak '.$this->dampakLabel($projectA['dampakLabel']).' dan '.$this->dampakLabel($projectB['dampakLabel']).' terhadap akses warga di '.$conflict['ruasJalan'].'.',
                ],
                [
                    'aspek' => 'Ketersediaan tim',
                    'catatan' => 'Konfirmasi kesiapan tim dan peralatan '.$agencyA.' serta '.$agencyB.' pada rentang tanggal yang diusulkan.',
                ],
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $conflict
     * @param  array<string, mixed>  $projectA
     * @param  array<string, mixed>  $projectB
     * @return array<string, mixed>
     */
    private function fallbackPerspective(string $role, array $conflict, array $projectA, array $projectB): array
    {
        $otherAgency = $role === $projectA['instansi'] ? $projectB['instansi'] : $projectA['instansi'];
        $otherLabel = $this->instansiLabel($otherAgency);
        $ownLabel = $this->instansiLabel($role === 'PEMKOT' ? $projectA['instansi'] : $role);

        $roleContext = match ($role) {
            'DINAS_PU' => [
                'ringkasan' => 'Sebagai pemilik ruas jalan, prioritas Dinas PU adalah menjaga urutan pemulihan permukaan dan mutu jalan di '.$conflict['ruasJalan'].'.',
                'prioritas' => ['Jaga kualitas permukaan setelah galian', 'Pastikan jendela pengaspalan tidak terganggu', 'Koordinasikan urutan kerja dengan '.$otherLabel],
                'risiko' => ['Pembongkaran ulang lapisan jalan bila galian dilakukan setelah pemulihan', 'Kemacetan berulang bila ruas dibuka lebih dari sekali'],
                'langkahUntukPeran' => ['Minta rencana teknis dan kedalaman galian dari pihak lain', 'Tentukan apakah pekerjaan dapat disatukan sebelum pemulihan jalan', 'Catat syarat teknis pada tinjauan teknis Dinas PU'],
                'pertanyaanUntukPihakLain' => ['Apakah galian dapat dilakukan bersamaan sebelum pemulihan permukaan?', 'Berapa lama waktu pemulihan yang dibutuhkan setelah galian selesai?'],
            ],
            'PDAM' => [
                'ringkasan' => 'Sebagai pengelola jaringan air, PDAM perlu menjaga kontinuitas layanan dan keamanan pipa di sekitar '.$conflict['ruasJalan'].'.',
                'prioritas' => ['Lindungi jaringan pipa dari getaran dan galian berdekatan', 'Jaga kontinuitas layanan air warga', 'Selaraskan urutan galian dengan '.$otherLabel],
                'risiko' => ['Gangguan layanan air bila pipa terdampak pekerjaan pihak lain', 'Keterlambatan pemulihan bila pekerjaan dilakukan berulang'],
                'langkahUntukPeran' => ['Konfirmasi jalur dan kedalaman pipa eksisting', 'Siapkan rencana pengalihan pasokan sementara', 'Bahas urutan kerja dengan '.$otherLabel],
                'pertanyaanUntukPihakLain' => ['Apakah pekerjaan dapat menghindari zona pipa utama?', 'Bagaimana rencana perlindungan pipa selama galian berlangsung?'],
            ],
            'PLN' => [
                'ringkasan' => 'Sebagai pengelola jaringan listrik, PLN memprioritaskan keselamatan kerja dan keandalan pasokan di sekitar '.$conflict['ruasJalan'].'.',
                'prioritas' => ['Cegah kerusakan kabel dan risiko keselamatan', 'Jaga keandalan pasokan listrik', 'Koordinasikan batas aman galian dengan '.$otherLabel],
                'risiko' => ['Bahaya keselamatan bila galian terlalu dekat dengan kabel', 'Gangguan pasokan bila kabel terdampak', 'Pekerjaan berulang di ruas yang sama'],
                'langkahUntukPeran' => ['Verifikasi posisi kabel dan batas aman galian', 'Tetapkan prosedur keselamatan kerja bersama', 'Catat kebutuhan pengawasan lapangan'],
                'pertanyaanUntukPihakLain' => ['Apakah tersedia gambar kerja yang menunjukkan jarak aman terhadap kabel?', 'Kapan pengawasan bersama dapat dilakukan?'],
            ],
            'ISP' => [
                'ringkasan' => 'Sebagai pengelola fiber optik, ISP dapat memanfaatkan peluang galian bersama sambil menjaga kualitas jaringan di '.$conflict['ruasJalan'].'.',
                'prioritas' => ['Manfaatkan peluang menumpang galian', 'Lindungi ducting dan kabel fiber optik', 'Selaraskan jadwal dengan '.$otherLabel],
                'risiko' => ['Biaya galian berulang bila peluang kerja bersama terlewat', 'Kerusakan fiber optik bila koordinasi teknis kurang'],
                'langkahUntukPeran' => ['Ajukan kebutuhan ducting dan ruang kerja', 'Konfirmasi kesiapan izin dan material', 'Bahas opsi berbagi galian dengan '.$otherLabel],
                'pertanyaanUntukPihakLain' => ['Apakah galian dapat menampung ducting tambahan untuk fiber optik?', 'Apakah jadwal dapat diselaraskan tanpa mengganggu layanan?'],
            ],
            default => [
                'ringkasan' => 'Sebagai fasilitator kota, Pemkot menekankan keselamatan warga, kelancaran lalu lintas, dan koordinasi lintas instansi di '.$conflict['ruasJalan'].'.',
                'prioritas' => ['Kurangi pembukaan ruas berulang', 'Lindungi akses warga dan keselamatan lalu lintas', 'Pastikan keputusan tercatat dan disepakati semua pihak'],
                'risiko' => ['Dampak akses warga yang berlarut-larut', 'Konflik berkepanjangan bila tidak ada keputusan bersama'],
                'langkahUntukPeran' => ['Fasilitasi pertemuan teknis antara '.$ownLabel.' dan '.$otherLabel, 'Minta setiap instansi mencatat tanggapan pada halaman rekomendasi', 'Pantau kesepakatan hingga jadwal diterapkan'],
                'pertanyaanUntukPihakLain' => ['Apa syarat teknis yang masih menjadi penghambat kesepakatan?', 'Kapan kesiapan tim dan izin dapat dikonfirmasi?'],
            ],
        };

        return [
            'sudutPandang' => $role,
            'ringkasan' => $roleContext['ringkasan'],
            'prioritas' => array_values($roleContext['prioritas']),
            'risiko' => array_values($roleContext['risiko']),
            'langkahUntukPeran' => array_values($roleContext['langkahUntukPeran']),
            'pertanyaanUntukPihakLain' => array_values($roleContext['pertanyaanUntukPihakLain']),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function validatePerspective(array $data, string $role): array
    {
        return [
            'sudutPandang' => $this->requiredString($data['sudutPandang'] ?? null, 'sudutPandang'),
            'ringkasan' => $this->requiredString($data['ringkasan'] ?? null, 'ringkasan'),
            'prioritas' => $this->stringList($data['prioritas'] ?? null, 'prioritas'),
            'risiko' => $this->stringList($data['risiko'] ?? null, 'risiko'),
            'langkahUntukPeran' => $this->stringList($data['langkahUntukPeran'] ?? null, 'langkahUntukPeran'),
            'pertanyaanUntukPihakLain' => $this->stringList($data['pertanyaanUntukPihakLain'] ?? null, 'pertanyaanUntukPihakLain'),
        ];
    }

    private function requiredString(mixed $value, string $field): string
    {
        if (! is_string($value) || trim($value) === '') {
            throw new RuntimeException($field.' must be a non-empty string.');
        }

        return trim($value);
    }

    /**
     * @return list<string>
     */
    private function stringList(mixed $value, string $field): array
    {
        if (! is_array($value)) {
            throw new RuntimeException($field.' must be an array.');
        }

        $items = [];

        foreach ($value as $item) {
            if (! is_string($item) || trim($item) === '') {
                throw new RuntimeException($field.' must contain non-empty strings.');
            }

            $items[] = trim($item);
        }

        return $items;
    }

    private function requiredDate(mixed $value): string
    {
        if (! is_string($value) || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            throw new RuntimeException('Invalid date in Gemini output.');
        }

        $date = CarbonImmutable::createFromFormat('Y-m-d', $value, 'Asia/Makassar');

        if ($date === false || $date->format('Y-m-d') !== $value) {
            throw new RuntimeException('Invalid date in Gemini output.');
        }

        return $value;
    }

    private function perspectiveRoleLabel(string $role): string
    {
        return match ($role) {
            'DINAS_PU' => 'Dinas PU',
            'PDAM' => 'PDAM',
            'PLN' => 'PLN',
            'ISP' => 'ISP',
            default => 'Pemkot',
        };
    }

    private function instansiLabel(string $instansi): string
    {
        return match ($instansi) {
            'DINAS_PU' => 'Dinas PU',
            'PDAM' => 'PDAM',
            'PLN' => 'PLN',
            'ISP' => 'ISP',
            'PEMKOT', 'ADMIN_PEMKOT' => 'Pemkot',
            default => $instansi,
        };
    }

    private function izinLabel(?string $status): string
    {
        return match ($status) {
            'BERIZIN' => 'berizin',
            'DALAM_PENGAJUAN' => 'dalam pengajuan',
            'PERLU_REVISI' => 'perlu revisi',
            default => 'belum tercatat',
        };
    }

    private function dampakLabel(?string $label): string
    {
        return $label !== null && $label !== '' ? strtolower($label) : 'tidak ada gangguan';
    }

    private function formatDateId(string $date): string
    {
        return CarbonImmutable::createFromFormat('Y-m-d', $date, 'Asia/Makassar')
            ->locale('id')
            ->translatedFormat('d M Y');
    }
}
