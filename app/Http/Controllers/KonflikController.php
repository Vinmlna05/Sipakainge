<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\Conflict;
use App\Models\User;
use App\Services\AgencyNotifier;
use App\Services\CoordinationService;
use App\Services\GeminiRecommendationService;
use App\Services\ProjectRegistry;
use App\Support\CaraKerja;
use App\Support\Instansi;
use App\Support\SumberAturan;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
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
        return $this->renderWorkspace($request, $request->query('konflik'));
    }

    public function show(Request $request, string $konflikId): Response
    {
        return $this->renderWorkspace($request, $konflikId);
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

    /**
     * Rincian untuk Super Admin: hanya dibaca, tanpa kontak PIC, dan tidak pernah
     * memanggil Gemini. Saran hanya tampil bila sudah pernah dibuat instansi.
     */
    public function showForSuperAdmin(string $konflikId): Response
    {
        $conflict = Conflict::denganKode($konflikId);
        abort_if($conflict === null, 404);

        $today = $this->registry->hariIni()->format('Y-m-d');
        $projects = $this->registry->projects();
        $detail = $this->conflictDetail($this->findConflict($this->registry->conflicts(), $konflikId) ?? abort(404), $projects);
        $core = $this->gemini->coreTersimpan($detail, $detail['projectA'], $detail['projectB'], $projects, $today);

        foreach (['projectA', 'projectB'] as $sisi) {
            $detail[$sisi] = [...$detail[$sisi], 'picNama' => null, 'picKontak' => null];
        }

        $tanpaKontak = ['nama' => null, 'kontak' => null];

        return Inertia::render('superadmin/konflik', [
            'today' => $today,
            'conflict' => [...$detail, 'contactA' => $tanpaKontak, 'contactB' => $tanpaKontak],
            'akun' => [
                $detail['projectAId'] => $conflict->projectA->pembuat?->name,
                $detail['projectBId'] => $conflict->projectB->pembuat?->name,
            ],
            'reviews' => $this->reviewsPayload($conflict),
            'option' => $conflict->opsi_dipilih,
            'recommendation' => $core === null ? null : $this->recommendationPresentation($core),
        ]);
    }

    /**
     * Tahap penyusunan saran yang sedang berjalan, untuk halaman yang menunggu.
     */
    public function recommendationStage(Request $request, string $konflikId): JsonResponse
    {
        $this->scopedModel($request, $konflikId);

        return response()->json(['tahap' => $this->gemini->tahap($konflikId)]);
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

        $jalanTengah = null;

        if ($request->boolean('jalanTengah')) {
            $jalanTengah = $this->jalanTengahBerlaku($conflict, $this->detailFor($konflikId));

            if ($jalanTengah === null || $jalanTengah['data']['opsi'] !== $option) {
                return back()->with('error', 'Jalan tengah ini sudah tidak sesuai. Cari jalan tengah lagi.');
            }
        }

        $sequence = $option === 2 ? $this->proposedSequence($konflikId) : [];

        if ($option === 2 && $sequence === []) {
            return back()->with('error', 'Usulan jadwal belum tersedia. Buat ulang rekomendasi lalu ajukan kembali.');
        }

        $this->coordination->ajukan($conflict, $this->actor($request), $option, $sequence, $jalanTengah['sidik'] ?? null);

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

    public function saveOpinion(Request $request, string $konflikId): RedirectResponse
    {
        $conflict = $this->scopedModel($request, $konflikId, agenciesOnly: true);

        $validated = $request->validate([
            'sikap' => ['required', 'string', 'in:MENDUKUNG,MENDUKUNG_DENGAN_SYARAT,KEBERATAN'],
            'catatan' => ['nullable', 'required_unless:sikap,MENDUKUNG', 'string', 'max:500'],
        ], [
            'sikap.required' => 'Pilih pendapat Anda.',
            'sikap.in' => 'Pilihan pendapat tidak valid.',
            'catatan.required_unless' => 'Catatan wajib diisi untuk dukungan bersyarat atau keberatan.',
            'catatan.max' => 'Catatan maksimal 500 karakter.',
        ]);
        $catatan = trim((string) ($validated['catatan'] ?? ''));

        $this->coordination->simpanPendapat(
            $conflict,
            $this->actor($request),
            $validated['sikap'],
            $catatan === '' ? null : $catatan,
        );

        return back()->with('success', 'Pendapat Anda tersimpan.');
    }

    public function seekMiddleGround(Request $request, string $konflikId): RedirectResponse
    {
        $conflict = $this->scopedModel($request, $konflikId);

        if (! $conflict->bisaDiajukan() || ! $conflict->buntu() || count($conflict->suara()) < count($conflict->pihak())) {
            return back()->with('error', 'Jalan tengah bisa dicari setelah kedua instansi memberi pendapat dan belum sepakat.');
        }

        if (blank(config('services.sumopod.key'))) {
            return back()->with('error', 'Gemini belum diaktifkan, jadi jalan tengah belum bisa dicari.');
        }

        $detail = $this->detailFor($konflikId);
        $core = $this->gemini->core(
            $detail,
            $detail['projectA'],
            $detail['projectB'],
            $this->registry->projects(),
            $this->registry->hariIni()->format('Y-m-d'),
        );

        // Hasil cadangan disusun untuk keadaan proyek yang lama.
        $hasil = $core['data'] === null || $core['stale']
            ? null
            : $this->gemini->jalanTengah($conflict->suara(), $core, $detail, $detail['projectA'], $detail['projectB']);

        if ($hasil === null) {
            return back()->with('error', 'Jalan tengah belum bisa disusun. Coba lagi sebentar lagi.');
        }

        $this->coordination->simpanJalanTengah($conflict, $this->actor($request), $hasil);

        return back()->with('success', 'Jalan tengah sudah disusun. Baca dulu sebelum mengajukannya.');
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

        $preview = $this->applyPreview($conflict, $instansi);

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

    /**
     * Jalan tengah yang masih cocok dengan pendapat dan saran saat ini.
     *
     * @param  array<string, mixed>  $detail
     * @return array<string, mixed>|null
     */
    private function jalanTengahBerlaku(Conflict $conflict, array $detail): ?array
    {
        $tersimpan = $conflict->jalan_tengah;

        if ($tersimpan === null) {
            return null;
        }

        $core = $this->gemini->coreTersimpan(
            $detail,
            $detail['projectA'],
            $detail['projectB'],
            $this->registry->projects(),
            $this->registry->hariIni()->format('Y-m-d'),
        );

        return $core !== null && $this->gemini->sidikJalanTengah($conflict->suara(), $core) === $tersimpan['sidik']
            ? $tersimpan
            : null;
    }

    /**
     * Null bila kedua pihak tidak buntu dan tidak ada jalan tengah yang dipakai.
     *
     * @param  array<string, mixed>  $detail
     * @return array<string, mixed>|null
     */
    private function jalanTengahPayload(Conflict $conflict, array $detail): ?array
    {
        $tersimpan = $conflict->jalan_tengah;
        $terbuka = $conflict->bisaDiajukan();
        // Setelah diajukan, syarat yang tampil harus sama dengan yang disetujui.
        $tampil = $tersimpan !== null && ($terbuka || $tersimpan['dipakai']) ? $tersimpan : null;
        $buntu = $conflict->buntu() && ! in_array($conflict->status, ['DISEPAKATI', 'TERSELESAIKAN'], true);

        if ($tampil === null && ! $buntu) {
            return null;
        }

        $menunggu = array_values(array_diff($conflict->pihak(), array_keys($conflict->suara())));

        return [
            'bisaDicari' => $terbuka && $buntu && $menunggu === [],
            'menunggu' => array_map(Instansi::label(...), $menunggu),
            'terbuka' => $terbuka,
            'basi' => $terbuka && $tampil !== null && $this->jalanTengahBerlaku($conflict, $detail) === null,
            'generatedLabel' => $tampil === null ? null : $this->formatTimestamp($tampil['generatedAt']),
            'data' => $this->tulisNamaInstansi($tampil['data'] ?? null),
        ];
    }

    private function renderWorkspace(Request $request, ?string $requestedId): Response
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
        }

        return Inertia::render('konflik/index', [
            'today' => $today->format('Y-m-d'),
            'role' => $roleEnum->value,
            'roleLabel' => $roleEnum->shortLabel(),
            'instansi' => $instansi,
            'isAdmin' => $isAdmin,
            'conflicts' => $details,
            'selectedConflict' => $selected,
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
        // Admin Pemkot biasanya hanya memfasilitasi, kecuali salah satu proyeknya milik Pemkot.
        $isParty = in_array($instansi, $agencies, true);

        $canSubmit = ! in_array($status, ['DISEPAKATI', 'TERSELESAIKAN'], true)
            && ($isAdmin || $isParty)
            && (! $activeSubmission || $adjustmentPending);
        $canRespond = $isParty && $submittedBy !== $instansi && $activeSubmission && ! $adjustmentPending;
        $hasAgreed = $conflict->reviews->where('instansi', $instansi)->contains('status', 'SEPAKAT');
        $applyPreview = $isParty && $status === 'DISEPAKATI'
            ? $this->applyPreview($conflict, $instansi)
            : null;

        $canApplySchedule = $applyPreview !== null
            && ($applyPreview['oldMulai'] !== $applyPreview['newMulai']
                || $applyPreview['oldSelesai'] !== $applyPreview['newSelesai']);

        return [
            'recommendation' => $intiTersimpan !== null
                ? $this->recommendationPresentation($intiTersimpan)
                : Inertia::defer(fn (): array => $this->recommendationPresentation($inti()), 'rekomendasi'),
            'perspective' => $sudutPandangTersimpan !== null
                ? $this->perspectivePresentation($sudutPandangTersimpan, $roleEnum, $instansi)
                : Inertia::defer($sudutPandang, 'sudut-pandang'),
            'reviews' => $this->reviewsPayload($conflict),
            'jalanTengah' => $this->jalanTengahPayload($conflict, $detail),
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
                'canGiveOpinion' => $isParty,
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
            'simulasi' => 'Pratinjau simulasi - '.$generatedLabel.' (Gemini belum dikonfigurasi)',
            default => 'Rekomendasi belum tersedia',
        };

        return [
            'source' => $source,
            'model' => $core['model'] ?? null,
            'generatedAt' => $generatedAt,
            'generatedLabel' => $generatedLabel,
            'badge' => $badge,
            'data' => $this->tulisNamaInstansi($core['data'] ?? null),
            'validasiAlgoritma' => $this->tulisNamaInstansi($core['validasiAlgoritma'] ?? null),
            'dasar' => $this->tulisNamaInstansi(SumberAturan::lengkapi($core['data']['dasar'] ?? [])),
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
                : ($source === 'simulasi' ? 'Pratinjau simulasi - '.$generatedLabel : 'Belum tersedia'),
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
            'pendapat' => (object) ($conflict['pendapat'] ?? []),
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
            'caraKerja' => CaraKerja::baca($project['caraKerja']),
        ];
    }

    /**
     * Jadwal sepakat berikutnya yang belum diterapkan instansi ini, atau yang terakhir
     * bila semuanya sudah sesuai.
     *
     * @return array<string, mixed>|null
     */
    private function applyPreview(Conflict $conflict, string $instansi): ?array
    {
        $jadwal = $conflict->opsi_dipilih === 2 ? $conflict->jadwalUntuk($instansi) : [];
        $pilihan = collect($jadwal)->firstWhere('diterapkan', false) ?? ($jadwal === [] ? null : end($jadwal));

        if ($pilihan === null) {
            return null;
        }

        $project = $pilihan['proyek'];

        return [
            'projectId' => $project->kode(),
            'projectNama' => $project->nama,
            'instansi' => $instansi,
            'oldMulai' => $project->tanggal_mulai,
            'oldSelesai' => $project->tanggal_selesai,
            'newMulai' => $pilihan['mulai'],
            'newSelesai' => $pilihan['selesai'],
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
