<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\Project;
use App\Services\ProjectRegistry;
use App\Support\CaraKerja;
use App\Support\FieldInsights;
use App\Support\Instansi;
use App\Support\JenisPekerjaan;
use App\Support\Kelurahan;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ProjectController extends Controller
{
    private const INSTANSI = [
        'PEMKOT' => 'Pemkot / Kominfo',
        'DINAS_PU' => 'Dinas PU',
        'PDAM' => 'PDAM',
        'PLN' => 'PLN',
        'ISP' => 'ISP',
    ];

    /** Sama dengan batas peta di `resources/js/lib/peta-dasar.ts`. */
    private const BATAS_MAKASSAR = ['bujur' => [119.35, 119.59], 'lintang' => [-5.28, -4.99]];

    private const TAHUN_KE_DEPAN = 10;

    /**
     * Saran kelurahan dan titik tengah ruas (OpenStreetMap) untuk form.
     *
     * @var array<string, array{kelurahan: list<string>, pusat: array{0: float, 1: float}}>
     */
    private const RUAS_JALAN = [
        'Jl. Aroepala' => ['kelurahan' => ['Gunung Sari', 'Karunrung'], 'pusat' => [119.4566, -5.17603]],
        'Jl. Pengayoman' => ['kelurahan' => ['Masale'], 'pusat' => [119.4473, -5.15952]],
        'Jl. Penghibur' => ['kelurahan' => ['Losari'], 'pusat' => [119.40815, -5.1438]],
        'Jl. Perintis Kemerdekaan' => ['kelurahan' => ['Tamalanrea', 'Daya'], 'pusat' => [119.49902, -5.12936]],
        'Jl. Andi Pangerang Pettarani' => ['kelurahan' => ['Gunung Sari', 'Tamamaung'], 'pusat' => [119.43752, -5.15073]],
        'Jl. Letjen Hertasning' => ['kelurahan' => ['Gunung Sari', 'Minasa Upa'], 'pusat' => [119.44537, -5.16409]],
        'Jl. Sultan Alauddin' => ['kelurahan' => ['Karunrung', 'Kassi-Kassi'], 'pusat' => [119.43567, -5.17622]],
        'Jl. Urip Sumoharjo' => ['kelurahan' => ['Panaikang', 'Sinrijala'], 'pusat' => [119.44421, -5.13819]],
        'Jl. Dr. Ratulangi' => ['kelurahan' => ['Mangkura', 'Sawerigading'], 'pusat' => [119.41675, -5.15848]],
        'Jl. Cendrawasih' => ['kelurahan' => ['Mangkura', 'Maloku'], 'pusat' => [119.41231, -5.15757]],
        'Jl. Ahmad Yani' => ['kelurahan' => ['Baraya', 'Bontoala'], 'pusat' => [119.41311, -5.13306]],
        'Jl. Veteran Selatan' => ['kelurahan' => ['Maradekaya', 'Mangkura'], 'pusat' => [119.42411, -5.15541]],
        'Jl. Boulevard' => ['kelurahan' => ['Masale', 'Tamamaung'], 'pusat' => [119.43909, -5.15544]],
        'Jl. Metro Tanjung Bunga' => ['kelurahan' => ['Tanjung Mardeka'], 'pusat' => [119.39095, -5.1811]],
    ];

    /**
     * @var array<string, array{nama: string, kontak: string}>
     */
    private const PIC = [
        'PEMKOT' => ['nama' => 'Admin Pemkot', 'kontak' => '0812-4100-2200'],
        'DINAS_PU' => ['nama' => 'Andi Baso', 'kontak' => '0812-4100-2202'],
        'PDAM' => ['nama' => 'Rahmat Hidayat', 'kontak' => '0812-4100-2201'],
        'PLN' => ['nama' => 'Sitti Aminah', 'kontak' => '0812-4100-2203'],
        'ISP' => ['nama' => 'Fajar Pratama', 'kontak' => '0812-4100-2204'],
    ];

    public function __construct(private readonly ProjectRegistry $registry) {}

    /**
     * Render the scoped project list with strict server-side RBAC.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $roleEnum = $user?->roleEnum() ?? UserRole::ADMIN_PEMKOT;
        $role = $roleEnum->value;
        $instansi = $roleEnum->instansi() ?? 'PEMKOT';
        $isAdmin = $roleEnum === UserRole::ADMIN_PEMKOT;

        $today = $this->registry->hariIni();

        $projects = $this->registry->projects();

        // Strict RBAC projection: non-admin sees full rows only for own agency.
        // Other agencies appear as occupied zones with metadata only (no name, progress, permit, or PIC).
        $visibleProjects = array_map(function (array $project) use ($isAdmin, $instansi): array {
            if ($isAdmin || $project['instansi'] === $instansi) {
                return [
                    'id' => $project['id'],
                    'nama' => $project['nama'],
                    'instansi' => $project['instansi'],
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
                    'conflictIds' => $project['conflictIds'],
                    'izinBlockedReason' => $project['izinBlockedReason'],
                    'isZoneOnly' => false,
                ];
            }

            return [
                'id' => $project['id'],
                'nama' => 'Zona terpakai '.Instansi::label($project['instansi']),
                'instansi' => $project['instansi'],
                'jenisPekerjaan' => $project['jenisPekerjaan'],
                'jenisLabel' => $project['jenisLabel'],
                'ruasJalan' => $project['ruasJalan'],
                'kelurahan' => [],
                'tanggalMulai' => $project['tanggalMulai'],
                'tanggalSelesai' => $project['tanggalSelesai'],
                'statusIzin' => null,
                'statusPelaksanaan' => null,
                'progres' => null,
                'dampakAkses' => null,
                'dampakLabel' => null,
                'conflictIds' => [],
                'izinBlockedReason' => null,
                'isZoneOnly' => true,
            ];
        }, $projects);

        return Inertia::render('proyek/index', [
            'today' => $today->format('Y-m-d'),
            'role' => $role,
            'roleLabel' => $roleEnum->shortLabel(),
            'instansi' => $instansi,
            'isAdmin' => $isAdmin,
            'projects' => $visibleProjects,
        ]);
    }

    /**
     * Render a project detail page with strict RBAC and role-specific field panel.
     */
    public function show(Request $request, string $id): Response
    {
        $user = $request->user();
        $roleEnum = $user?->roleEnum() ?? UserRole::ADMIN_PEMKOT;
        $role = $roleEnum->value;
        $instansi = $roleEnum->instansi() ?? 'PEMKOT';
        $isAdmin = $roleEnum === UserRole::ADMIN_PEMKOT;

        $today = $this->registry->hariIni();

        $projects = $this->registry->projects();
        $project = collect($projects)->firstWhere('id', $id);

        abort_if($project === null, 404);

        $conflicts = $this->registry->conflicts();

        $projectConflicts = array_values(array_filter(
            $conflicts,
            fn (array $conflict): bool => in_array($conflict['id'], $project['conflictIds'], true)
                && ($conflict['projectAId'] === $id || $conflict['projectBId'] === $id),
        ));

        $isOwner = $project['instansi'] === $instansi;
        $fullAccess = $isAdmin || $isOwner;
        $isOpposingParty = ! $fullAccess
            && $this->isOpposingParty($projectConflicts, $instansi);

        abort_unless($fullAccess || $isOpposingParty, 403);

        $access = $fullAccess ? 'full' : 'limited';
        $visibleConflicts = $access === 'limited'
            ? array_values(array_filter(
                $projectConflicts,
                fn (array $conflict): bool => $conflict['instansiA'] === $instansi || $conflict['instansiB'] === $instansi,
            ))
            : $projectConflicts;

        $projectPayload = [
            'id' => $project['id'],
            'nama' => $project['nama'],
            'instansi' => $project['instansi'],
            'jenisPekerjaan' => $project['jenisPekerjaan'],
            'jenisLabel' => $project['jenisLabel'],
            'ruasJalan' => $project['ruasJalan'],
            'kelurahan' => $project['kelurahan'],
            'tanggalMulai' => $project['tanggalMulai'],
            'tanggalSelesai' => $project['tanggalSelesai'],
            'statusIzin' => $fullAccess ? $project['statusIzin'] : null,
            'statusPelaksanaan' => $fullAccess ? $project['statusPelaksanaan'] : null,
            'progres' => $fullAccess ? $project['progres'] : null,
            'dampakAkses' => $project['dampakAkses'],
            'dampakLabel' => $project['dampakLabel'],
            'koridor' => $project['koridor'],
            'conflictIds' => $access === 'limited'
                ? array_map(fn (array $conflict): string => $conflict['id'], $visibleConflicts)
                : $project['conflictIds'],
            'izinBlockedReason' => $fullAccess ? $project['izinBlockedReason'] : null,
            'picNama' => $fullAccess ? $project['picNama'] : null,
            'picKontak' => $fullAccess ? $project['picKontak'] : null,
            'catatanAdmin' => $fullAccess ? $project['catatanAdmin'] : null,
            'caraKerja' => CaraKerja::baca($project['caraKerja']),
            'terlaluDangkal' => CaraKerja::terlaluDangkal($project['caraKerja']),
            'dokumenKurang' => $fullAccess ? $project['dokumenKurang'] : [],
            'isZoneOnly' => false,
        ];

        $aspal = $fullAccess
            ? (new FieldInsights($projects, $projectConflicts, $today))->jendelaPengaspalan($project)
            : null;

        $publicUrl = route('publik.proyek', ['id' => $project['id']], false);
        $qrDataUri = $fullAccess
            ? $this->makeQrDataUri(route('publik.proyek', ['id' => $project['id']]))
            : null;

        return Inertia::render('proyek/show', [
            'today' => $today->format('Y-m-d'),
            'role' => $role,
            'roleLabel' => $roleEnum->shortLabel(),
            'instansi' => $instansi,
            'isAdmin' => $isAdmin,
            'isOwner' => $isOwner,
            'access' => $access,
            'canValidatePermit' => $isAdmin,
            'canUpdateProgress' => $fullAccess,
            'project' => $projectPayload,
            'conflicts' => $visibleConflicts,
            'aspalDilindungiSampai' => $aspal['protectionEndsAt'] ?? null,
            'qrDataUri' => $qrDataUri,
            'publicDetailAvailable' => Project::query()->visibleToPublic()->whereKey(Project::idDariKode($id))->exists(),
            'publicUrl' => $publicUrl,
        ]);
    }

    /**
     * Render the shared create-project form.
     */
    public function create(Request $request): Response
    {
        [$roleEnum, $instansi, $isAdmin] = $this->roleContext($request);
        $today = $this->registry->hariIni();
        $defaultInstansi = $isAdmin ? 'DINAS_PU' : $instansi;
        $defaultPic = self::PIC[$defaultInstansi] ?? self::PIC['PEMKOT'];

        $initial = [
            'id' => null,
            'nama' => '',
            'instansi' => $defaultInstansi,
            'jenisPekerjaan' => array_key_first(JenisPekerjaan::untuk($defaultInstansi)),
            'ruasJalan' => '',
            'kelurahan' => [],
            'picNama' => $defaultPic['nama'],
            'picKontak' => $defaultPic['kontak'],
            'tanggalMulai' => $today->addDays(1)->format('Y-m-d'),
            'tanggalSelesai' => $today->addDays(11)->format('Y-m-d'),
            'dampakAkses' => 'TIDAK_ADA',
            'dampakKeterangan' => null,
            'statusIzin' => 'DALAM_PENGAJUAN',
            'statusPelaksanaan' => 'DIRENCANAKAN',
            'progres' => 0,
            'koridor' => [],
            'caraKerja' => [],
            'dokumen' => [],
        ];

        return Inertia::render(
            'proyek/form',
            $this->formPayload($request, $roleEnum, $instansi, $isAdmin, 'create', $initial),
        );
    }

    /**
     * Render the shared edit-project form with ownership RBAC.
     */
    public function edit(Request $request, string $id): Response
    {
        [$roleEnum, $instansi, $isAdmin] = $this->roleContext($request);
        $today = $this->registry->hariIni();
        $projects = $this->registry->projects();
        $project = collect($projects)->firstWhere('id', $id);

        abort_if($project === null, 404);
        abort_unless($isAdmin || $project['instansi'] === $instansi, 403);

        return Inertia::render(
            'proyek/form',
            $this->formPayload(
                $request,
                $roleEnum,
                $instansi,
                $isAdmin,
                'edit',
                $this->formProject($project),
            ),
        );
    }

    /**
     * Simpan proyek baru, lalu tampilkan hasil pemeriksaan konfliknya.
     */
    public function store(Request $request): RedirectResponse
    {
        $report = $this->registry->create($this->projectData($request), $request->user());

        return $this->redirectWithReport($report);
    }

    /**
     * Simpan perubahan proyek, lalu tampilkan hasil pemeriksaan konfliknya.
     */
    public function update(Request $request, string $id): RedirectResponse
    {
        $this->pastikanBolehMengubah($request, $id);

        $report = $this->registry->update($id, $this->projectData($request), $request->user());

        return $this->redirectWithReport($report);
    }

    /**
     * Keputusan izin, khusus Admin Pemkot.
     */
    public function updatePermit(Request $request, string $id): RedirectResponse
    {
        [, , $isAdmin] = $this->roleContext($request);
        abort_unless($isAdmin, 403);

        $data = $request->validate([
            'statusIzin' => ['required', 'string', 'in:DALAM_PENGAJUAN,BERIZIN,PERLU_REVISI'],
            'catatan' => ['nullable', 'required_if:statusIzin,PERLU_REVISI', 'string', 'max:300'],
        ], [
            'statusIzin.in' => 'Status izin tidak valid.',
            'catatan.required_if' => 'Catatan revisi wajib diisi sebelum mengembalikan pengajuan.',
            'catatan.max' => 'Catatan maksimal 300 karakter.',
        ]);

        $this->registry->ubahIzin($id, $data['statusIzin'], $data['catatan'] ?? null, $request->user());

        return back()->with('success', 'Keputusan izin tersimpan.');
    }

    /**
     * Status pelaksanaan dan progres, oleh pemilik proyek atau Admin Pemkot.
     */
    public function updateProgress(Request $request, string $id): RedirectResponse
    {
        $isAdmin = $this->pastikanBolehMengubah($request, $id);

        $data = $request->validate([
            'statusPelaksanaan' => ['required', 'string', 'in:DIRENCANAKAN,SEDANG_BERJALAN,SELESAI'],
            'progres' => ['required', 'integer', 'min:0', 'max:100', Rule::when(
                $request->input('statusPelaksanaan') !== 'SELESAI',
                ['max:99'],
            )],
        ], [
            'statusPelaksanaan.in' => 'Status pelaksanaan tidak valid.',
            'progres.max' => 'Progres 100% hanya berlaku untuk status Selesai.',
        ]);

        $this->registry->ubahPelaksanaan($id, $data['statusPelaksanaan'], (int) $data['progres'], $isAdmin, $request->user());

        return back()->with('success', 'Progres pekerjaan tersimpan.');
    }

    /**
     * @param  array<string, mixed>  $report
     */
    private function redirectWithReport(array $report): RedirectResponse
    {
        return redirect()
            ->route('proyek.edit', ['id' => $report['savedProjectId']])
            ->with('projectConflictReport', $report);
    }

    /**
     * @return bool Apakah pengguna adalah Admin Pemkot.
     */
    private function pastikanBolehMengubah(Request $request, string $id): bool
    {
        [, $instansi, $isAdmin] = $this->roleContext($request);
        $project = Project::query()->findOrFail(Project::idDariKode($id));

        abort_unless($isAdmin || $project->instansi === $instansi, 403);

        return $isAdmin;
    }

    /**
     * Isian form yang sudah divalidasi, dalam nama kolom tabel `projects`.
     *
     * @return array<string, mixed>
     */
    private function projectData(Request $request): array
    {
        [, $instansi, $isAdmin] = $this->roleContext($request);
        $dipilih = $request->input('instansi');
        $data = $this->validateProject($request, match (true) {
            ! $isAdmin => $instansi,
            is_string($dipilih) => $dipilih,
            default => '',
        });

        return [
            'nama' => $data['nama'],
            'instansi' => $isAdmin ? $data['instansi'] : $instansi,
            'jenis_pekerjaan' => $data['jenisPekerjaan'],
            'ruas_jalan' => $data['ruasJalan'],
            'kelurahan' => $data['kelurahan'],
            'pic_nama' => $data['picNama'],
            'pic_kontak' => $data['picKontak'],
            'tanggal_mulai' => $data['tanggalMulai'],
            'tanggal_selesai' => $data['tanggalSelesai'],
            'dampak_akses' => $data['dampakAkses'],
            'dampak_keterangan' => $data['dampakKeterangan'],
            'koridor' => $data['koridor'],
            'cara_kerja' => $data['caraKerja'],
            'dokumen' => $data['dokumen'],
        ];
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

    /**
     * @param  array<string, mixed>  $initial
     * @return array<string, mixed>
     */
    private function formPayload(
        Request $request,
        UserRole $roleEnum,
        string $instansi,
        bool $isAdmin,
        string $mode,
        array $initial,
    ): array {
        $today = $this->registry->hariIni();

        return [
            'mode' => $mode,
            'role' => $roleEnum->value,
            'roleLabel' => $roleEnum->shortLabel(),
            'instansi' => $instansi,
            'isAdmin' => $isAdmin,
            'instansiLocked' => ! $isAdmin,
            'initial' => $initial,
            'instansiOptions' => self::INSTANSI,
            'jenisPerInstansi' => array_map(
                JenisPekerjaan::untuk(...),
                array_combine(array_keys(self::INSTANSI), array_keys(self::INSTANSI)),
            ),
            'dampakOptions' => Project::DAMPAK_LABEL,
            'caraKerjaForm' => CaraKerja::form(),
            'kelurahanGroups' => Kelurahan::GRUP,
            'ruasJalan' => self::RUAS_JALAN,
            'zonaTerpakai' => $this->zonaTerpakai($initial['id']),
            'today' => $today->format('Y-m-d'),
            'conflictReport' => $request->session()->get('projectConflictReport'),
        ];
    }

    /**
     * Koridor proyek lain yang belum selesai untuk peta form, tanpa nama, PIC, izin, maupun progres.
     *
     * @return list<array<string, mixed>>
     */
    private function zonaTerpakai(?string $kecualiId): array
    {
        $lain = array_filter(
            $this->registry->projects(),
            fn (array $project): bool => $project['id'] !== $kecualiId
                && $project['statusPelaksanaan'] !== 'SELESAI',
        );

        return array_values(array_map(fn (array $project): array => [
            'id' => $project['id'],
            'instansi' => $project['instansi'],
            'ruasJalan' => $project['ruasJalan'],
            'tanggalMulai' => $project['tanggalMulai'],
            'tanggalSelesai' => $project['tanggalSelesai'],
            'koridor' => $project['koridor'],
        ], $lain));
    }

    /**
     * @param  array<string, mixed>  $project
     * @return array<string, mixed>
     */
    private function formProject(array $project): array
    {
        $pic = self::PIC[$project['instansi']] ?? self::PIC['PEMKOT'];

        return [
            'id' => $project['id'],
            'nama' => $project['nama'],
            'instansi' => $project['instansi'],
            'jenisPekerjaan' => $project['jenisPekerjaan'],
            'ruasJalan' => $project['ruasJalan'],
            'kelurahan' => $project['kelurahan'],
            'picNama' => $project['picNama'] ?? $pic['nama'],
            'picKontak' => $project['picKontak'] ?? $pic['kontak'],
            'tanggalMulai' => $project['tanggalMulai'],
            'tanggalSelesai' => $project['tanggalSelesai'],
            'dampakAkses' => $project['dampakAkses'],
            'dampakKeterangan' => $project['dampakKeterangan'] ?? null,
            'statusIzin' => $project['statusIzin'],
            'statusPelaksanaan' => $project['statusPelaksanaan'],
            'progres' => $project['progres'],
            'koridor' => array_map(
                fn (array $point): array => [(float) $point[0], (float) $point[1]],
                $project['koridor'],
            ),
            'caraKerja' => $project['caraKerja'] ?? [],
            'dokumen' => $project['dokumen'] ?? [],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function validateProject(Request $request, string $instansi): array
    {
        $batasTanggal = $this->registry->hariIni()->addYears(self::TAHUN_KE_DEPAN)->format('Y-m-d');

        $validator = Validator::make($request->all(), [
            'nama' => ['required', 'string', 'max:120'],
            'instansi' => ['required', 'string', 'in:'.implode(',', array_keys(self::INSTANSI))],
            'jenisPekerjaan' => ['required', 'string', Rule::in(array_keys(JenisPekerjaan::untuk($instansi)))],
            'ruasJalan' => ['required', 'string', 'max:160'],
            'kelurahan' => ['required', 'array', 'min:1', 'max:30'],
            'kelurahan.*' => ['string', 'max:80'],
            'picNama' => ['required', 'string', 'max:100'],
            'picKontak' => ['required', 'string', 'max:30'],
            'tanggalMulai' => ['required', 'date_format:Y-m-d', 'after_or_equal:2000-01-01'],
            'tanggalSelesai' => ['required', 'date_format:Y-m-d', 'after_or_equal:tanggalMulai', 'before_or_equal:'.$batasTanggal],
            'dampakAkses' => ['required', 'string', 'in:'.implode(',', array_keys(Project::DAMPAK_LABEL))],
            'dampakKeterangan' => ['nullable', 'string', 'max:140'],
            'koridor' => ['required', 'array', 'min:1', 'max:30'],
            'koridor.*' => ['array', 'size:2'],
            ...CaraKerja::aturan($instansi, $request->input('caraKerja.metode')),
        ], [
            ...CaraKerja::pesan(),
            'nama.required' => 'Nama proyek wajib diisi.',
            'nama.max' => 'Nama proyek maksimal 120 karakter.',
            'instansi.required' => 'Instansi wajib dipilih.',
            'instansi.in' => 'Instansi tidak valid.',
            'jenisPekerjaan.required' => 'Jenis pekerjaan wajib dipilih.',
            'jenisPekerjaan.in' => 'Jenis pekerjaan ini bukan milik instansi tersebut.',
            'ruasJalan.required' => 'Ruas jalan wajib diisi.',
            'ruasJalan.max' => 'Ruas jalan maksimal 160 karakter.',
            'kelurahan.required' => 'Pilih minimal satu kelurahan terdampak.',
            'kelurahan.min' => 'Pilih minimal satu kelurahan terdampak.',
            'kelurahan.max' => 'Kelurahan terdampak maksimal 30.',
            'picNama.required' => 'Nama PIC wajib diisi.',
            'picKontak.required' => 'Kontak PIC wajib diisi.',
            'tanggalMulai.required' => 'Tanggal mulai wajib diisi.',
            'tanggalMulai.date_format' => 'Format tanggal mulai tidak valid.',
            'tanggalMulai.after_or_equal' => 'Tanggal mulai terlalu lama.',
            'tanggalSelesai.before_or_equal' => 'Tanggal selesai maksimal '.self::TAHUN_KE_DEPAN.' tahun dari sekarang.',
            'tanggalSelesai.required' => 'Tanggal selesai wajib diisi.',
            'tanggalSelesai.date_format' => 'Format tanggal selesai tidak valid.',
            'tanggalSelesai.after_or_equal' => 'Tanggal selesai tidak boleh sebelum tanggal mulai.',
            'dampakAkses.required' => 'Dampak akses wajib dipilih.',
            'dampakAkses.in' => 'Dampak akses tidak valid.',
            'dampakKeterangan.max' => 'Keterangan dampak maksimal 140 karakter.',
            'koridor.required' => 'Tentukan minimal satu titik koridor pada peta.',
            'koridor.min' => 'Tentukan minimal satu titik koridor pada peta.',
            'koridor.max' => 'Koridor maksimal 30 titik.',
            'koridor.*.array' => 'Titik koridor tidak valid.',
            'koridor.*.size' => 'Titik koridor harus berisi koordinat [lng, lat].',
        ]);

        $validator->after(function ($validator) use ($request): void {
            $kelurahan = $request->input('kelurahan');

            if (is_array($kelurahan)) {
                $allowed = [];

                foreach (Kelurahan::GRUP as $group) {
                    foreach ($group['kelurahan'] as $name) {
                        $allowed[$name] = true;
                    }
                }

                foreach ($kelurahan as $name) {
                    if (! is_string($name) || ! isset($allowed[$name])) {
                        $validator->errors()->add('kelurahan', 'Kelurahan terdampak tidak valid.');

                        break;
                    }
                }
            }

            $koridor = $request->input('koridor');

            if (! is_array($koridor)) {
                return;
            }

            if (count($koridor) > 30) {
                $validator->errors()->add('koridor', 'Koridor maksimal 30 titik.');

                return;
            }

            foreach ($koridor as $point) {
                if (
                    ! is_array($point)
                    || ! array_key_exists(0, $point)
                    || ! array_key_exists(1, $point)
                    || ! is_numeric($point[0])
                    || ! is_numeric($point[1])
                ) {
                    $validator->errors()->add('koridor', 'Titik koridor harus berupa koordinat [lng, lat] yang valid.');

                    return;
                }

                $lng = (float) $point[0];
                $lat = (float) $point[1];

                [$barat, $timur] = self::BATAS_MAKASSAR['bujur'];
                [$selatan, $utara] = self::BATAS_MAKASSAR['lintang'];

                if ($lng < $barat || $lng > $timur || $lat < $selatan || $lat > $utara) {
                    $validator->errors()->add('koridor', 'Titik koridor harus berada di wilayah Makassar.');

                    return;
                }
            }
        });

        $data = $validator->validate();

        $data['kelurahan'] = array_values(array_unique(array_map('strval', $data['kelurahan'])));
        $data['caraKerja'] = CaraKerja::rapikan($instansi, $data['caraKerja']);
        $data['dokumen'] = array_values(array_unique($data['dokumen'] ?? []));
        $data['dampakKeterangan'] = isset($data['dampakKeterangan']) && trim((string) $data['dampakKeterangan']) !== ''
            ? trim((string) $data['dampakKeterangan'])
            : null;
        $data['koridor'] = array_map(
            fn (array $point): array => [round((float) $point[0], 6), round((float) $point[1], 6)],
            array_values($data['koridor']),
        );

        return $data;
    }

    /**
     * @param  list<array<string, mixed>>  $projectConflicts
     */
    private function isOpposingParty(array $projectConflicts, string $instansi): bool
    {
        foreach ($projectConflicts as $conflict) {
            if ($conflict['instansiA'] === $instansi || $conflict['instansiB'] === $instansi) {
                return true;
            }
        }

        return false;
    }

    private function makeQrDataUri(string $content): ?string
    {
        try {
            $renderer = new ImageRenderer(
                new RendererStyle(260, 2),
                new SvgImageBackEnd,
            );
            $svg = (new Writer($renderer))->writeString($content);

            return 'data:image/svg+xml;base64,'.base64_encode($svg);
        } catch (Throwable) {
            return null;
        }
    }
}
