<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\Conflict;
use App\Models\User;
use App\Services\AgencyNotifier;
use App\Services\CoordinationService;
use App\Services\GeminiRecommendationService;
use App\Services\ProjectRegistry;
use App\Support\Instansi;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class KonflikController extends Controller
{
    private const STATUS_LABEL = [
        'BARU' => 'Konflik baru',
        'DALAM_KOORDINASI' => 'Dalam koordinasi',
        'DISEPAKATI' => 'Disepakati',
        'TERSELESAIKAN' => 'Terselesaikan',
    ];

    private const LEVEL_LABEL = [
        'TINGGI' => 'Tinggi / merah',
        'UNGU' => 'Potensi ungu',
        'SEDANG' => 'Sedang / kuning',
    ];

    private const REVIEW_LABEL = [
        'MENUNGGU' => 'Menunggu konfirmasi',
        'SEPAKAT' => 'Sepakat',
        'MINTA_PENYESUAIAN' => 'Minta penyesuaian',
    ];

    public function __construct(
        private readonly ProjectRegistry $registry,
        private readonly CoordinationService $coordination,
        private readonly AgencyNotifier $notifier,
        private readonly GeminiRecommendationService $gemini,
    ) {}

    public function index(Request $request): Response
    {
        return $this->renderWorkspace($request, $request->query('konflik'), 'konflik/index');
    }

    public function show(Request $request, string $konflikId): Response
    {
        return $this->renderWorkspace($request, $konflikId, 'konflik/show');
    }

    public function recommendation(Request $request, string $konflikId): Response
    {
        [$roleEnum, $instansi, $isAdmin] = $this->roleContext($request);
        $today = $this->registry->hariIni();
        $projects = $this->registry->projects();
        $allConflicts = $this->registry->conflicts();
        $conflict = $this->resolveScopedConflict($allConflicts, $konflikId, $roleEnum, $isAdmin);
        $detail = $this->conflictDetail($conflict, $projects);

        $payload = $this->recommendationPayload($detail, $projects, $roleEnum, $instansi, $isAdmin, $today);

        return Inertia::render('rekomendasi/show', [
            'today' => $today->format('Y-m-d'),
            'role' => $roleEnum->value,
            'roleLabel' => $roleEnum->shortLabel(),
            'isAdmin' => $isAdmin,
            'conflict' => $detail,
            ...$payload,
        ]);
    }

    public function recommendationIndex(Request $request): RedirectResponse
    {
        [$roleEnum, , $isAdmin] = $this->roleContext($request);
        $today = $this->registry->hariIni();
        $projects = $this->registry->projects();
        $conflicts = $this->scopedConflicts($this->registry->conflicts(), $roleEnum, $isAdmin);
        $conflicts = $this->sortConflicts($conflicts);

        if ($conflicts === []) {
            return redirect()->route('konflik.index');
        }

        return redirect()->route('rekomendasi.show', ['konflikId' => $conflicts[0]['id']]);
    }

    public function submitCoordination(Request $request, string $konflikId): RedirectResponse
    {
        $conflict = $this->scopedModel($request, $konflikId);
        $option = (int) $request->validate([
            'option' => ['required', 'integer', 'in:1,2'],
        ])['option'];

        $sequence = $option === 2 ? $this->proposedSequence($konflikId) : [];

        if ($option === 2 && $sequence === []) {
            return back()->with('error', 'Usulan jadwal belum tersedia. Buat ulang rekomendasi lalu ajukan kembali.');
        }

        $this->coordination->ajukan($conflict, $this->actor($request), $option, $sequence);

        return back()->with('success', 'Pengajuan koordinasi Opsi '.$option.' dikirim. Instansi lain diminta memberi tanggapan.');
    }

    public function approveProposal(Request $request, string $konflikId): RedirectResponse
    {
        $conflict = $this->scopedModel($request, $konflikId, agenciesOnly: true);

        return back()->with('success', $this->coordination->setujui($conflict, $this->actor($request))
            ? 'Semua instansi sepakat. Konflik ditandai Disepakati.'
            : 'Persetujuan tersimpan. Menunggu tanggapan instansi lainnya.');
    }

    public function requestAdjustment(Request $request, string $konflikId): RedirectResponse
    {
        $conflict = $this->scopedModel($request, $konflikId, agenciesOnly: true);
        $validated = $request->validate([
            'alasan' => ['required', 'string', 'min:3', 'max:500'],
        ], [
            'alasan.required' => 'Alasan penyesuaian wajib diisi.',
            'alasan.min' => 'Alasan penyesuaian terlalu singkat.',
            'alasan.max' => 'Alasan penyesuaian maksimal 500 karakter.',
        ]);

        $this->coordination->mintaPenyesuaian($conflict, $this->actor($request), trim((string) $validated['alasan']));

        return back()->with('success', 'Permintaan penyesuaian dikirim ke instansi pengaju.');
    }

    public function saveTechnicalReview(Request $request, string $konflikId): RedirectResponse
    {
        [$roleEnum] = $this->roleContext($request);
        $conflict = $this->scopedModel($request, $konflikId);

        abort_unless($roleEnum === UserRole::DINAS_PU, 403);

        $validated = $request->validate([
            'sikap' => ['required', 'string', 'in:MENDUKUNG,MENDUKUNG_DENGAN_SYARAT,KEBERATAN'],
            'catatan' => ['nullable', 'required_unless:sikap,MENDUKUNG', 'string', 'max:500'],
        ], [
            'sikap.required' => 'Pilih sikap tinjauan teknis.',
            'sikap.in' => 'Sikap tinjauan teknis tidak valid.',
            'catatan.required_unless' => 'Catatan wajib diisi untuk dukungan bersyarat atau keberatan.',
            'catatan.max' => 'Catatan maksimal 500 karakter.',
        ]);
        $catatan = trim((string) ($validated['catatan'] ?? ''));

        $this->coordination->simpanTinjauanTeknis(
            $conflict,
            $this->actor($request),
            $validated['sikap'],
            $catatan === '' ? null : $catatan,
        );

        return back()->with('success', 'Tinjauan teknis Dinas PU tersimpan.');
    }

    public function regenerateRecommendation(Request $request, string $konflikId): RedirectResponse
    {
        [$roleEnum, , $isAdmin] = $this->roleContext($request);
        $today = $this->registry->hariIni();
        $projects = $this->registry->projects();
        $conflict = $this->resolveScopedConflict($this->registry->conflicts(), $konflikId, $roleEnum, $isAdmin);
        $detail = $this->conflictDetail($conflict, $projects);

        $result = $this->gemini->core(
            $detail,
            $detail['projectA'],
            $detail['projectB'],
            $projects,
            $today->format('Y-m-d'),
            true,
        );

        if ($result['error'] !== null) {
            return back()->with('error', (string) $result['error']);
        }

        return back()->with('success', $result['source'] === 'gemini'
            ? 'Rekomendasi Gemini berhasil dibuat ulang.'
            : 'Pratinjau rekomendasi dibuat ulang. Konfigurasikan SECRET_SUMO_POD_API_KEY untuk memakai Gemini.');
    }

    public function applySchedule(Request $request, string $konflikId): RedirectResponse
    {
        [, $instansi] = $this->roleContext($request);
        $conflict = $this->scopedModel($request, $konflikId, agenciesOnly: true);

        if ($conflict->opsi_dipilih !== 2) {
            return back()->with('error', 'Penerapan jadwal hanya tersedia untuk kesepakatan Opsi 2.');
        }

        $preview = $this->applyPreview($this->detailFor($konflikId), $conflict, $instansi);

        if ($preview === null) {
            return back()->with('error', 'Tidak ada usulan perubahan jadwal untuk proyek instansi Anda.');
        }

        $this->registry->terapkanJadwal(
            $conflict,
            $preview['projectId'],
            $preview['newMulai'],
            $preview['newSelesai'],
            $request->user(),
        );

        return back()->with('success', 'Jadwal '.$preview['projectNama'].' diterapkan. Detektor dijalankan ulang untuk memeriksa dampaknya.');
    }

    private function actor(Request $request): User
    {
        $user = $request->user();
        abort_if($user === null, 403);

        return $user;
    }

    /**
     * Konflik yang boleh ditindak pengguna ini.
     *
     * @param  bool  $agenciesOnly  Admin Pemkot hanya memfasilitasi, tidak ikut menyetujui.
     */
    private function scopedModel(Request $request, string $konflikId, bool $agenciesOnly = false): Conflict
    {
        [, $instansi, $isAdmin] = $this->roleContext($request);
        $conflict = Conflict::denganKode($konflikId);

        abort_if($conflict === null, 404);
        abort_unless(in_array($instansi, $conflict->pihak(), true) || ($isAdmin && ! $agenciesOnly), 403);

        return $conflict;
    }

    /**
     * @return array<string, mixed>
     */
    private function detailFor(string $konflikId): array
    {
        $conflict = $this->findConflict($this->registry->conflicts(), $konflikId);
        abort_if($conflict === null, 404);

        return $this->conflictDetail($conflict, $this->registry->projects());
    }

    /**
     * Jadwal Opsi 2 dari rekomendasi yang tersimpan.
     *
     * @return list<array<string, mixed>>
     */
    private function proposedSequence(string $konflikId): array
    {
        $detail = $this->detailFor($konflikId);
        $core = $this->gemini->core(
            $detail,
            $detail['projectA'],
            $detail['projectB'],
            $this->registry->projects(),
            $this->registry->hariIni()->format('Y-m-d'),
        );

        // Hasil cadangan bisa memuat tanggal yang sudah tidak aman untuk keadaan sekarang.
        if ($core['stale']) {
            return [];
        }

        return array_values($core['data']['opsi2']['urutanKerja'] ?? []);
    }

    private function renderWorkspace(Request $request, ?string $requestedId, string $component): Response
    {
        [$roleEnum, $instansi, $isAdmin] = $this->roleContext($request);
        $today = $this->registry->hariIni();
        $projects = $this->registry->projects();
        $scoped = $this->sortConflicts($this->scopedConflicts(
            $this->registry->conflicts(),
            $roleEnum,
            $isAdmin,
        ));
        $details = array_map(fn (array $conflict): array => $this->conflictDetail($conflict, $projects), $scoped);
        $selected = null;

        if ($requestedId !== null) {
            $foundGlobally = collect($details)->firstWhere('id', $requestedId);
            abort_if($foundGlobally === null && $this->findConflict($this->registry->conflicts(), $requestedId) !== null, 403);
            abort_if($foundGlobally === null, 404);
            $selected = $foundGlobally;
        } elseif ($details !== []) {
            $selected = $details[0];
        }

        return Inertia::render($component, [
            'today' => $today->format('Y-m-d'),
            'role' => $roleEnum->value,
            'roleLabel' => $roleEnum->shortLabel(),
            'instansi' => $instansi,
            'isAdmin' => $isAdmin,
            'conflicts' => $details,
            'selectedConflict' => $selected,
            'roleVariant' => $this->roleVariant($roleEnum, $details, $projects, $today),
        ]);
    }

    /**
     * @param  array<string, mixed>  $detail
     * @param  list<array<string, mixed>>  $projects
     * @return array<string, mixed>
     */
    private function recommendationPayload(
        array $detail,
        array $projects,
        UserRole $roleEnum,
        string $instansi,
        bool $isAdmin,
        CarbonImmutable $today,
    ): array {
        $conflict = Conflict::denganKode($detail['id']);
        abort_if($conflict === null, 404);

        $masukan = [$detail, $detail['projectA'], $detail['projectB'], $projects, $today->format('Y-m-d')];
        $inti = fn (): array => $this->gemini->core(...$masukan);
        $sudutPandang = fn (): array => $this->perspectivePresentation($this->gemini->perspective(
            $instansi,
            $inti(),
            $detail,
            $detail['projectA'],
            $detail['projectB'],
        ), $roleEnum, $instansi);

        // Gemini butuh beberapa detik, jadi halaman tampil dulu dan hasilnya menyusul.
        // Yang sudah tersimpan langsung dikirim agar tidak berkedip setiap ada aksi.
        $intiTersimpan = $this->gemini->coreTersimpan(...$masukan);
        $sudutPandangTersimpan = $intiTersimpan === null
            ? null
            : $this->gemini->perspectiveTersimpan($instansi, $intiTersimpan['inputHash']);

        $agencies = $conflict->pihak();
        $adjustmentPending = $conflict->dimintaPenyesuaian();
        $status = $conflict->status;
        $submittedBy = $conflict->diajukan_oleh;
        $activeSubmission = $status === 'DALAM_KOORDINASI';
        $isParty = ! $isAdmin && in_array($instansi, $agencies, true);

        $canSubmit = ! in_array($status, ['DISEPAKATI', 'TERSELESAIKAN'], true)
            && ($isAdmin || $isParty)
            && (! $activeSubmission || $adjustmentPending);
        $canRespond = $isParty && $submittedBy !== $instansi && $activeSubmission && ! $adjustmentPending;
        $hasAgreed = $conflict->reviews->where('instansi', $instansi)->contains('status', 'SEPAKAT');
        $applyPreview = $isParty && $status === 'DISEPAKATI'
            ? $this->applyPreview($detail, $conflict, $instansi)
            : null;

        $canApplySchedule = $applyPreview !== null
            && ($applyPreview['oldMulai'] !== $applyPreview['newMulai']
                || $applyPreview['oldSelesai'] !== $applyPreview['newSelesai']);

        $technicalReview = is_array($detail['tinjauanTeknis'] ?? null)
            ? $detail['tinjauanTeknis']
            : null;

        return [
            'recommendation' => $intiTersimpan !== null
                ? $this->recommendationPresentation($intiTersimpan)
                : Inertia::defer(fn (): array => $this->recommendationPresentation($inti()), 'rekomendasi'),
            'perspective' => $sudutPandangTersimpan !== null
                ? $this->perspectivePresentation($sudutPandangTersimpan, $roleEnum, $instansi)
                : Inertia::defer($sudutPandang, 'sudut-pandang'),
            'reviews' => $this->reviewsPayload($conflict),
            'coordination' => [
                'option' => $conflict->opsi_dipilih,
                'optionLabel' => $conflict->opsi_dipilih === null ? null : 'Opsi '.$conflict->opsi_dipilih,
                'submittedBy' => $submittedBy,
                'submittedByLabel' => Instansi::label($submittedBy),
                'submittedAt' => $conflict->diajukan_pada?->toIso8601String(),
                'submittedAtLabel' => $this->formatTimestamp($conflict->diajukan_pada?->toIso8601String()),
                'applied' => array_values($conflict->jadwal_diterapkan ?? []),
                'active' => $activeSubmission,
                'adjustmentPending' => $adjustmentPending,
            ],
            'permissions' => [
                'canSubmit' => $canSubmit,
                'canApprove' => $canRespond && ! $hasAgreed,
                'canRequestAdjustment' => $canRespond,
                'canApplySchedule' => $canApplySchedule,
                'canSaveTechnicalReview' => $roleEnum === UserRole::DINAS_PU && in_array('DINAS_PU', $agencies, true),
                'canRegenerate' => true,
                'actorRole' => $roleEnum->value,
                'actorRoleLabel' => $roleEnum->shortLabel(),
                'actorInstansi' => $instansi,
                'actorIsAdmin' => $isAdmin,
            ],
            'applyPreview' => $applyPreview !== null ? [
                'projectId' => $applyPreview['projectId'],
                'projectNama' => $applyPreview['projectNama'],
                'instansi' => $applyPreview['instansi'],
                'oldMulai' => $applyPreview['oldMulai'],
                'oldSelesai' => $applyPreview['oldSelesai'],
                'newMulai' => $applyPreview['newMulai'],
                'newSelesai' => $applyPreview['newSelesai'],
                'oldLabel' => $this->formatDateId($applyPreview['oldMulai']).' - '.$this->formatDateId($applyPreview['oldSelesai']),
                'newLabel' => $this->formatDateId($applyPreview['newMulai']).' - '.$this->formatDateId($applyPreview['newSelesai']),
            ] : null,
            'technicalReview' => $technicalReview,
            'reviewsNotifications' => $this->notifier->riwayatKonflik($conflict, $instansi),
            'reviewStatusLabels' => self::REVIEW_LABEL,
        ];
    }

    /**
     * @param  array<string, mixed>  $core
     * @return array<string, mixed>
     */
    private function recommendationPresentation(array $core): array
    {
        $generatedAt = $core['generatedAt'] ?? null;
        $generatedLabel = $this->formatTimestamp($generatedAt);
        $source = (string) ($core['source'] ?? 'error');

        $badge = match ($source) {
            'gemini' => 'Disusun oleh Gemini - '.$generatedLabel,
            'demo' => 'Pratinjau simulasi - '.$generatedLabel.' (Gemini belum dikonfigurasi)',
            default => 'Rekomendasi belum tersedia',
        };

        return [
            'source' => $source,
            'model' => $core['model'] ?? null,
            'generatedAt' => $generatedAt,
            'generatedLabel' => $generatedLabel,
            'badge' => $badge,
            'data' => $this->tulisNamaInstansi($core['data'] ?? null),
            'validasiAlgoritma' => $core['validasiAlgoritma'] ?? null,
            'stale' => (bool) ($core['stale'] ?? false),
            'error' => $core['error'] ?? null,
        ];
    }

    /**
     * Gemini kadang menyalin kode `DINAS_PU` ke dalam kalimat. Kolom `instansi`
     * dibiarkan karena nilainya memang kode.
     */
    private function tulisNamaInstansi(mixed $data): mixed
    {
        if (is_string($data)) {
            return str_replace('DINAS_PU', Instansi::label('DINAS_PU'), $data);
        }

        if (! is_array($data)) {
            return $data;
        }

        foreach ($data as $kunci => $nilai) {
            if ($kunci !== 'instansi') {
                $data[$kunci] = $this->tulisNamaInstansi($nilai);
            }
        }

        return $data;
    }

    /**
     * @param  array<string, mixed>  $perspective
     * @return array<string, mixed>
     */
    private function perspectivePresentation(array $perspective, UserRole $roleEnum, string $instansi): array
    {
        $source = (string) ($perspective['source'] ?? 'error');
        $generatedLabel = $this->formatTimestamp($perspective['generatedAt'] ?? null);
        $roleLabel = $perspective['roleLabel'] ?? $roleEnum->shortLabel();

        return [
            'role' => $perspective['role'] ?? $instansi,
            'roleLabel' => $roleLabel,
            'title' => 'Sudut pandang '.$roleLabel,
            'source' => $source,
            'model' => $perspective['model'] ?? null,
            'generatedAt' => $perspective['generatedAt'] ?? null,
            'generatedLabel' => $generatedLabel,
            'badge' => $source === 'gemini'
                ? 'Disusun oleh Gemini - '.$generatedLabel
                : ($source === 'demo' ? 'Pratinjau simulasi - '.$generatedLabel : 'Belum tersedia'),
            'available' => (bool) ($perspective['available'] ?? false),
            'error' => $perspective['error'] ?? null,
            'data' => $this->tulisNamaInstansi($perspective['data'] ?? null),
        ];
    }

    /**
     * @param  array<string, mixed>  $conflict
     * @param  list<array<string, mixed>>  $projects
     * @return array<string, mixed>
     */
    private function conflictDetail(array $conflict, array $projects): array
    {
        $projectsById = collect($projects)->keyBy('id');
        $projectA = $projectsById->get($conflict['projectAId']);
        $projectB = $projectsById->get($conflict['projectBId']);

        abort_if($projectA === null || $projectB === null, 404);

        $interval = null;
        $gapDays = null;
        $overlapStart = max($projectA['tanggalMulai'], $projectB['tanggalMulai']);
        $overlapEnd = min($projectA['tanggalSelesai'], $projectB['tanggalSelesai']);

        if ($overlapStart <= $overlapEnd) {
            $interval = [
                'start' => $overlapStart,
                'end' => $overlapEnd,
                'days' => $this->daysBetween($overlapEnd, $overlapStart) + 1,
                'label' => $this->formatDateId($overlapStart).' - '.$this->formatDateId($overlapEnd),
            ];
        } else {
            $gapDays = $projectA['tanggalSelesai'] < $projectB['tanggalMulai']
                ? $this->daysBetween($projectB['tanggalMulai'], $projectA['tanggalSelesai'])
                : $this->daysBetween($projectA['tanggalMulai'], $projectB['tanggalSelesai']);
        }

        return [
            ...$conflict,
            'instansiALabel' => Instansi::label($conflict['instansiA']),
            'instansiBLabel' => Instansi::label($conflict['instansiB']),
            'tingkatLabel' => self::LEVEL_LABEL[$conflict['tingkat'] ?? ''] ?? (string) ($conflict['tingkat'] ?? ''),
            'statusLabel' => self::STATUS_LABEL[$conflict['status'] ?? ''] ?? (string) ($conflict['status'] ?? ''),
            'projectA' => $this->conflictProject($projectA),
            'projectB' => $this->conflictProject($projectB),
            'contactA' => [
                'nama' => $projectA['picNama'],
                'kontak' => $projectA['picKontak'],
            ],
            'contactB' => [
                'nama' => $projectB['picNama'],
                'kontak' => $projectB['picKontak'],
            ],
            'interval' => $interval,
            'gapDays' => $gapDays,
            'rangeLabel' => $interval !== null
                ? 'Irisan '.$interval['days'].' hari'
                : 'Jarak waktu '.$gapDays.' hari',
            'tinjauanTeknis' => $conflict['tinjauanTeknis'] ?? null,
        ];
    }

    /**
     * @param  array<string, mixed>  $project
     * @return array<string, mixed>
     */
    private function conflictProject(array $project): array
    {
        return [
            'id' => $project['id'],
            'nama' => $project['nama'],
            'instansi' => $project['instansi'],
            'instansiLabel' => Instansi::label($project['instansi']),
            'jenisPekerjaan' => $project['jenisPekerjaan'],
            'jenisLabel' => $project['jenisLabel'],
            'ruasJalan' => $project['ruasJalan'],
            'kelurahan' => $project['kelurahan'],
            'tanggalMulai' => $project['tanggalMulai'],
            'tanggalSelesai' => $project['tanggalSelesai'],
            'statusIzin' => $project['statusIzin'],
            'statusPelaksanaan' => $project['statusPelaksanaan'],
            'progres' => $project['progres'],
            'dampakAkses' => $project['dampakAkses'],
            'dampakLabel' => $project['dampakLabel'],
            'koridor' => $project['koridor'],
            'picNama' => $project['picNama'],
            'picKontak' => $project['picKontak'],
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $conflicts
     * @param  list<array<string, mixed>>  $projects
     * @return array<string, mixed>
     */
    private function roleVariant(UserRole $role, array $conflicts, array $projects, CarbonImmutable $today): array
    {
        $active = array_values(array_filter($conflicts, fn (array $c): bool => $c['status'] !== 'TERSELESAIKAN'));
        $ownProjects = $role === UserRole::ADMIN_PEMKOT
            ? $projects
            : array_values(array_filter($projects, fn (array $p): bool => $p['instansi'] === $role->instansi()));

        $meta = match ($role) {
            UserRole::ADMIN_PEMKOT => [
                'title' => 'Laporan Koordinasi Kota',
                'eyebrow' => 'Pemkot sebagai fasilitator',
                'subtitle' => 'Pantau konflik aktif, antrean tanggapan, dan keputusan lintas instansi dalam satu ruang kerja.',
            ],
            UserRole::DINAS_PU => [
                'title' => 'Laporan Teknis Jalan & Drainase',
                'eyebrow' => 'Pemilik ruas jalan',
                'subtitle' => 'Fokus pada jendela pengaspalan, potensi gali-tutup-gali, dan tinjauan teknis ruas jalan.',
            ],
            UserRole::PDAM => [
                'title' => 'Laporan Jaringan Air',
                'eyebrow' => 'Jaringan pipa dan kontinuitas layanan',
                'subtitle' => 'Pantau aktivitas pihak lain di sekitar koridor pipa dan kesiapan koordinasi layanan air.',
            ],
            UserRole::PLN => [
                'title' => 'Laporan Jaringan Listrik',
                'eyebrow' => 'Jaringan kabel dan keselamatan kerja',
                'subtitle' => 'Pantau galian berdekatan serta kesiapan koordinasi keselamatan di sekitar jaringan listrik.',
            ],
            UserRole::ISP => [
                'title' => 'Laporan Jaringan Fiber Optik',
                'eyebrow' => 'Fiber optik dan peluang berbagi galian',
                'subtitle' => 'Temukan peluang menumpang galian dan kelola potensi gali-tutup-gali pada proyek fiber optik.',
            ],
            default => [
                'title' => 'Laporan Koordinasi',
                'eyebrow' => 'Koordinasi lintas instansi',
                'subtitle' => 'Pantau konflik dan koordinasi lintas instansi.',
            ],
        };

        $kpis = match ($role) {
            UserRole::ADMIN_PEMKOT => [
                ['label' => 'Konflik aktif', 'value' => count($active), 'hint' => 'Status belum terselesaikan', 'dotColor' => '#dc2626'],
                ['label' => 'Menunggu tanggapan', 'value' => count(array_filter($active, fn (array $c): bool => $c['status'] === 'DALAM_KOORDINASI')), 'hint' => 'Dalam koordinasi aktif', 'dotColor' => '#e28a24'],
                ['label' => 'Belum diajukan', 'value' => count(array_filter($active, fn (array $c): bool => $c['status'] === 'BARU')), 'hint' => 'Masih berstatus konflik baru', 'dotColor' => '#eab308'],
                ['label' => 'Terselesaikan 7 hari', 'value' => count(array_filter($conflicts, fn (array $c): bool => $c['status'] === 'TERSELESAIKAN')), 'hint' => 'Konflik selesai dikoordinasikan', 'dotColor' => '#1bab65'],
            ],
            UserRole::DINAS_PU => [
                ['label' => 'Konflik melibatkan PU', 'value' => count(array_filter($active, fn (array $c): bool => $this->involves($c, 'DINAS_PU'))), 'hint' => 'Konflik aktif melibatkan PU', 'dotColor' => '#e28a24'],
                ['label' => 'Gali-tutup-gali di ruas PU', 'value' => count(array_filter($active, fn (array $c): bool => $c['tipe'] === 'GALI_TUTUP_GALI' && $this->involves($c, 'DINAS_PU'))), 'hint' => 'Potensi ungu aktif', 'dotColor' => '#7c3aed'],
                ['label' => 'Pengaspalan PU berjalan/direncanakan', 'value' => count(array_filter($ownProjects, fn (array $p): bool => $p['jenisPekerjaan'] === 'PENGASPALAN' && $p['statusPelaksanaan'] !== 'SELESAI')), 'hint' => 'Belum selesai', 'dotColor' => '#0284c7'],
                ['label' => 'Menunggu tinjauan teknis PU', 'value' => count(array_filter($active, fn (array $c): bool => $this->involves($c, 'DINAS_PU') && ($c['tinjauanTeknis'] ?? null) === null)), 'hint' => 'Belum ada catatan teknis', 'dotColor' => '#ccdc41'],
            ],
            UserRole::PDAM => [
                ['label' => 'Konflik melibatkan PDAM', 'value' => count(array_filter($active, fn (array $c): bool => $this->involves($c, 'PDAM'))), 'hint' => 'Konflik aktif melibatkan PDAM', 'dotColor' => '#0284c7'],
                ['label' => 'Menunggu tanggapan PDAM', 'value' => count(array_filter($active, fn (array $c): bool => $c['status'] === 'DALAM_KOORDINASI' && $this->involves($c, 'PDAM'))), 'hint' => 'Perlu tanggapan', 'dotColor' => '#e28a24'],
                ['label' => 'Proyek PDAM sedang berjalan', 'value' => count(array_filter($ownProjects, fn (array $p): bool => $p['statusPelaksanaan'] === 'SEDANG_BERJALAN')), 'hint' => 'Aktif di lapangan', 'dotColor' => '#1bab65'],
                ['label' => 'Proyek PDAM menunggu izin', 'value' => count(array_filter($ownProjects, fn (array $p): bool => $p['statusIzin'] === 'DALAM_PENGAJUAN')), 'hint' => 'Dalam pengajuan', 'dotColor' => '#eab308'],
            ],
            UserRole::PLN => [
                ['label' => 'Konflik melibatkan PLN', 'value' => count(array_filter($active, fn (array $c): bool => $this->involves($c, 'PLN'))), 'hint' => 'Konflik aktif melibatkan PLN', 'dotColor' => '#eab308'],
                ['label' => 'Menunggu tanggapan PLN', 'value' => count(array_filter($active, fn (array $c): bool => $c['status'] === 'DALAM_KOORDINASI' && $this->involves($c, 'PLN'))), 'hint' => 'Perlu tanggapan', 'dotColor' => '#e28a24'],
                ['label' => 'Proyek PLN sedang berjalan', 'value' => count(array_filter($ownProjects, fn (array $p): bool => $p['statusPelaksanaan'] === 'SEDANG_BERJALAN')), 'hint' => 'Aktif di lapangan', 'dotColor' => '#1bab65'],
                ['label' => 'Galian pihak lain berdekatan', 'value' => count(array_filter($active, fn (array $c): bool => $this->involves($c, 'PLN') && $this->nearbyExcavationForRunning($c, 'PLN', $projects))), 'hint' => 'Perlu koordinasi keselamatan', 'dotColor' => '#dc2626'],
            ],
            UserRole::ISP => [
                ['label' => 'Konflik melibatkan ISP', 'value' => count(array_filter($active, fn (array $c): bool => $this->involves($c, 'ISP'))), 'hint' => 'Konflik aktif melibatkan ISP', 'dotColor' => '#7c3aed'],
                ['label' => 'Menunggu tanggapan ISP', 'value' => count(array_filter($active, fn (array $c): bool => $c['status'] === 'DALAM_KOORDINASI' && $this->involves($c, 'ISP'))), 'hint' => 'Perlu tanggapan', 'dotColor' => '#e28a24'],
                ['label' => 'Peluang menumpang galian', 'value' => count($this->ispOpportunities($active, $projects, $today)), 'hint' => 'Galian pihak lain 0-30 hari', 'dotColor' => '#1bab65'],
                ['label' => 'Potensi gali-tutup-gali ISP', 'value' => count(array_filter($active, fn (array $c): bool => $c['tipe'] === 'GALI_TUTUP_GALI' && $this->involves($c, 'ISP'))), 'hint' => 'Potensi ungu aktif', 'dotColor' => '#ccdc41'],
            ],
            default => [],
        };

        return [
            ...$meta,
            'kpis' => $kpis,
            'module' => $this->roleModule($role, $conflicts, $active, $projects, $ownProjects, $today),
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $conflicts
     * @param  list<array<string, mixed>>  $active
     * @param  list<array<string, mixed>>  $projects
     * @param  list<array<string, mixed>>  $ownProjects
     * @return array<string, mixed>
     */
    private function roleModule(
        UserRole $role,
        array $conflicts,
        array $active,
        array $projects,
        array $ownProjects,
        CarbonImmutable $today,
    ): array {
        if ($role === UserRole::ADMIN_PEMKOT) {
            $pairs = [];
            $agencies = ['DINAS_PU', 'PDAM', 'PLN', 'ISP'];

            foreach ($agencies as $index => $first) {
                foreach (array_slice($agencies, $index + 1) as $second) {
                    $count = count(array_filter($active, function (array $c) use ($first, $second): bool {
                        $pair = [$c['instansiA'], $c['instansiB']];
                        sort($pair);

                        return $pair === [$first, $second] || $pair === [$second, $first];
                    }));

                    if ($count > 0) {
                        $pairs[] = [
                            'label' => Instansi::label($first).' - '.Instansi::label($second),
                            'value' => $count.' konflik',
                            'hint' => 'Konflik aktif antarinstansi',
                            'tag' => 'Matriks',
                        ];
                    }
                }
            }

            foreach ($projects as $project) {
                if ($project['statusIzin'] === 'DALAM_PENGAJUAN') {
                    $pairs[] = [
                        'label' => $project['nama'],
                        'value' => 'Perlu verifikasi izin',
                        'hint' => Instansi::label($project['instansi']).' - '.$project['ruasJalan'],
                        'tag' => 'Antrean',
                        'href' => '/proyek/'.$project['id'],
                    ];
                }
            }

            return [
                'title' => 'Matriks konflik & antrean tindakan',
                'description' => 'Jumlah konflik aktif per pasangan instansi dan proyek yang menunggu validasi izin.',
                'items' => $pairs,
            ];
        }

        if ($role === UserRole::DINAS_PU) {
            $items = [];

            foreach ($ownProjects as $project) {
                if ($project['jenisPekerjaan'] !== 'PENGASPALAN') {
                    continue;
                }

                $end = CarbonImmutable::parse($project['tanggalSelesai'].' 12:00:00', 'Asia/Makassar');
                $daysElapsed = (int) round(($today->getTimestamp() - $end->getTimestamp()) / 86_400);

                if ($project['statusPelaksanaan'] !== 'SELESAI' && $daysElapsed > 90) {
                    continue;
                }

                if ($daysElapsed > 90) {
                    continue;
                }

                $elapsed = max(0, $daysElapsed);

                foreach ($active as $conflict) {
                    if ($conflict['tipe'] !== 'GALI_TUTUP_GALI' || ! $this->involves($conflict, 'DINAS_PU')) {
                        continue;
                    }

                    $otherId = $conflict['projectAId'] === $project['id'] ? $conflict['projectBId'] : $conflict['projectAId'];
                    $other = collect($projects)->firstWhere('id', $otherId);

                    if ($other === null) {
                        continue;
                    }

                    $items[] = [
                        'label' => 'Jendela pengaspalan '.$project['nama'],
                        'value' => 'H+'.$elapsed.' / 90 hari',
                        'hint' => 'Galian '.Instansi::label($other['instansi']).' ('.$other['jenisLabel'].') mulai '.$this->formatDateId($other['tanggalMulai'])
                            .', jarak '.$conflict['jarakM'].' m. Pertimbangkan menunda pengaspalan atau mengoordinasikan galian.',
                        'tag' => 'Jendela pengaspalan',
                        'href' => '/konflik/'.$conflict['id'],
                    ];
                }
            }

            return [
                'title' => 'Jendela pengaspalan',
                'description' => 'Galian dalam radius 50 m pada masa perlindungan 90 hari setelah pengaspalan.',
                'items' => $items,
            ];
        }

        if ($role === UserRole::PDAM || $role === UserRole::PLN) {
            $items = [];

            foreach ($active as $conflict) {
                if (! $this->involves($conflict, $role->instansi() ?? '')) {
                    continue;
                }

                $otherId = $conflict['instansiA'] === $role->instansi() ? $conflict['projectBId'] : $conflict['projectAId'];
                $other = collect($projects)->firstWhere('id', $otherId);

                if ($other === null) {
                    continue;
                }

                $items[] = [
                    'label' => 'Zona terpakai '.Instansi::label($other['instansi']).' - '.$other['jenisLabel'],
                    'value' => $conflict['jarakM'].' m',
                    'hint' => $other['ruasJalan'].' - '.$this->formatDateId($other['tanggalMulai']).' s.d. '.$this->formatDateId($other['tanggalSelesai'])
                        .' - '.$conflict['tipeLabel'].' ('.$this->statusLabel($conflict['status']).')',
                    'tag' => 'Zona sekitar',
                    'href' => '/konflik/'.$conflict['id'],
                ];
            }

            return [
                'title' => 'Aktivitas pihak lain di sekitar koridor',
                'description' => 'Hanya metadata zona terpakai: instansi, jenis, rentang tanggal, dan jarak.',
                'items' => $items,
            ];
        }

        if ($role === UserRole::ISP) {
            $items = [];

            foreach ($this->ispOpportunities($active, $projects, $today) as $opportunity) {
                $items[] = [
                    'label' => 'Peluang menumpang galian '.Instansi::label($opportunity['instansi']).' - '.$opportunity['jenisLabel'],
                    'value' => 'H+'.$opportunity['gapHari'],
                    'hint' => $opportunity['ruasJalan'].' - mulai '.$this->formatDateId($opportunity['targetMulai']).' - jarak '.$opportunity['jarakM'].' m',
                    'tag' => 'Peluang',
                    'href' => '/proyek/'.$opportunity['ownProjectId'].'/edit',
                    'actionLabel' => 'Sesuaikan jadwal proyek saya',
                ];
            }

            return [
                'title' => 'Peluang menumpang galian',
                'description' => 'Galian non-ISP yang dimulai 0-30 hari ke depan dan berjarak maksimal 50 m dari koridor proyek ISP.',
                'items' => $items,
            ];
        }

        return ['title' => 'Modul peran', 'description' => '', 'items' => []];
    }

    /**
     * @param  list<array<string, mixed>>  $active
     * @param  list<array<string, mixed>>  $projects
     * @return list<array<string, mixed>>
     */
    private function ispOpportunities(array $active, array $projects, CarbonImmutable $today): array
    {
        $items = [];

        foreach ($active as $conflict) {
            if (! $this->involves($conflict, 'ISP')) {
                continue;
            }

            $otherId = $conflict['instansiA'] === 'ISP' ? $conflict['projectBId'] : $conflict['projectAId'];
            $ownId = $conflict['instansiA'] === 'ISP' ? $conflict['projectAId'] : $conflict['projectBId'];
            $other = collect($projects)->firstWhere('id', $otherId);
            $own = collect($projects)->firstWhere('id', $ownId);

            if ($other === null || $own === null || $other['instansi'] === 'ISP') {
                continue;
            }

            if (! in_array($other['jenisPekerjaan'], ['PIPA_AIR', 'KABEL_LISTRIK', 'DRAINASE'], true)) {
                continue;
            }

            if ($own['statusPelaksanaan'] === 'SELESAI') {
                continue;
            }

            $gap = $this->daysBetween($other['tanggalMulai'], $today->format('Y-m-d'));

            if ($gap < 0 || $gap > 30) {
                continue;
            }

            $items[] = [
                'targetId' => $other['id'],
                'ownProjectId' => $own['id'],
                'instansi' => $other['instansi'],
                'jenisLabel' => $other['jenisLabel'],
                'ruasJalan' => $other['ruasJalan'],
                'targetMulai' => $other['tanggalMulai'],
                'targetSelesai' => $other['tanggalSelesai'],
                'jarakM' => $conflict['jarakM'],
                'gapHari' => $gap,
            ];
        }

        return $items;
    }

    /**
     * @param  array<string, mixed>  $conflict
     * @param  list<array<string, mixed>>  $projects
     */
    private function nearbyExcavationForRunning(array $conflict, string $instansi, array $projects): bool
    {
        $ownId = $conflict['instansiA'] === $instansi ? $conflict['projectAId'] : $conflict['projectBId'];
        $own = collect($projects)->firstWhere('id', $ownId);

        return $own !== null && $own['statusPelaksanaan'] === 'SEDANG_BERJALAN';
    }

    /**
     * @param  array<string, mixed>  $detail
     * @return array<string, mixed>|null
     */
    private function applyPreview(array $detail, Conflict $conflict, string $instansi): ?array
    {
        if ($conflict->opsi_dipilih !== 2) {
            return null;
        }

        $sequence = collect($conflict->jadwal_disepakati ?? [])->firstWhere('instansi', $instansi);

        if ($sequence === null) {
            return null;
        }

        $project = $detail['projectA']['instansi'] === $instansi
            ? $detail['projectA']
            : ($detail['projectB']['instansi'] === $instansi ? $detail['projectB'] : null);

        if ($project === null) {
            return null;
        }

        return [
            'projectId' => $project['id'],
            'projectNama' => $project['nama'],
            'instansi' => $instansi,
            'oldMulai' => $project['tanggalMulai'],
            'oldSelesai' => $project['tanggalSelesai'],
            'newMulai' => $sequence['mulai'],
            'newSelesai' => $sequence['selesai'],
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $allConflicts
     * @return array<string, mixed>
     */
    private function resolveScopedConflict(array $allConflicts, string $konflikId, UserRole $roleEnum, bool $isAdmin): array
    {
        $conflict = $this->findConflict($allConflicts, $konflikId);
        abort_if($conflict === null, 404);
        abort_unless($isAdmin || $this->involves($conflict, $roleEnum->instansi() ?? '__none__'), 403);

        return $conflict;
    }

    /**
     * @param  list<array<string, mixed>>  $conflicts
     * @return array<string, mixed>|null
     */
    private function findConflict(array $conflicts, string $id): ?array
    {
        foreach ($conflicts as $conflict) {
            if (($conflict['id'] ?? null) === $id) {
                return $conflict;
            }
        }

        return null;
    }

    /**
     * @param  list<array<string, mixed>>  $conflicts
     * @return list<array<string, mixed>>
     */
    private function scopedConflicts(array $conflicts, UserRole $roleEnum, bool $isAdmin): array
    {
        if ($isAdmin) {
            return $conflicts;
        }

        $instansi = $roleEnum->instansi() ?? '__none__';

        return array_values(array_filter(
            $conflicts,
            fn (array $conflict): bool => $this->involves($conflict, $instansi),
        ));
    }

    /**
     * @param  list<array<string, mixed>>  $conflicts
     * @return list<array<string, mixed>>
     */
    private function sortConflicts(array $conflicts): array
    {
        $rank = ['TINGGI' => 0, 'UNGU' => 1, 'SEDANG' => 2];
        $statusRank = ['DALAM_KOORDINASI' => 0, 'BARU' => 1, 'DISEPAKATI' => 2, 'TERSELESAIKAN' => 3];

        usort($conflicts, function (array $a, array $b) use ($rank, $statusRank): int {
            return [
                $rank[$a['tingkat'] ?? ''] ?? 9,
                $statusRank[$a['status'] ?? ''] ?? 9,
                $a['projectAId'] ?? '',
                $a['projectBId'] ?? '',
            ] <=> [
                $rank[$b['tingkat'] ?? ''] ?? 9,
                $statusRank[$b['status'] ?? ''] ?? 9,
                $b['projectAId'] ?? '',
                $b['projectBId'] ?? '',
            ];
        });

        return $conflicts;
    }

    /**
     * @return list<array{instansi: string, instansiLabel: string, status: string, statusLabel: string, alasan: string|null, waktu: string|null, waktuLabel: string|null}>
     */
    private function reviewsPayload(Conflict $conflict): array
    {
        return array_map(function (string $agency) use ($conflict): array {
            $review = $conflict->reviews->firstWhere('instansi', $agency);
            $status = $review->status ?? 'MENUNGGU';
            $waktu = $review?->ditanggapi_pada?->toIso8601String();

            return [
                'instansi' => $agency,
                'instansiLabel' => Instansi::label($agency),
                'status' => $status,
                'statusLabel' => self::REVIEW_LABEL[$status] ?? $status,
                'alasan' => $review?->alasan,
                'waktu' => $waktu,
                'waktuLabel' => $this->formatTimestamp($waktu),
            ];
        }, $conflict->pihak());
    }

    /**
     * @param  array<string, mixed>  $conflict
     */
    private function involves(array $conflict, string $instansi): bool
    {
        return ($conflict['instansiA'] ?? null) === $instansi || ($conflict['instansiB'] ?? null) === $instansi;
    }

    private function statusLabel(string $status): string
    {
        return self::STATUS_LABEL[$status] ?? $status;
    }

    private function formatTimestamp(?string $iso): string
    {
        if ($iso === null || $iso === '') {
            return '-';
        }

        return CarbonImmutable::parse($iso)->timezone('Asia/Makassar')->translatedFormat('d M Y, H:i').' WITA';
    }

    private function formatDateId(string $date): string
    {
        return CarbonImmutable::parse($date, 'Asia/Makassar')
            ->translatedFormat('d M Y');
    }

    private function daysBetween(string $later, string $earlier): int
    {
        $laterTs = strtotime($later.' 12:00:00 UTC');
        $earlierTs = strtotime($earlier.' 12:00:00 UTC');

        if ($laterTs === false || $earlierTs === false) {
            return 0;
        }

        return (int) round(($laterTs - $earlierTs) / 86_400);
    }

    /**
     * @return array{0: UserRole, 1: string, 2: bool}
     */
    private function roleContext(Request $request): array
    {
        $roleEnum = $request->user()?->roleEnum() ?? UserRole::ADMIN_PEMKOT;

        return [
            $roleEnum,
            $roleEnum->instansi() ?? 'PEMKOT',
            $roleEnum === UserRole::ADMIN_PEMKOT,
        ];
    }
}
