<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Support\ConflictDetector;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ProjectController extends Controller
{
    public const SESSION_OVERRIDES = 'sipakainge.projects.overrides';

    public const SESSION_CREATED = 'sipakainge.projects.created';

    private const SESSION_NEXT_ID = 'sipakainge.projects.next_id';

    public const SESSION_CONFLICTS = 'sipakainge.projects.conflicts';

    private const INSTANSI = [
        'PEMKOT' => 'Pemkot / Kominfo',
        'DINAS_PU' => 'Dinas PU',
        'PDAM' => 'PDAM',
        'PLN' => 'PLN',
        'ISP' => 'ISP',
    ];

    private const JENIS = [
        'PIPA_AIR' => 'Pemasangan pipa air',
        'KABEL_LISTRIK' => 'Kabel listrik',
        'FIBER_OPTIK' => 'Fiber optik',
        'DRAINASE' => 'Drainase',
        'PENGASPALAN' => 'Pengaspalan/perbaikan jalan',
        'PAVING_TROTOAR' => 'Paving/trotoar',
        'LAINNYA' => 'Lainnya',
    ];

    private const DEFAULT_JENIS = [
        'PEMKOT' => 'LAINNYA',
        'DINAS_PU' => 'DRAINASE',
        'PDAM' => 'PIPA_AIR',
        'PLN' => 'KABEL_LISTRIK',
        'ISP' => 'FIBER_OPTIK',
    ];

    private const DAMPAK = [
        'TIDAK_ADA' => 'Tidak ada gangguan',
        'PENYEMPITAN_LAJUR' => 'Penyempitan lajur',
        'PENUTUPAN_SEBAGIAN' => 'Penutupan sebagian',
        'PENUTUPAN_TOTAL' => 'Penutupan total',
    ];

    /**
     * @var list<array{kecamatan: string, kelurahan: list<string>}>
     */
    public const KELURAHAN_GROUPS = [
        ['kecamatan' => 'Biringkanaya', 'kelurahan' => ['Bulurokeng', 'Sudiang', 'Untia', 'Pai', 'Daya', 'Paccerakkang', 'Berua', 'Katimbang', 'Bakung', 'Sudiang Raya', 'Laikang']],
        ['kecamatan' => 'Tamalanrea', 'kelurahan' => ['Bira', 'Parang Loe', 'Kapasa', 'Kapasa Raya', 'Tamalanrea', 'Buntusu', 'Tamalanrea Jaya', 'Tamalanrea Indah']],
        ['kecamatan' => 'Bontoala', 'kelurahan' => ['Bontoala', 'Bontoala Tua', 'Bontoala Parang', 'Baraya', 'Bunga Ejaya', 'Gaddong', 'Layang', 'Malimongan Baru', 'Parang Layang', 'Timongan Lompoa', 'Tompo Balang', 'Wajo Baru']],
        ['kecamatan' => 'Mariso', 'kelurahan' => ['Bontorannu', 'Kunjung Mae', 'Kampung Buyang', 'Lette', 'Mariso', 'Mario', 'Mattoanging', 'Panambungan', 'Tamarunang']],
        ['kecamatan' => 'Mamajang', 'kelurahan' => ['Bonto Biraeng', 'Baji Mappakasunggu', 'Labuang Baji', 'Bonto Lebang', 'Karang Anyer', 'Mamajang Dalam', 'Mamajang Luar', 'Maricaya Selatan', 'Mandala', 'Parang', "Pa'Batang", 'Sambung Jawa', 'Tamparang Keke']],
        ['kecamatan' => 'Makassar', 'kelurahan' => ['Bara-Baraya', 'Barana', 'Bara-Baraya Utara', 'Bara-Baraya Selatan', 'Bara-Baraya Timur', 'Lariang Bangi', 'Maccini', 'Maccini Gusung', 'Maccini Parang', 'Maricaya', 'Maricaya Baru', 'Maradekaya', 'Maradekaya Utara', 'Maradekaya Selatan']],
        ['kecamatan' => 'Manggala', 'kelurahan' => ['Antang', 'Batua', 'Borong', 'Bangkala', 'Manggala', 'Tamangapa', 'Biring Romang', 'Bitowa']],
        ['kecamatan' => 'Rappocini', 'kelurahan' => ['Buakana', 'Banta-Bantaeng', 'Balla Parang', 'Bonto Makkio', 'Gunung Sari', 'Minasa Upa', 'Karunrung', 'Kassi-Kassi', 'Mappala', 'Rappocini', 'Tidung']],
        ['kecamatan' => 'Tamalate', 'kelurahan' => ['Bongaya', 'Balang Baru', 'Barombong', 'Jongaya', 'Mangasa', 'Manuruki', 'Maccini Sombala', 'Parang Tambung', 'Bonto Duri', "Pa'baeng-Baeng", 'Tanjung Mardeka']],
        ['kecamatan' => 'Tallo', 'kelurahan' => ['Buloa', 'Bunga Ejaya Beru', 'Kaluku Bodoa', 'Kalukuang', 'Lembo', 'Lakkang', "La'latang", 'Pannampu', 'Rappojawa', 'Rappokalling', 'Suangga', 'Tallo', 'Tammua', 'Ujung Pandang Baru', 'Wala-walaya']],
        ['kecamatan' => 'Ujung Pandang', 'kelurahan' => ['Bulo Gading', 'Baru', 'Lajangiru', 'Lae-Lae', 'Maloku', 'Losari', 'Mangkura', 'Sawerigading', 'Pisang Utara', 'Pisang Selatan']],
        ['kecamatan' => 'Panakkukang', 'kelurahan' => ['Karampuang', 'Karuwisi', 'Karuwisi Utara', 'Masale', 'Pampang', 'Panaikang', 'Pandang', 'Paropo', 'Sinrijala', 'Tamamaung', 'Tello Baru']],
        ['kecamatan' => 'Wajo', 'kelurahan' => ['Butung', 'Ende', 'Malimongan', 'Malimongan Tua', 'Mampu', 'Melayu', 'Melayu Baru', 'Pattunuang']],
        ['kecamatan' => 'Ujung Tanah', 'kelurahan' => ['Cambaya', 'Camba Berua', 'Gusung', 'Tabaringan', 'Totaka', 'Tamalabba', 'Ujung Tanah', 'Patingalloang', 'Patingalloang Baru']],
        ['kecamatan' => 'Kepulauan Sangkarrang', 'kelurahan' => ['Barrang Caddi', 'Barrang Lompo', 'Kodingareng']],
    ];

    /**
     * @var list<string>
     */
    private const ROAD_SUGGESTIONS = [
        'Jl. Aroepala',
        'Jl. Pengayoman',
        'Jl. Penghibur',
        'Jl. Perintis Kemerdekaan',
        'Jl. Andi Pangerang Pettarani',
        'Jl. Letjen Hertasning',
        'Jl. Sultan Alauddin',
        'Jl. Urip Sumoharjo',
        'Jl. Dr. Ratulangi',
        'Jl. Cendrawasih',
        'Jl. Ahmad Yani',
        'Jl. Veteran Selatan',
        'Jl. Boulevard',
        'Jl. Metro Tanjung Bunga',
    ];

    /**
     * @var array<string, list<string>>
     */
    private const ROAD_KELURAHAN_SUGGESTIONS = [
        'Jl. Aroepala' => ['Gunung Sari', 'Karunrung'],
        'Jl. Pengayoman' => ['Masale'],
        'Jl. Penghibur' => ['Losari'],
        'Jl. Perintis Kemerdekaan' => ['Tamalanrea', 'Daya'],
        'Jl. Andi Pangerang Pettarani' => ['Gunung Sari', 'Tamamaung'],
        'Jl. Letjen Hertasning' => ['Gunung Sari', 'Minasa Upa'],
        'Jl. Sultan Alauddin' => ['Karunrung', 'Kassi-Kassi'],
        'Jl. Urip Sumoharjo' => ['Panaikang', 'Sinrijala'],
        'Jl. Dr. Ratulangi' => ['Mangkura', 'Sawerigading'],
        'Jl. Cendrawasih' => ['Mangkura', 'Maloku'],
        'Jl. Ahmad Yani' => ['Baraya', 'Bontoala'],
        'Jl. Veteran Selatan' => ['Maradekaya', 'Mangkura'],
        'Jl. Boulevard' => ['Masale', 'Tamamaung'],
        'Jl. Metro Tanjung Bunga' => ['Tanjung Mardeka'],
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

        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();

        $projects = $this->allProjects($request, $today);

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
                'nama' => 'Zona terpakai '.$project['instansi'],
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

        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();

        $projects = $this->allProjects($request, $today);
        $project = collect($projects)->firstWhere('id', $id);

        abort_if($project === null, 404);

        $conflicts = $this->allConflicts($request, $today);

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
            'isZoneOnly' => false,
        ];

        $fieldPanel = $fullAccess && ! $isAdmin
            ? $this->buildFieldPanel($roleEnum, $project, $projects, $projectConflicts, $today)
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
            'fieldPanel' => $fieldPanel,
            'qrDataUri' => $qrDataUri,
            'publicDetailAvailable' => in_array($project['id'], ['S1', 'S3', 'S5', 'S7', 'S8'], true),
            'publicUrl' => $publicUrl,
        ]);
    }

    /**
     * Render the shared create-project form.
     */
    public function create(Request $request): Response
    {
        [$roleEnum, $instansi, $isAdmin] = $this->roleContext($request);
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $defaultInstansi = $isAdmin ? 'DINAS_PU' : $instansi;
        $defaultPic = self::PIC[$defaultInstansi] ?? self::PIC['PEMKOT'];

        $initial = [
            'id' => null,
            'nama' => '',
            'instansi' => $defaultInstansi,
            'jenisPekerjaan' => self::DEFAULT_JENIS[$defaultInstansi] ?? 'LAINNYA',
            'jenisLabel' => $this->jenisLabel(self::DEFAULT_JENIS[$defaultInstansi] ?? 'LAINNYA'),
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
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $projects = $this->allProjects($request, $today);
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
     * Persist a newly created demo project in session and redirect to its edit report.
     */
    public function store(Request $request): RedirectResponse
    {
        [, $instansi, $isAdmin] = $this->roleContext($request);
        $data = $this->validateProject($request);

        if (! $isAdmin) {
            $data['instansi'] = $instansi;
        }

        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $projects = $this->allProjects($request, $today);

        $nextId = max(8, (int) $request->session()->get(self::SESSION_NEXT_ID, 8));

        do {
            $nextId++;
            $id = 'S'.$nextId;
        } while (collect($projects)->contains(fn (array $project): bool => $project['id'] === $id));

        $pic = self::PIC[$data['instansi']] ?? self::PIC['PEMKOT'];

        $project = [
            'id' => $id,
            'nama' => $data['nama'],
            'instansi' => $data['instansi'],
            'jenisPekerjaan' => $data['jenisPekerjaan'],
            'jenisLabel' => $this->jenisLabel($data['jenisPekerjaan']),
            'ruasJalan' => $data['ruasJalan'],
            'kelurahan' => $data['kelurahan'],
            'picNama' => $pic['nama'],
            'picKontak' => $pic['kontak'],
            'tanggalMulai' => $data['tanggalMulai'],
            'tanggalSelesai' => $data['tanggalSelesai'],
            'statusIzin' => 'DALAM_PENGAJUAN',
            'statusPelaksanaan' => 'DIRENCANAKAN',
            'progres' => 0,
            'dampakAkses' => $data['dampakAkses'],
            'dampakLabel' => self::DAMPAK[$data['dampakAkses']] ?? 'Tidak ada gangguan',
            'dampakKeterangan' => $data['dampakKeterangan'],
            'koridor' => $data['koridor'],
            'conflictIds' => [],
            'izinBlockedReason' => null,
            'catatanAdmin' => null,
        ];

        $request->session()->put(self::SESSION_NEXT_ID, $nextId);

        return $this->persistProjectAndReport(
            $request,
            $project,
            $projects,
            'create',
            [],
            $this->allConflicts($request, $today),
            $today,
        );
    }

    /**
     * Update a demo project in session and redirect to its edit report.
     */
    public function update(Request $request, string $id): RedirectResponse
    {
        [, $instansi, $isAdmin] = $this->roleContext($request);
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $projects = $this->allProjects($request, $today);
        $project = collect($projects)->firstWhere('id', $id);

        abort_if($project === null, 404);
        abort_unless($isAdmin || $project['instansi'] === $instansi, 403);

        $data = $this->validateProject($request);

        if (! $isAdmin) {
            $data['instansi'] = $instansi;
        }

        $updated = array_replace($project, [
            'nama' => $data['nama'],
            'instansi' => $data['instansi'],
            'jenisPekerjaan' => $data['jenisPekerjaan'],
            'jenisLabel' => $this->jenisLabel($data['jenisPekerjaan']),
            'ruasJalan' => $data['ruasJalan'],
            'kelurahan' => $data['kelurahan'],
            'tanggalMulai' => $data['tanggalMulai'],
            'tanggalSelesai' => $data['tanggalSelesai'],
            'dampakAkses' => $data['dampakAkses'],
            'dampakLabel' => self::DAMPAK[$data['dampakAkses']] ?? 'Tidak ada gangguan',
            'dampakKeterangan' => $data['dampakKeterangan'],
            'koridor' => $data['koridor'],
        ]);

        return $this->persistProjectAndReport(
            $request,
            $updated,
            $projects,
            'edit',
            $project['conflictIds'],
            $this->allConflicts($request, $today),
            $today,
        );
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
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();

        return [
            'mode' => $mode,
            'role' => $roleEnum->value,
            'roleLabel' => $roleEnum->shortLabel(),
            'instansi' => $instansi,
            'isAdmin' => $isAdmin,
            'instansiLocked' => ! $isAdmin,
            'initial' => $initial,
            'instansiOptions' => self::INSTANSI,
            'jenisOptions' => self::JENIS,
            'dampakOptions' => self::DAMPAK,
            'kelurahanGroups' => self::KELURAHAN_GROUPS,
            'roadSuggestions' => self::ROAD_SUGGESTIONS,
            'roadKelurahanSuggestions' => self::ROAD_KELURAHAN_SUGGESTIONS,
            'today' => $today->format('Y-m-d'),
            'conflictReport' => $request->session()->get('projectConflictReport'),
        ];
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
            'jenisLabel' => $project['jenisLabel'] ?? $this->jenisLabel($project['jenisPekerjaan']),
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
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function validateProject(Request $request): array
    {
        $validator = Validator::make($request->all(), [
            'nama' => ['required', 'string', 'max:120'],
            'instansi' => ['required', 'string', 'in:'.implode(',', array_keys(self::INSTANSI))],
            'jenisPekerjaan' => ['required', 'string', 'in:'.implode(',', array_keys(self::JENIS))],
            'ruasJalan' => ['required', 'string', 'max:160'],
            'kelurahan' => ['required', 'array', 'min:1', 'max:30'],
            'kelurahan.*' => ['string', 'max:80'],
            'picNama' => ['required', 'string', 'max:100'],
            'picKontak' => ['required', 'string', 'max:30'],
            'tanggalMulai' => ['required', 'date_format:Y-m-d'],
            'tanggalSelesai' => ['required', 'date_format:Y-m-d', 'after_or_equal:tanggalMulai'],
            'dampakAkses' => ['required', 'string', 'in:'.implode(',', array_keys(self::DAMPAK))],
            'dampakKeterangan' => ['nullable', 'string', 'max:140'],
            'koridor' => ['required', 'array', 'min:1', 'max:30'],
            'koridor.*' => ['array', 'size:2'],
        ], [
            'nama.required' => 'Nama proyek wajib diisi.',
            'nama.max' => 'Nama proyek maksimal 120 karakter.',
            'instansi.required' => 'Instansi wajib dipilih.',
            'instansi.in' => 'Instansi tidak valid.',
            'jenisPekerjaan.required' => 'Jenis pekerjaan wajib dipilih.',
            'jenisPekerjaan.in' => 'Jenis pekerjaan tidak valid.',
            'ruasJalan.required' => 'Ruas jalan wajib diisi.',
            'ruasJalan.max' => 'Ruas jalan maksimal 160 karakter.',
            'kelurahan.required' => 'Pilih minimal satu kelurahan terdampak.',
            'kelurahan.min' => 'Pilih minimal satu kelurahan terdampak.',
            'kelurahan.max' => 'Kelurahan terdampak maksimal 30.',
            'picNama.required' => 'Nama PIC wajib diisi.',
            'picKontak.required' => 'Kontak PIC wajib diisi.',
            'tanggalMulai.required' => 'Tanggal mulai wajib diisi.',
            'tanggalMulai.date_format' => 'Format tanggal mulai tidak valid.',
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

                foreach (self::KELURAHAN_GROUPS as $group) {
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

                if ($lng < -180 || $lng > 180 || $lat < -90 || $lat > 90) {
                    $validator->errors()->add('koridor', 'Koordinat koridor di luar rentang yang valid.');

                    return;
                }
            }
        });

        $data = $validator->validate();

        $data['kelurahan'] = array_values(array_unique(array_map('strval', $data['kelurahan'])));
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
     * @param  array<string, mixed>  $project
     * @param  list<array<string, mixed>>  $projects
     * @param  list<string>  $previousConflictIds
     * @param  list<array<string, mixed>>  $allConflicts
     */
    private function persistProjectAndReport(
        Request $request,
        array $project,
        array $projects,
        string $mode,
        array $previousConflictIds,
        array $allConflicts,
        CarbonImmutable $today,
    ): RedirectResponse {
        $detector = new ConflictDetector;
        $others = array_values(array_filter(
            $projects,
            fn (array $candidate): bool => $candidate['id'] !== $project['id'],
        ));
        $detected = $detector->detect($project, $others);
        $existingMap = collect($allConflicts)->keyBy('id')->all();

        $enriched = array_map(function (array $conflict) use ($existingMap): array {
            if (! isset($existingMap[$conflict['id']])) {
                return $conflict;
            }

            $existing = $existingMap[$conflict['id']];
            $wasResolved = ($existing['status'] ?? null) === 'TERSELESAIKAN';

            return array_replace($existing, $conflict, [
                'status' => $wasResolved
                    ? 'BARU'
                    : ($existing['status'] ?? 'BARU'),
                'tinjauanTeknis' => $wasResolved
                    ? null
                    : ($existing['tinjauanTeknis'] ?? null),
            ]);
        }, $detected);

        $enrichedMap = collect($enriched)->keyBy('id')->all();
        $newIds = array_column($enriched, 'id');
        $project['conflictIds'] = $newIds;
        $project['izinBlockedReason'] = $this->blockedReasonFor($project, array_values($enrichedMap));

        $overrides = $request->session()->get(self::SESSION_OVERRIDES, []);

        if ($mode === 'create') {
            $created = $request->session()->get(self::SESSION_CREATED, []);
            $created[$project['id']] = $project;
            $request->session()->put(self::SESSION_CREATED, $created);
        } else {
            $overrides[$project['id']] = $project;
        }

        $resolvedIds = array_values(array_diff($previousConflictIds, $newIds));

        foreach ($projects as $other) {
            if ($other['id'] === $project['id']) {
                continue;
            }

            $currentIds = $other['conflictIds'] ?? [];
            $nextIds = array_values(array_diff($currentIds, $resolvedIds));

            foreach ($enriched as $conflict) {
                $involved = $conflict['projectAId'] === $other['id']
                    || $conflict['projectBId'] === $other['id'];

                if ($involved && ! in_array($conflict['id'], $nextIds, true)) {
                    $nextIds[] = $conflict['id'];
                }
            }

            $nextIds = array_values(array_unique($nextIds));
            sort($nextIds);

            if ($nextIds === $currentIds) {
                continue;
            }

            $other['conflictIds'] = $nextIds;
            $knownMap = array_replace($existingMap, $enrichedMap);
            $otherActive = array_values(array_filter(
                $knownMap,
                fn (array $conflict): bool => in_array($conflict['id'], $nextIds, true)
                    && ($conflict['status'] ?? 'BARU') !== 'TERSELESAIKAN'
                    && in_array($other['instansi'], [$conflict['instansiA'] ?? null, $conflict['instansiB'] ?? null], true),
            ));
            $other['izinBlockedReason'] = $this->blockedReasonFor($other, $otherActive);
            $overrides[$other['id']] = $other;
        }

        if ($overrides !== []) {
            $request->session()->put(self::SESSION_OVERRIDES, $overrides);
        }

        $conflictOverrides = $request->session()->get(self::SESSION_CONFLICTS, []);

        foreach ($enriched as $conflict) {
            $conflictOverrides[$conflict['id']] = $conflict;
        }

        foreach ($resolvedIds as $resolvedId) {
            $base = $conflictOverrides[$resolvedId] ?? $existingMap[$resolvedId] ?? null;
            $conflictOverrides[$resolvedId] = $base !== null
                ? array_replace($base, ['status' => 'TERSELESAIKAN'])
                : ['id' => $resolvedId, 'status' => 'TERSELESAIKAN'];
        }

        $request->session()->put(self::SESSION_CONFLICTS, $conflictOverrides);

        $report = [
            'savedProjectId' => $project['id'],
            'mode' => $mode,
            'conflicts' => $enriched,
            'resolvedConflictIds' => $resolvedIds,
            'suggestions' => $detector->safeDateSuggestions($project, $others, $today->format('Y-m-d')),
            'statusPelaksanaan' => $project['statusPelaksanaan'],
        ];

        return redirect()
            ->route('proyek.edit', ['id' => $project['id']])
            ->with('projectConflictReport', $report);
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

        $rank = [
            'LOKASI_JADWAL' => 3,
            'GALI_TUTUP_GALI' => 2,
            'JADWAL_BERDEKATAN' => 1,
        ];
        $best = null;
        $bestRank = 0;

        foreach ($activeConflicts as $conflict) {
            if (($conflict['status'] ?? 'BARU') === 'TERSELESAIKAN') {
                continue;
            }

            if (($conflict['tingkat'] ?? null) === 'SEDANG') {
                continue;
            }

            if (! in_array($project['instansi'], [$conflict['instansiA'] ?? null, $conflict['instansiB'] ?? null], true)) {
                continue;
            }

            $conflictRank = $rank[$conflict['tipe'] ?? ''] ?? 0;

            if ($conflictRank <= $bestRank) {
                continue;
            }

            $otherInstansi = ($conflict['instansiA'] ?? null) === $project['instansi']
                ? ($conflict['instansiB'] ?? '')
                : ($conflict['instansiA'] ?? '');
            $label = ($conflict['tipe'] ?? '') === 'GALI_TUTUP_GALI'
                ? 'Konflik gali-tutup-gali (ungu)'
                : 'Konflik lokasi & jadwal (merah)';
            $otherLabel = self::INSTANSI[$otherInstansi] ?? $otherInstansi;

            $best = $label.' dengan '.$otherLabel.' belum disepakati.';
            $bestRank = $conflictRank;
        }

        return $best;
    }

    private function jenisLabel(string $jenis): string
    {
        return match ($jenis) {
            'PIPA_AIR' => 'Pipa air',
            'KABEL_LISTRIK' => 'Kabel listrik',
            'FIBER_OPTIK' => 'Fiber optik',
            'DRAINASE' => 'Drainase',
            'PENGASPALAN' => 'Pengaspalan',
            'PAVING_TROTOAR' => 'Paving/trotoar',
            default => 'Lainnya',
        };
    }

    /**
     * Combine seeded projects with session-created and edited demo projects.
     *
     * @return list<array<string, mixed>>
     */
    public function allProjects(Request $request, CarbonImmutable $today): array
    {
        $date = fn (int $offset): string => $today->addDays($offset)->format('Y-m-d');
        $projects = $this->seedProjects($date);
        $overrides = $request->session()->get(self::SESSION_OVERRIDES, []);
        $created = $request->session()->get(self::SESSION_CREATED, []);

        foreach ($projects as &$project) {
            if (isset($overrides[$project['id']])) {
                $project = array_replace($project, $overrides[$project['id']]);
            }

            $project['dampakKeterangan'] ??= null;
        }
        unset($project);

        foreach ($created as $id => $project) {
            if (isset($overrides[$id])) {
                $project = array_replace($project, $overrides[$id]);
            }

            $project['dampakKeterangan'] ??= null;
            $projects[] = $project;
        }

        return $projects;
    }

    /**
     * Combine seeded conflicts with session overrides and generated conflicts.
     *
     * @return list<array<string, mixed>>
     */
    public function allConflicts(Request $request, CarbonImmutable $today): array
    {
        $date = fn (int $offset): string => $today->addDays($offset)->format('Y-m-d');
        $conflicts = $this->seedConflicts($today, $date);
        $overrides = $request->session()->get(self::SESSION_CONFLICTS, []);
        $byId = [];

        foreach ($conflicts as $conflict) {
            $byId[$conflict['id']] = isset($overrides[$conflict['id']])
                ? array_replace($conflict, $overrides[$conflict['id']])
                : $conflict;
        }

        foreach ($overrides as $id => $override) {
            if (! isset($byId[$id])) {
                $byId[$id] = array_replace([
                    'id' => $id,
                    'projectAId' => '',
                    'projectBId' => '',
                    'tipe' => '',
                    'tipeLabel' => '',
                    'tingkat' => '',
                    'status' => 'BARU',
                    'instansiA' => '',
                    'instansiB' => '',
                    'ruasJalan' => '',
                    'jarakM' => 0,
                    'ringkasanWaktu' => '',
                    'center' => [119.45, -5.16],
                    'tinjauanTeknis' => null,
                ], $override);
            }
        }

        return array_values($byId);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function seedProjects(callable $date): array
    {
        $projects = [
            [
                'id' => 'S1',
                'nama' => 'Peremajaan pipa air',
                'instansi' => 'PDAM',
                'jenisPekerjaan' => 'PIPA_AIR',
                'jenisLabel' => 'Pipa air',
                'ruasJalan' => 'Jl. Aroepala',
                'kelurahan' => ['Gunung Sari', 'Karunrung'],
                'tanggalMulai' => $date(-3),
                'tanggalSelesai' => $date(11),
                'statusIzin' => 'BERIZIN',
                'statusPelaksanaan' => 'SEDANG_BERJALAN',
                'progres' => 35,
                'dampakAkses' => 'PENYEMPITAN_LAJUR',
                'dampakLabel' => 'Penyempitan lajur',
                'koridor' => [[119.4464, -5.1855], [119.4481, -5.1858], [119.4497, -5.1860]],
                'conflictIds' => ['S1__S2'],
                'izinBlockedReason' => null,
            ],
            [
                'id' => 'S2',
                'nama' => 'Rehabilitasi saluran drainase',
                'instansi' => 'DINAS_PU',
                'jenisPekerjaan' => 'DRAINASE',
                'jenisLabel' => 'Drainase',
                'ruasJalan' => 'Jl. Aroepala',
                'kelurahan' => ['Gunung Sari', 'Karunrung'],
                'tanggalMulai' => $date(5),
                'tanggalSelesai' => $date(20),
                'statusIzin' => 'DALAM_PENGAJUAN',
                'statusPelaksanaan' => 'DIRENCANAKAN',
                'progres' => 0,
                'dampakAkses' => 'PENYEMPITAN_LAJUR',
                'dampakLabel' => 'Penyempitan lajur',
                'koridor' => [[119.4465, -5.18565], [119.4482, -5.18595], [119.4498, -5.18615]],
                'conflictIds' => ['S1__S2'],
                'izinBlockedReason' => 'Konflik lokasi & jadwal (merah) dengan PDAM belum disepakati.',
            ],
            [
                'id' => 'S3',
                'nama' => 'Penataan kabel listrik',
                'instansi' => 'PLN',
                'jenisPekerjaan' => 'KABEL_LISTRIK',
                'jenisLabel' => 'Kabel listrik',
                'ruasJalan' => 'Jl. Pengayoman',
                'kelurahan' => ['Masale'],
                'tanggalMulai' => $date(2),
                'tanggalSelesai' => $date(12),
                'statusIzin' => 'BERIZIN',
                'statusPelaksanaan' => 'DIRENCANAKAN',
                'progres' => 0,
                'dampakAkses' => 'TIDAK_ADA',
                'dampakLabel' => 'Tidak ada gangguan',
                'koridor' => [[119.4442, -5.1542], [119.4462, -5.1545]],
                'conflictIds' => ['S3__S4'],
                'izinBlockedReason' => null,
            ],
            [
                'id' => 'S4',
                'nama' => 'Galian jaringan fiber optik',
                'instansi' => 'ISP',
                'jenisPekerjaan' => 'FIBER_OPTIK',
                'jenisLabel' => 'Fiber optik',
                'ruasJalan' => 'Jl. Pengayoman',
                'kelurahan' => ['Masale'],
                'tanggalMulai' => $date(20),
                'tanggalSelesai' => $date(30),
                'statusIzin' => 'DALAM_PENGAJUAN',
                'statusPelaksanaan' => 'DIRENCANAKAN',
                'progres' => 0,
                'dampakAkses' => 'TIDAK_ADA',
                'dampakLabel' => 'Tidak ada gangguan',
                'koridor' => [[119.4443, -5.1544], [119.4463, -5.1547]],
                'conflictIds' => ['S3__S4'],
                'izinBlockedReason' => null,
            ],
            [
                'id' => 'S5',
                'nama' => 'Pengaspalan jalan',
                'instansi' => 'DINAS_PU',
                'jenisPekerjaan' => 'PENGASPALAN',
                'jenisLabel' => 'Pengaspalan',
                'ruasJalan' => 'Jl. Penghibur',
                'kelurahan' => ['Losari'],
                'tanggalMulai' => $date(-40),
                'tanggalSelesai' => $date(-10),
                'statusIzin' => 'BERIZIN',
                'statusPelaksanaan' => 'SELESAI',
                'progres' => 100,
                'dampakAkses' => 'TIDAK_ADA',
                'dampakLabel' => 'Tidak ada gangguan',
                'koridor' => [[119.4070, -5.1440], [119.4075, -5.1456]],
                'conflictIds' => ['S5__S6'],
                'izinBlockedReason' => null,
            ],
            [
                'id' => 'S6',
                'nama' => 'Penarikan ducting fiber optik',
                'instansi' => 'ISP',
                'jenisPekerjaan' => 'FIBER_OPTIK',
                'jenisLabel' => 'Fiber optik',
                'ruasJalan' => 'Jl. Penghibur',
                'kelurahan' => ['Losari'],
                'tanggalMulai' => $date(30),
                'tanggalSelesai' => $date(40),
                'statusIzin' => 'DALAM_PENGAJUAN',
                'statusPelaksanaan' => 'DIRENCANAKAN',
                'progres' => 0,
                'dampakAkses' => 'TIDAK_ADA',
                'dampakLabel' => 'Tidak ada gangguan',
                'koridor' => [[119.4071, -5.1441], [119.4076, -5.1457]],
                'conflictIds' => ['S5__S6'],
                'izinBlockedReason' => 'Konflik gali-tutup-gali (ungu) dengan Dinas PU belum disepakati.',
            ],
            [
                'id' => 'S7',
                'nama' => 'Pemasangan jaringan air',
                'instansi' => 'PDAM',
                'jenisPekerjaan' => 'PIPA_AIR',
                'jenisLabel' => 'Pipa air',
                'ruasJalan' => 'Jl. Perintis Kemerdekaan',
                'kelurahan' => ['Tamalanrea'],
                'tanggalMulai' => $date(15),
                'tanggalSelesai' => $date(45),
                'statusIzin' => 'BERIZIN',
                'statusPelaksanaan' => 'DIRENCANAKAN',
                'progres' => 0,
                'dampakAkses' => 'TIDAK_ADA',
                'dampakLabel' => 'Tidak ada gangguan',
                'koridor' => [[119.4876, -5.1286], [119.4899, -5.1283]],
                'conflictIds' => [],
                'izinBlockedReason' => null,
            ],
            [
                'id' => 'S8',
                'nama' => 'Perbaikan jaringan listrik',
                'instansi' => 'PLN',
                'jenisPekerjaan' => 'KABEL_LISTRIK',
                'jenisLabel' => 'Kabel listrik',
                'ruasJalan' => 'Jl. Perintis Kemerdekaan',
                'kelurahan' => ['Daya'],
                'tanggalMulai' => $date(-10),
                'tanggalSelesai' => $date(5),
                'statusIzin' => 'BERIZIN',
                'statusPelaksanaan' => 'SEDANG_BERJALAN',
                'progres' => 70,
                'dampakAkses' => 'PENUTUPAN_SEBAGIAN',
                'dampakLabel' => 'Penutupan sebagian',
                'koridor' => [[119.5125, -5.1125], [119.5146, -5.1119]],
                'conflictIds' => [],
                'izinBlockedReason' => null,
            ],
        ];

        foreach ($projects as &$project) {
            $pic = self::PIC[$project['instansi']];
            $project['picNama'] = $pic['nama'];
            $project['picKontak'] = $pic['kontak'];
            $project['catatanAdmin'] = null;
        }
        unset($project);

        return $projects;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function seedConflicts(CarbonImmutable $today, callable $date): array
    {
        return [
            [
                'id' => 'S1__S2',
                'projectAId' => 'S1',
                'projectBId' => 'S2',
                'tipe' => 'LOKASI_JADWAL',
                'tipeLabel' => 'Konflik lokasi & jadwal',
                'tingkat' => 'TINGGI',
                'status' => 'BARU',
                'instansiA' => 'PDAM',
                'instansiB' => 'DINAS_PU',
                'ruasJalan' => 'Jl. Aroepala',
                'jarakM' => 18,
                'ringkasanWaktu' => 'Irisan 7 hari ('.$today->addDays(5)->translatedFormat('d M').' – '.$today->addDays(11)->translatedFormat('d M').')',
                'center' => [119.4481, -5.18585],
                'tinjauanTeknis' => null,
            ],
            [
                'id' => 'S5__S6',
                'projectAId' => 'S5',
                'projectBId' => 'S6',
                'tipe' => 'GALI_TUTUP_GALI',
                'tipeLabel' => 'Potensi gali-tutup-gali',
                'tingkat' => 'UNGU',
                'status' => 'BARU',
                'instansiA' => 'DINAS_PU',
                'instansiB' => 'ISP',
                'ruasJalan' => 'Jl. Penghibur',
                'jarakM' => 12,
                'ringkasanWaktu' => '40 hari pasca-pengaspalan',
                'center' => [119.4073, -5.1449],
                'tinjauanTeknis' => null,
            ],
            [
                'id' => 'S3__S4',
                'projectAId' => 'S3',
                'projectBId' => 'S4',
                'tipe' => 'JADWAL_BERDEKATAN',
                'tipeLabel' => 'Jadwal berdekatan',
                'tingkat' => 'SEDANG',
                'status' => 'BARU',
                'instansiA' => 'PLN',
                'instansiB' => 'ISP',
                'ruasJalan' => 'Jl. Pengayoman',
                'jarakM' => 24,
                'ringkasanWaktu' => 'Jeda 8 hari',
                'center' => [119.4452, -5.1544],
                'tinjauanTeknis' => null,
            ],
        ];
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

    /**
     * @param  array<string, mixed>  $project
     * @param  list<array<string, mixed>>  $projects
     * @param  list<array<string, mixed>>  $conflicts
     * @return array<string, mixed>
     */
    private function buildFieldPanel(UserRole $role, array $project, array $projects, array $conflicts, CarbonImmutable $today): array
    {
        $panel = [
            'role' => $role->value,
            'pavingWindows' => [],
            'technicalReviews' => [],
            'nearbyZones' => [],
            'digOnceOpportunities' => [],
        ];

        if ($role === UserRole::DINAS_PU) {
            $panel['technicalReviews'] = $conflicts;

            if ($project['jenisPekerjaan'] === 'PENGASPALAN') {
                $pavingEnd = CarbonImmutable::parse($project['tanggalSelesai'].' 12:00:00', 'Asia/Makassar');
                $protectionEndsAt = $pavingEnd->addDays(90);
                $daysElapsed = max(0, (int) round(($today->getTimestamp() - $pavingEnd->getTimestamp()) / 86_400));
                $excavations = [];

                foreach ($conflicts as $conflict) {
                    if ($conflict['tipe'] !== 'GALI_TUTUP_GALI') {
                        continue;
                    }

                    $otherId = $conflict['projectAId'] === $project['id']
                        ? $conflict['projectBId']
                        : $conflict['projectAId'];
                    $other = collect($projects)->firstWhere('id', $otherId);

                    if ($other === null) {
                        continue;
                    }

                    $otherStart = CarbonImmutable::parse($other['tanggalMulai'].' 12:00:00', 'Asia/Makassar');

                    $excavations[] = [
                        'id' => $other['id'],
                        'instansi' => $other['instansi'],
                        'jenisLabel' => $other['jenisLabel'],
                        'tanggalMulai' => $other['tanggalMulai'],
                        'tanggalSelesai' => $other['tanggalSelesai'],
                        'daysAfterPaving' => (int) round(($otherStart->getTimestamp() - $pavingEnd->getTimestamp()) / 86_400),
                        'jarakM' => $conflict['jarakM'],
                        'status' => $conflict['tipe'],
                    ];
                }

                $panel['pavingWindows'][] = [
                    'pavingId' => $project['id'],
                    'pavingName' => $project['nama'],
                    'ruasJalan' => $project['ruasJalan'],
                    'pavingEnd' => $project['tanggalSelesai'],
                    'protectionEndsAt' => $protectionEndsAt->format('Y-m-d'),
                    'daysElapsed' => $daysElapsed,
                    'excavations' => $excavations,
                ];
            }

            return $panel;
        }

        if ($role === UserRole::PDAM || $role === UserRole::PLN) {
            $panel['nearbyZones'] = $this->nearbyZonesForProject($project['id'], $projects, $conflicts);

            return $panel;
        }

        if ($role === UserRole::ISP) {
            $panel['digOnceOpportunities'] = $this->digOnceForProject($project, $projects, $conflicts);

            return $panel;
        }

        return $panel;
    }

    /**
     * @param  list<array<string, mixed>>  $projects
     * @param  list<array<string, mixed>>  $conflicts
     * @return list<array<string, mixed>>
     */
    private function nearbyZonesForProject(string $projectId, array $projects, array $conflicts): array
    {
        $zones = [];

        foreach ($conflicts as $conflict) {
            $otherId = $conflict['projectAId'] === $projectId
                ? $conflict['projectBId']
                : $conflict['projectAId'];
            $other = collect($projects)->firstWhere('id', $otherId);

            if ($other === null) {
                continue;
            }

            $zones[] = [
                'id' => $other['id'],
                'instansi' => $other['instansi'],
                'jenisLabel' => $other['jenisLabel'],
                'ruasJalan' => $other['ruasJalan'],
                'tanggalMulai' => $other['tanggalMulai'],
                'tanggalSelesai' => $other['tanggalSelesai'],
                'jarakM' => $conflict['jarakM'],
                'relasi' => $conflict['tipeLabel'].' • '.$conflict['ringkasanWaktu'],
                'severity' => $conflict['tingkat'],
            ];
        }

        return $zones;
    }

    /**
     * @param  array<string, mixed>  $project
     * @param  list<array<string, mixed>>  $projects
     * @param  list<array<string, mixed>>  $conflicts
     * @return list<array<string, mixed>>
     */
    private function digOnceForProject(array $project, array $projects, array $conflicts): array
    {
        $opportunities = [];
        $ownStart = CarbonImmutable::parse($project['tanggalMulai'].' 12:00:00', 'Asia/Makassar');

        foreach ($conflicts as $conflict) {
            $otherId = $conflict['projectAId'] === $project['id']
                ? $conflict['projectBId']
                : $conflict['projectAId'];
            $other = collect($projects)->firstWhere('id', $otherId);

            if ($other === null || $other['instansi'] === 'ISP') {
                continue;
            }

            if (! in_array($other['jenisPekerjaan'], ['PIPA_AIR', 'KABEL_LISTRIK', 'DRAINASE'], true)) {
                continue;
            }

            $targetEnd = CarbonImmutable::parse($other['tanggalSelesai'].' 12:00:00', 'Asia/Makassar');
            $gapHari = (int) round(($ownStart->getTimestamp() - $targetEnd->getTimestamp()) / 86_400);

            if ($gapHari < 0 || $gapHari > 30) {
                continue;
            }

            $opportunities[] = [
                'targetId' => $other['id'],
                'ownProjectId' => $project['id'],
                'instansi' => $other['instansi'],
                'jenisLabel' => $other['jenisLabel'],
                'ruasJalan' => $other['ruasJalan'],
                'targetMulai' => $other['tanggalMulai'],
                'targetSelesai' => $other['tanggalSelesai'],
                'ownMulai' => $project['tanggalMulai'],
                'ownSelesai' => $project['tanggalSelesai'],
                'jarakM' => $conflict['jarakM'],
                'gapHari' => $gapHari,
            ];
        }

        return $opportunities;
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
