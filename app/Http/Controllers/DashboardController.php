<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Services\ProjectRegistry;
use App\Support\FieldInsights;
use App\Support\Instansi;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    private const URUTAN_TINGKAT = ['TINGGI', 'UNGU', 'SEDANG'];

    public function __construct(private readonly ProjectRegistry $registry) {}

    /**
     * Render the role-tailored operational dashboard with strict server-side RBAC.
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
        $conflicts = $this->registry->conflicts();

        $scopedProjects = $isAdmin
            ? $projects
            : array_values(array_filter($projects, fn (array $p): bool => $p['instansi'] === $instansi));

        $scopedConflicts = $isAdmin
            ? $conflicts
            : array_values(array_filter($conflicts, fn (array $c): bool => $c['instansiA'] === $instansi || $c['instansiB'] === $instansi));

        $activeConflicts = $this->urutkanMendesak(
            array_values(array_filter($scopedConflicts, $this->isActiveConflict(...))),
            $projects,
        );

        $conflictProjectIds = [];
        foreach ($activeConflicts as $conflict) {
            if ($isAdmin) {
                $conflictProjectIds[$conflict['projectAId']] = true;
                $conflictProjectIds[$conflict['projectBId']] = true;
            } else {
                foreach ($scopedProjects as $project) {
                    if ($project['id'] === $conflict['projectAId'] || $project['id'] === $conflict['projectBId']) {
                        $conflictProjectIds[$project['id']] = true;
                    }
                }
            }
        }

        // Strict RBAC projection: non-admin only sees OccupiedZone metadata for other agencies (no name, PIC, progress, or permit status)
        $visibleProjects = array_map(function (array $project) use ($isAdmin, $instansi): array {
            if ($isAdmin || $project['instansi'] === $instansi) {
                return [...$project, 'isZoneOnly' => false];
            }

            return [
                'id' => $project['id'],
                'nama' => 'Zona terpakai '.Instansi::label($project['instansi']),
                'instansi' => $project['instansi'],
                'jenisPekerjaan' => $project['jenisPekerjaan'],
                'jenisLabel' => $project['jenisLabel'],
                'ruasJalan' => $project['ruasJalan'],
                'kelurahan' => $project['kelurahan'],
                'tanggalMulai' => $project['tanggalMulai'],
                'tanggalSelesai' => $project['tanggalSelesai'],
                'statusIzin' => null,
                'statusPelaksanaan' => $project['statusPelaksanaan'],
                'progres' => null,
                'dampakAkses' => null,
                'dampakLabel' => null,
                'koridor' => $project['koridor'],
                'conflictIds' => [],
                'izinBlockedReason' => null,
                'isZoneOnly' => true,
            ];
        }, $projects);

        $pendingVerification = $isAdmin
            ? array_values(array_filter($projects, fn (array $p): bool => $p['statusIzin'] === 'DALAM_PENGAJUAN'))
            : [];

        $insights = new FieldInsights($projects, $conflicts, $today);
        $nearbyZones = in_array($roleEnum, [UserRole::PDAM, UserRole::PLN], true)
            ? array_merge(...array_map($insights->zonaSekitar(...), $scopedProjects))
            : [];
        $pavingWindows = $roleEnum === UserRole::DINAS_PU
            ? array_values(array_filter(
                array_map($insights->jendelaPengaspalan(...), $scopedProjects),
                fn (?array $window): bool => $window !== null && $window['protectionEndsAt'] >= $today->format('Y-m-d'),
            ))
            : [];
        $digOnceOpportunities = $roleEnum === UserRole::ISP
            ? array_merge(...array_map($insights->peluangGaliBersama(...), $scopedProjects))
            : [];

        $runningProjectIds = array_column(array_filter(
            $scopedProjects,
            fn (array $p): bool => $p['statusPelaksanaan'] === 'SEDANG_BERJALAN',
        ), 'id');

        $roleKpis = match ($roleEnum) {
            UserRole::ADMIN_PEMKOT => [
                'totalProyek' => count($scopedProjects),
                'sedangBerjalan' => count(array_filter($scopedProjects, fn (array $p): bool => $p['statusPelaksanaan'] === 'SEDANG_BERJALAN')),
                'potensiKonflik' => count($activeConflicts),
                'perluKoordinasi' => count($conflictProjectIds),
                'perluVerifikasi' => count($pendingVerification),
            ],
            UserRole::DINAS_PU => [
                'totalProyek' => count($scopedProjects),
                'sedangBerjalan' => count(array_filter($scopedProjects, fn (array $p): bool => $p['statusPelaksanaan'] === 'SEDANG_BERJALAN')),
                'potensiKonflik' => count($activeConflicts),
                'galiTutupGali' => count(array_filter($activeConflicts, fn (array $c): bool => $c['tipe'] === 'GALI_TUTUP_GALI')),
                'menungguTinjauan' => count(array_filter($activeConflicts, $this->awaitsTechnicalReview(...))),
                'perluKoordinasi' => count($conflictProjectIds),
            ],
            UserRole::PDAM => [
                'totalProyek' => count($scopedProjects),
                'sedangBerjalan' => count(array_filter($scopedProjects, fn (array $p): bool => $p['statusPelaksanaan'] === 'SEDANG_BERJALAN')),
                'potensiKonflik' => count($activeConflicts),
                'menungguIzin' => count(array_filter($scopedProjects, fn (array $p): bool => $p['statusIzin'] === 'DALAM_PENGAJUAN')),
                'perluKoordinasi' => count($conflictProjectIds),
            ],
            UserRole::PLN => [
                'totalProyek' => count($scopedProjects),
                'sedangBerjalan' => count(array_filter($scopedProjects, fn (array $p): bool => $p['statusPelaksanaan'] === 'SEDANG_BERJALAN')),
                'potensiKonflik' => count($activeConflicts),
                'galianBerdekatan' => count(array_filter(
                    $activeConflicts,
                    fn (array $c): bool => array_intersect([$c['projectAId'], $c['projectBId']], $runningProjectIds) !== [],
                )),
                'perluKoordinasi' => count($conflictProjectIds),
            ],
            UserRole::ISP => [
                'totalProyek' => count($scopedProjects),
                'sedangBerjalan' => count(array_filter($scopedProjects, fn (array $p): bool => $p['statusPelaksanaan'] === 'SEDANG_BERJALAN')),
                'potensiKonflik' => count($activeConflicts),
                'peluangGaliBersama' => count($digOnceOpportunities),
                'galiTutupGali' => count(array_filter($activeConflicts, fn (array $c): bool => $c['tipe'] === 'GALI_TUTUP_GALI')),
                'perluKoordinasi' => count($conflictProjectIds),
            ],
            default => [
                'totalProyek' => 0,
                'sedangBerjalan' => 0,
                'potensiKonflik' => 0,
                'perluKoordinasi' => 0,
            ],
        };

        return Inertia::render('dashboard', [
            'today' => $today->format('Y-m-d'),
            'role' => $role,
            'roleLabel' => $roleEnum->shortLabel(),
            'instansi' => $instansi,
            'isAdmin' => $isAdmin,
            'metrics' => $roleKpis,
            'projects' => $visibleProjects,
            'conflicts' => $activeConflicts,
            'roleInsights' => [
                'nearbyZones' => $nearbyZones,
                'pavingWindows' => $pavingWindows,
                'digOnceOpportunities' => $digOnceOpportunities,
            ],
        ]);
    }

    /**
     * Yang belum disepakati lebih dulu, lalu tingkatnya, lalu yang paling dekat waktunya.
     *
     * @param  list<array<string, mixed>>  $conflicts
     * @param  list<array<string, mixed>>  $projects
     * @return list<array<string, mixed>>
     */
    private function urutkanMendesak(array $conflicts, array $projects): array
    {
        $mulai = array_column($projects, 'tanggalMulai', 'id');
        $kunci = fn (array $c): array => [
            $c['status'] === 'DISEPAKATI' ? 1 : 0,
            array_search($c['tingkat'], self::URUTAN_TINGKAT, true),
            max($mulai[$c['projectAId']] ?? '', $mulai[$c['projectBId']] ?? ''),
        ];

        usort($conflicts, fn (array $a, array $b): int => $kunci($a) <=> $kunci($b));

        return $conflicts;
    }

    /**
     * @param  array<string, mixed>  $conflict
     */
    private function isActiveConflict(array $conflict): bool
    {
        return $conflict['status'] !== 'TERSELESAIKAN';
    }

    /**
     * @param  array<string, mixed>  $conflict
     */
    private function awaitsTechnicalReview(array $conflict): bool
    {
        return $conflict['tinjauanTeknis'] === null;
    }
}
