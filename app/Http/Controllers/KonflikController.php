<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Services\GeminiRecommendationService;
use App\Support\ConflictDetector;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class KonflikController extends Controller
{
    private const SESSION_REVIEWS = 'sipakainge.coordination.reviews';

    private const SESSION_COORDINATIONS = 'sipakainge.coordination.state';

    private const SESSION_NOTIFICATIONS = 'sipakainge.coordination.notifications';

    private const INSTANSI_LABEL = [
        'PEMKOT' => 'Pemkot',
        'ADMIN_PEMKOT' => 'Admin Pemkot',
        'DINAS_PU' => 'Dinas PU',
        'PDAM' => 'PDAM',
        'PLN' => 'PLN',
        'ISP' => 'ISP',
    ];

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
        private readonly ProjectController $projects,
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
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $projects = $this->projects->allProjects($request, $today);
        $allConflicts = $this->projects->allConflicts($request, $today);
        $conflict = $this->resolveScopedConflict($allConflicts, $konflikId, $roleEnum, $isAdmin);
        $detail = $this->conflictDetail($conflict, $projects);

        $payload = $this->recommendationPayload($request, $detail, $projects, $roleEnum, $instansi, $isAdmin, $today);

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
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $projects = $this->projects->allProjects($request, $today);
        $conflicts = $this->scopedConflicts($this->projects->allConflicts($request, $today), $roleEnum, $isAdmin);
        $conflicts = $this->sortConflicts($conflicts);

        if ($conflicts === []) {
            return redirect()->route('konflik.index');
        }

        return redirect()->route('rekomendasi.show', ['konflikId' => $conflicts[0]['id']]);
    }

    public function submitCoordination(Request $request, string $konflikId): RedirectResponse
    {
        [$roleEnum, $instansi, $isAdmin] = $this->roleContext($request);
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $projects = $this->projects->allProjects($request, $today);
        $conflict = $this->resolveScopedConflict($this->projects->allConflicts($request, $today), $konflikId, $roleEnum, $isAdmin);

        $validated = $request->validate([
            'option' => ['required', 'integer', 'in:1,2'],
        ]);
        $option = (int) $validated['option'];

        $agencies = $this->agencies($conflict);
        abort_unless($isAdmin || in_array($instansi, $agencies, true), 403);

        if (in_array($conflict['status'], ['DISEPAKATI', 'TERSELESAIKAN'], true)) {
            return back()->with('error', 'Konflik ini sudah disepakati atau selesai sehingga pengajuan baru tidak diperlukan.');
        }

        $coordination = $this->coordinationState($request, $konflikId);
        $reviews = $this->reviewsState($request, $konflikId);

        if ($conflict['status'] === 'DALAM_KOORDINASI'
            && $coordination !== null
            && ! $this->hasAdjustmentRequest($reviews, $agencies)) {
            return back()->with('error', 'Masih ada pengajuan aktif yang menunggu tanggapan instansi lain.');
        }

        $now = CarbonImmutable::now('Asia/Makassar')->toIso8601String();
        $nextReviews = [];

        foreach ($agencies as $agency) {
            $nextReviews[$agency] = [
                'status' => (! $isAdmin && $agency === $instansi) ? 'SEPAKAT' : 'MENUNGGU',
                'alasan' => null,
                'waktu' => (! $isAdmin && $agency === $instansi) ? $now : null,
            ];
        }

        $this->storeReviews($request, $konflikId, $nextReviews);

        $detail = $this->conflictDetail($conflict, $projects);
        $core = $this->gemini->core(
            $detail,
            $detail['projectA'],
            $detail['projectB'],
            $projects,
            $today->format('Y-m-d'),
        );
        $selectedOption = $option === 1 ? ($core['data']['opsi1'] ?? []) : ($core['data']['opsi2'] ?? []);
        $sequence = $option === 2 && is_array($selectedOption['urutanKerja'] ?? null)
            ? array_values($selectedOption['urutanKerja'])
            : [];

        $this->storeCoordination($request, $konflikId, [
            'option' => $option,
            'submittedBy' => $isAdmin ? 'ADMIN_PEMKOT' : $instansi,
            'submittedAt' => $now,
            'applied' => $coordination['applied'] ?? [],
            'sequence' => $sequence,
        ]);
        $this->updateConflict($request, $conflict, ['status' => 'DALAM_KOORDINASI']);

        $actorLabel = $isAdmin ? 'Admin Pemkot' : $this->instansiLabel($instansi);
        $this->pushNotification($request, $konflikId, 'Diajukan oleh '.$actorLabel.': Opsi '.$option, 'PENGAJUAN');

        return back()->with('success', 'Pengajuan koordinasi Opsi '.$option.' dikirim. Instansi lain diminta memberi tanggapan.');
    }

    public function approveProposal(Request $request, string $konflikId): RedirectResponse
    {
        [$roleEnum, $instansi, $isAdmin] = $this->roleContext($request);
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $conflict = $this->resolveScopedConflict($this->projects->allConflicts($request, $today), $konflikId, $roleEnum, $isAdmin);
        $agencies = $this->agencies($conflict);

        abort_if($isAdmin || ! in_array($instansi, $agencies, true), 403);

        $coordination = $this->coordinationState($request, $konflikId);

        if ($conflict['status'] !== 'DALAM_KOORDINASI' || $coordination === null || $coordination['option'] === null) {
            return back()->with('error', 'Belum ada pengajuan aktif yang dapat disetujui.');
        }

        if ($coordination['submittedBy'] === $instansi) {
            return back()->with('error', 'Instansi pengaju tidak dapat menyetujui usulannya sendiri.');
        }

        $reviews = $this->reviewsState($request, $konflikId);

        if ($this->hasAdjustmentRequest($reviews, $agencies)) {
            return back()->with('error', 'Pengajuan sedang diminta penyesuaian. Tunggu pengajuan yang diperbarui.');
        }

        $now = CarbonImmutable::now('Asia/Makassar')->toIso8601String();
        $reviews[$instansi] = [
            'status' => 'SEPAKAT',
            'alasan' => null,
            'waktu' => $now,
        ];
        $this->storeReviews($request, $konflikId, $reviews);

        $allAgreed = true;

        foreach ($agencies as $agency) {
            if (($reviews[$agency]['status'] ?? 'MENUNGGU') !== 'SEPAKAT') {
                $allAgreed = false;
                break;
            }
        }

        if ($allAgreed) {
            $this->updateConflict($request, $conflict, ['status' => 'DISEPAKATI']);
        }

        $this->pushNotification(
            $request,
            $konflikId,
            $this->instansiLabel($instansi).' menyetujui Opsi '.$coordination['option'].($allAgreed ? ' - konflik disepakati.' : '.'),
            'PERSETUJUAN',
        );

        return back()->with('success', $allAgreed
            ? 'Semua instansi sepakat. Konflik ditandai Disepakati.'
            : 'Persetujuan tersimpan. Menunggu tanggapan instansi lainnya.');
    }

    public function requestAdjustment(Request $request, string $konflikId): RedirectResponse
    {
        [$roleEnum, $instansi, $isAdmin] = $this->roleContext($request);
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $conflict = $this->resolveScopedConflict($this->projects->allConflicts($request, $today), $konflikId, $roleEnum, $isAdmin);
        $agencies = $this->agencies($conflict);

        abort_if($isAdmin || ! in_array($instansi, $agencies, true), 403);

        $coordination = $this->coordinationState($request, $konflikId);

        if ($conflict['status'] !== 'DALAM_KOORDINASI' || $coordination === null || $coordination['option'] === null) {
            return back()->with('error', 'Belum ada pengajuan aktif yang dapat ditinjau.');
        }

        if ($coordination['submittedBy'] === $instansi) {
            return back()->with('error', 'Instansi pengaju tidak dapat meminta penyesuaian atas usulannya sendiri.');
        }

        $validated = $request->validate([
            'alasan' => ['required', 'string', 'min:3', 'max:500'],
        ], [
            'alasan.required' => 'Alasan penyesuaian wajib diisi.',
            'alasan.min' => 'Alasan penyesuaian terlalu singkat.',
            'alasan.max' => 'Alasan penyesuaian maksimal 500 karakter.',
        ]);

        $reviews = $this->reviewsState($request, $konflikId);
        $reviews[$instansi] = [
            'status' => 'MINTA_PENYESUAIAN',
            'alasan' => trim((string) $validated['alasan']),
            'waktu' => CarbonImmutable::now('Asia/Makassar')->toIso8601String(),
        ];
        $this->storeReviews($request, $konflikId, $reviews);
        $this->pushNotification(
            $request,
            $konflikId,
            $this->instansiLabel($instansi).' meminta penyesuaian: '.trim((string) $validated['alasan']),
            'PENYESUAIAN',
        );

        return back()->with('success', 'Permintaan penyesuaian dikirim ke instansi pengaju.');
    }

    public function saveTechnicalReview(Request $request, string $konflikId): RedirectResponse
    {
        [$roleEnum, , $isAdmin] = $this->roleContext($request);
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $conflict = $this->resolveScopedConflict($this->projects->allConflicts($request, $today), $konflikId, $roleEnum, $isAdmin);

        abort_unless($roleEnum === UserRole::DINAS_PU, 403);
        abort_unless(in_array('DINAS_PU', $this->agencies($conflict), true), 403);

        $validated = $request->validate([
            'sikap' => ['required', 'string', 'in:MENDUKUNG,MENDUKUNG_DENGAN_SYARAT,KEBERATAN'],
            'catatan' => ['nullable', 'required_unless:sikap,MENDUKUNG', 'string', 'max:500'],
        ], [
            'sikap.required' => 'Pilih sikap tinjauan teknis.',
            'sikap.in' => 'Sikap tinjauan teknis tidak valid.',
            'catatan.required_unless' => 'Catatan wajib diisi untuk dukungan bersyarat atau keberatan.',
        ]);

        $this->updateConflict($request, $conflict, [
            'tinjauanTeknis' => [
                'sikap' => $validated['sikap'],
                'catatan' => isset($validated['catatan']) && trim((string) $validated['catatan']) !== ''
                    ? trim((string) $validated['catatan'])
                    : null,
                'waktu' => CarbonImmutable::now('Asia/Makassar')->toIso8601String(),
            ],
        ]);

        return back()->with('success', 'Tinjauan teknis Dinas PU tersimpan.');
    }

    public function regenerateRecommendation(Request $request, string $konflikId): RedirectResponse
    {
        [$roleEnum, , $isAdmin] = $this->roleContext($request);
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $projects = $this->projects->allProjects($request, $today);
        $conflict = $this->resolveScopedConflict($this->projects->allConflicts($request, $today), $konflikId, $roleEnum, $isAdmin);
        $detail = $this->conflictDetail($conflict, $projects);

        $result = $this->gemini->core(
            $detail,
            $detail['projectA'],
            $detail['projectB'],
            $projects,
            $today->format('Y-m-d'),
            true,
        );

        if ($result['source'] === 'error') {
            return back()->with('error', (string) ($result['error'] ?? 'Rekomendasi belum dapat dibuat ulang.'));
        }

        return back()->with('success', $result['source'] === 'gemini'
            ? 'Rekomendasi Gemini berhasil dibuat ulang.'
            : 'Pratinjau rekomendasi dibuat ulang. Konfigurasikan SECRET_SUMO_POD_API_KEY untuk memakai Gemini.');
    }

    public function applySchedule(Request $request, string $konflikId): RedirectResponse
    {
        [$roleEnum, $instansi, $isAdmin] = $this->roleContext($request);
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $projects = $this->projects->allProjects($request, $today);
        $conflict = $this->resolveScopedConflict($this->projects->allConflicts($request, $today), $konflikId, $roleEnum, $isAdmin);
        $detail = $this->conflictDetail($conflict, $projects);

        abort_if($isAdmin, 403);
        abort_unless(in_array($instansi, $this->agencies($conflict), true), 403);

        if ($conflict['status'] !== 'DISEPAKATI') {
            return back()->with('error', 'Jadwal hanya dapat diterapkan setelah konflik berstatus Disepakati.');
        }

        $coordination = $this->coordinationState($request, $konflikId);

        if ($coordination === null || (int) $coordination['option'] !== 2) {
            return back()->with('error', 'Penerapan jadwal hanya tersedia untuk kesepakatan Opsi 2.');
        }

        $preview = $this->applyPreview($detail, $coordination, $instansi);

        if ($preview === null) {
            return back()->with('error', 'Tidak ada usulan perubahan jadwal untuk proyek instansi Anda.');
        }

        if ($preview['oldMulai'] === $preview['newMulai'] && $preview['oldSelesai'] === $preview['newSelesai']) {
            return back()->with('error', 'Jadwal proyek sudah sesuai dengan usulan yang disepakati.');
        }

        $project = $preview['project'];
        $updated = array_replace($project, [
            'tanggalMulai' => $preview['newMulai'],
            'tanggalSelesai' => $preview['newSelesai'],
        ]);

        $detector = new ConflictDetector;
        $allWithUpdated = array_map(
            fn (array $item): array => $item['id'] === $updated['id'] ? $updated : $item,
            $projects,
        );
        $others = array_values(array_filter(
            $allWithUpdated,
            fn (array $item): bool => $item['id'] !== $updated['id'],
        ));
        $detected = $detector->detect($updated, $others);
        $existingMap = collect($this->projects->allConflicts($request, $today))->keyBy('id')->all();
        $enriched = [];

        foreach ($detected as $item) {
            $existing = $existingMap[$item['id']] ?? null;
            $wasResolved = ($existing['status'] ?? null) === 'TERSELESAIKAN';
            $enriched[$item['id']] = array_replace($existing ?? $item, $item, [
                'status' => $wasResolved ? 'BARU' : ($existing['status'] ?? 'BARU'),
                'tinjauanTeknis' => $wasResolved ? null : ($existing['tinjauanTeknis'] ?? null),
            ]);
        }

        $updated['conflictIds'] = array_keys($enriched);
        $updated['izinBlockedReason'] = $this->blockedReasonFor($updated, array_values($enriched));

        $overrides = $request->session()->get(ProjectController::SESSION_OVERRIDES, []);
        $overrides[$updated['id']] = $updated;
        $request->session()->put(ProjectController::SESSION_OVERRIDES, $overrides);

        $conflictOverrides = $request->session()->get(ProjectController::SESSION_CONFLICTS, []);

        foreach ($enriched as $id => $item) {
            $conflictOverrides[$id] = $item;
        }

        if (isset($conflictOverrides[$konflikId])) {
            $conflictOverrides[$konflikId] = array_replace($conflictOverrides[$konflikId], $conflict, $enriched[$konflikId] ?? [
                'status' => 'TERSELESAIKAN',
            ]);
        } else {
            $conflictOverrides[$konflikId] = $enriched[$konflikId] ?? array_replace($conflict, ['status' => 'TERSELESAIKAN']);
        }

        if (! isset($enriched[$konflikId])) {
            $conflictOverrides[$konflikId] = array_replace($conflict, ['status' => 'TERSELESAIKAN']);
        }

        $request->session()->put(ProjectController::SESSION_CONFLICTS, $conflictOverrides);

        $coordination['applied'][$updated['id']] = [
            'oldMulai' => $preview['oldMulai'],
            'oldSelesai' => $preview['oldSelesai'],
            'newMulai' => $preview['newMulai'],
            'newSelesai' => $preview['newSelesai'],
            'appliedAt' => CarbonImmutable::now('Asia/Makassar')->toIso8601String(),
        ];
        $this->storeCoordination($request, $konflikId, $coordination);

        $this->pushNotification(
            $request,
            $konflikId,
            'Jadwal '.$updated['nama'].' diterapkan: '.$this->formatDateId($preview['oldMulai']).' - '.$this->formatDateId($preview['oldSelesai'])
                .' menjadi '.$this->formatDateId($preview['newMulai']).' - '.$this->formatDateId($preview['newSelesai']).'.',
            'JADWAL',
        );

        return back()->with('success', 'Jadwal '.$updated['nama'].' diterapkan. Detektor dijalankan ulang untuk memeriksa dampaknya.');
    }

    private function renderWorkspace(Request $request, ?string $requestedId, string $component): Response
    {
        [$roleEnum, $instansi, $isAdmin] = $this->roleContext($request);
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $projects = $this->projects->allProjects($request, $today);
        $scoped = $this->sortConflicts($this->scopedConflicts(
            $this->projects->allConflicts($request, $today),
            $roleEnum,
            $isAdmin,
        ));
        $details = array_map(fn (array $conflict): array => $this->conflictDetail($conflict, $projects), $scoped);
        $selected = null;

        if ($requestedId !== null) {
            $foundGlobally = collect($details)->firstWhere('id', $requestedId);
            abort_if($foundGlobally === null && $this->findConflict($this->projects->allConflicts($request, $today), $requestedId) !== null, 403);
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
        Request $request,
        array $detail,
        array $projects,
        UserRole $roleEnum,
        string $instansi,
        bool $isAdmin,
        CarbonImmutable $today,
    ): array {
        $konflikId = $detail['id'];
        $core = $this->gemini->core(
            $detail,
            $detail['projectA'],
            $detail['projectB'],
            $projects,
            $today->format('Y-m-d'),
        );

        $perspective = $this->gemini->perspective(
            $instansi,
            (string) ($core['inputHash'] ?? hash('sha256', $konflikId)),
            $detail,
            $detail['projectA'],
            $detail['projectB'],
            $core['data'] ?? [],
        );

        $agencies = $this->agencies($detail);
        $reviews = $this->reviewsPayload($request, $konflikId, $agencies);
        $coordination = $this->coordinationState($request, $konflikId);
        $adjustmentPending = $this->hasAdjustmentRequest($this->reviewsState($request, $konflikId), $agencies);
        $status = $detail['status'];
        $submittedBy = $coordination['submittedBy'] ?? null;
        $activeSubmission = $status === 'DALAM_KOORDINASI' && $coordination !== null && $coordination['option'] !== null;

        $canSubmit = ! in_array($status, ['DISEPAKATI', 'TERSELESAIKAN'], true)
            && (($isAdmin || in_array($instansi, $agencies, true)))
            && (! $activeSubmission || $adjustmentPending);

        $isPartner = ! $isAdmin && in_array($instansi, $agencies, true) && $submittedBy !== $instansi;
        $canApprove = $isPartner && $activeSubmission && ! $adjustmentPending
            && ($this->reviewStatus($this->reviewsState($request, $konflikId), $instansi) !== 'SEPAKAT');
        $canRequestAdjustment = $isPartner && $activeSubmission && ! $adjustmentPending;
        $applyPreview = ! $isAdmin
            && $status === 'DISEPAKATI'
            && $coordination !== null
            && (int) $coordination['option'] === 2
            ? $this->applyPreview($detail, $coordination, $instansi)
            : null;

        $canApplySchedule = $applyPreview !== null
            && ($applyPreview['oldMulai'] !== $applyPreview['newMulai']
                || $applyPreview['oldSelesai'] !== $applyPreview['newSelesai']);

        $technicalReview = is_array($detail['tinjauanTeknis'] ?? null)
            ? $detail['tinjauanTeknis']
            : null;

        return [
            'recommendation' => $this->recommendationPresentation($core),
            'perspective' => $this->perspectivePresentation($perspective, $roleEnum, $instansi),
            'reviews' => $reviews,
            'coordination' => [
                'option' => $coordination['option'] ?? null,
                'optionLabel' => isset($coordination['option']) ? 'Opsi '.$coordination['option'] : null,
                'submittedBy' => $submittedBy,
                'submittedByLabel' => $this->instansiLabel((string) $submittedBy),
                'submittedAt' => $coordination['submittedAt'] ?? null,
                'submittedAtLabel' => $this->formatTimestamp($coordination['submittedAt'] ?? null),
                'applied' => array_values($coordination['applied'] ?? []),
                'active' => $activeSubmission,
                'adjustmentPending' => $adjustmentPending,
            ],
            'permissions' => [
                'canSubmit' => $canSubmit,
                'canApprove' => $canApprove,
                'canRequestAdjustment' => $canRequestAdjustment,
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
            'reviewsNotifications' => $this->notificationsPayload($request, $konflikId),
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
            'data' => $core['data'] ?? null,
            'validasiAlgoritma' => $core['validasiAlgoritma'] ?? null,
            'stale' => (bool) ($core['stale'] ?? false),
            'error' => $core['error'] ?? null,
        ];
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
            'data' => $perspective['data'] ?? null,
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
            'instansiALabel' => $this->instansiLabel($conflict['instansiA']),
            'instansiBLabel' => $this->instansiLabel($conflict['instansiB']),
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
            'instansiLabel' => $this->instansiLabel($project['instansi']),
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
                            'label' => $this->instansiLabel($first).' - '.$this->instansiLabel($second),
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
                        'hint' => $this->instansiLabel($project['instansi']).' - '.$project['ruasJalan'],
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
                        'hint' => 'Galian '.$this->instansiLabel($other['instansi']).' ('.$other['jenisLabel'].') mulai '.$this->formatDateId($other['tanggalMulai'])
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
                    'label' => 'Zona terpakai '.$this->instansiLabel($other['instansi']).' - '.$other['jenisLabel'],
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
                    'label' => 'Peluang menumpang galian '.$this->instansiLabel($opportunity['instansi']).' - '.$opportunity['jenisLabel'],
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
     * @param  array<string, mixed>|null  $coordination
     * @return array<string, mixed>|null
     */
    private function applyPreview(array $detail, ?array $coordination, string $instansi): ?array
    {
        if ($coordination === null || (int) $coordination['option'] !== 2) {
            return null;
        }

        $sequence = null;

        foreach ($coordination['sequence'] ?? [] as $item) {
            if (($item['instansi'] ?? null) === $instansi) {
                $sequence = $item;
                break;
            }
        }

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
            'project' => $project,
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
     * @param  array<string, mixed>  $conflict
     * @return list<string>
     */
    private function agencies(array $conflict): array
    {
        return array_values(array_unique([$conflict['instansiA'], $conflict['instansiB']]));
    }

    /**
     * @return array<string, array{status: string, alasan: string|null, waktu: string|null}>
     */
    private function reviewsState(Request $request, string $konflikId): array
    {
        $all = $request->session()->get(self::SESSION_REVIEWS, []);
        $stored = is_array($all[$konflikId] ?? null) ? $all[$konflikId] : [];

        return array_map(fn (array $row): array => [
            'status' => (string) ($row['status'] ?? 'MENUNGGU'),
            'alasan' => $row['alasan'] ?? null,
            'waktu' => $row['waktu'] ?? null,
        ], $stored);
    }

    /**
     * @param  array<string, array{status: string, alasan: string|null, waktu: string|null}>  $reviews
     */
    private function storeReviews(Request $request, string $konflikId, array $reviews): void
    {
        $all = $request->session()->get(self::SESSION_REVIEWS, []);
        $all[$konflikId] = $reviews;
        $request->session()->put(self::SESSION_REVIEWS, $all);
    }

    /**
     * @param  list<string>  $agencies
     * @return list<array{instansi: string, instansiLabel: string, status: string, statusLabel: string, alasan: string|null, waktu: string|null, waktuLabel: string|null}>
     */
    private function reviewsPayload(Request $request, string $konflikId, array $agencies): array
    {
        $stored = $this->reviewsState($request, $konflikId);
        $rows = [];

        foreach ($agencies as $agency) {
            $row = $stored[$agency] ?? ['status' => 'MENUNGGU', 'alasan' => null, 'waktu' => null];
            $status = $row['status'];

            $rows[] = [
                'instansi' => $agency,
                'instansiLabel' => $this->instansiLabel($agency),
                'status' => $status,
                'statusLabel' => self::REVIEW_LABEL[$status] ?? $status,
                'alasan' => $row['alasan'],
                'waktu' => $row['waktu'],
                'waktuLabel' => $this->formatTimestamp($row['waktu']),
            ];
        }

        return $rows;
    }

    /**
     * @return array{option: int|null, submittedBy: string|null, submittedAt: string|null, applied: array<string, mixed>, sequence: list<array<string, mixed>>}|null
     */
    private function coordinationState(Request $request, string $konflikId): ?array
    {
        $all = $request->session()->get(self::SESSION_COORDINATIONS, []);
        $state = $all[$konflikId] ?? null;

        if (! is_array($state)) {
            return null;
        }

        return [
            'option' => isset($state['option']) ? (int) $state['option'] : null,
            'submittedBy' => $state['submittedBy'] ?? null,
            'submittedAt' => $state['submittedAt'] ?? null,
            'applied' => is_array($state['applied'] ?? null) ? $state['applied'] : [],
            'sequence' => is_array($state['sequence'] ?? null) ? array_values($state['sequence']) : [],
        ];
    }

    /**
     * @param  array<string, mixed>  $state
     */
    private function storeCoordination(Request $request, string $konflikId, array $state): void
    {
        $all = $request->session()->get(self::SESSION_COORDINATIONS, []);
        $all[$konflikId] = $state;
        $request->session()->put(self::SESSION_COORDINATIONS, $all);
    }

    /**
     * @param  array<string, array{status: string}>  $reviews
     * @param  list<string>  $agencies
     */
    private function hasAdjustmentRequest(array $reviews, array $agencies): bool
    {
        foreach ($agencies as $agency) {
            if (($reviews[$agency]['status'] ?? 'MENUNGGU') === 'MINTA_PENYESUAIAN') {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  array<string, array{status: string}>  $reviews
     */
    private function reviewStatus(array $reviews, string $agency): string
    {
        return $reviews[$agency]['status'] ?? 'MENUNGGU';
    }

    /**
     * @param  array<string, mixed>  $conflict
     * @param  array<string, mixed>  $changes
     */
    private function updateConflict(Request $request, array $conflict, array $changes): void
    {
        $overrides = $request->session()->get(ProjectController::SESSION_CONFLICTS, []);
        $id = $conflict['id'];
        $overrides[$id] = array_replace($overrides[$id] ?? $conflict, $changes, ['id' => $id]);
        $request->session()->put(ProjectController::SESSION_CONFLICTS, $overrides);
    }

    private function pushNotification(Request $request, string $konflikId, string $message, string $type): void
    {
        $all = $request->session()->get(self::SESSION_NOTIFICATIONS, []);
        $list = is_array($all[$konflikId] ?? null) ? $all[$konflikId] : [];
        $now = CarbonImmutable::now('Asia/Makassar');
        $list[] = [
            'id' => $konflikId.'-'.count($list).'-'.$now->timestamp,
            'pesan' => $message,
            'tipe' => $type,
            'waktu' => $now->toIso8601String(),
            'waktuLabel' => $now->translatedFormat('d M Y, H:i').' WITA',
        ];
        $all[$konflikId] = array_slice($list, -10);
        $request->session()->put(self::SESSION_NOTIFICATIONS, $all);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function notificationsPayload(Request $request, string $konflikId): array
    {
        $all = $request->session()->get(self::SESSION_NOTIFICATIONS, []);

        return array_reverse(is_array($all[$konflikId] ?? null) ? array_values($all[$konflikId]) : []);
    }

    /**
     * @param  array<string, mixed>  $project
     * @param  list<array<string, mixed>>  $activeConflicts
     */
    private function blockedReasonFor(array $project, array $activeConflicts): ?string
    {
        if (($project['statusIzin'] ?? null) !== 'DALAM_PENGAJUAN') {
            return null;
        }

        foreach ($activeConflicts as $conflict) {
            if (($conflict['tingkat'] ?? null) === 'SEDANG' || ($conflict['status'] ?? null) === 'TERSELESAIKAN') {
                continue;
            }

            if (in_array($project['instansi'], [$conflict['instansiA'] ?? null, $conflict['instansiB'] ?? null], true)) {
                return ($conflict['tipe'] === 'GALI_TUTUP_GALI'
                    ? 'Konflik gali-tutup-gali (ungu)'
                    : 'Konflik lokasi & jadwal (merah)').' dengan '.$this->instansiLabel(
                        $conflict['instansiA'] === $project['instansi'] ? $conflict['instansiB'] : $conflict['instansiA'],
                    ).' belum disepakati.';
            }
        }

        return null;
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

    private function instansiLabel(?string $instansi): string
    {
        return self::INSTANSI_LABEL[$instansi ?? ''] ?? (string) ($instansi ?? '-');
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
            ->settings(['locale' => 'id'])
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
