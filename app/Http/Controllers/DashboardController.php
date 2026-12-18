<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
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

        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $date = fn (int $offset): string => $today->addDays($offset)->format('Y-m-d');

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

        $conflicts = [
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

        $scopedProjects = $isAdmin
            ? $projects
            : array_values(array_filter($projects, fn (array $p): bool => $p['instansi'] === $instansi));

        $scopedConflicts = $isAdmin
            ? $conflicts
            : array_values(array_filter($conflicts, fn (array $c): bool => $c['instansiA'] === $instansi || $c['instansiB'] === $instansi));

        $activeConflicts = array_values(array_filter($scopedConflicts, $this->isActiveConflict(...)));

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
                'nama' => 'Zona terpakai '.$project['instansi'],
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

        $warnings = [];
        foreach ($activeConflicts as $conflict) {
            $warnings[] = [
                'id' => $conflict['id'],
                'kind' => 'KONFLIK',
                'tipe' => $conflict['tipe'],
                'title' => $conflict['tipeLabel'],
                'subtitle' => $conflict['instansiA'].' × '.$conflict['instansiB'].' • '.$conflict['ruasJalan'],
                'meta' => $conflict['ringkasanWaktu'],
                'projectId' => $conflict['projectBId'],
            ];
        }
        foreach (array_slice($pendingVerification, 0, max(0, 5 - count($warnings))) as $project) {
            $warnings[] = [
                'id' => 'verify-'.$project['id'],
                'kind' => 'VERIFIKASI',
                'tipe' => 'PERLU_VERIFIKASI',
                'title' => 'Perlu verifikasi izin',
                'subtitle' => $project['instansi'].' • '.$project['ruasJalan'],
                'meta' => $project['nama'],
                'projectId' => $project['id'],
            ];
        }

        // Role-specific domain insights (strictly scoped to RBAC, deterministic from seed)
        $nearbyZones = match ($roleEnum) {
            UserRole::PDAM => [
                [
                    'id' => 'S2',
                    'instansi' => 'DINAS_PU',
                    'jenisLabel' => 'Drainase',
                    'ruasJalan' => 'Jl. Aroepala',
                    'tanggalMulai' => $date(5),
                    'tanggalSelesai' => $date(20),
                    'jarakM' => 18,
                    'relasi' => 'Irisan 7 hari dengan S1',
                    'severity' => 'TINGGI',
                ],
            ],
            UserRole::PLN => [
                [
                    'id' => 'S4',
                    'instansi' => 'ISP',
                    'jenisLabel' => 'Fiber optik',
                    'ruasJalan' => 'Jl. Pengayoman',
                    'tanggalMulai' => $date(20),
                    'tanggalSelesai' => $date(30),
                    'jarakM' => 24,
                    'relasi' => 'Jeda 8 hari setelah S3',
                    'severity' => 'SEDANG',
                ],
            ],
            default => [],
        };

        $pavingWindows = $roleEnum === UserRole::DINAS_PU
            ? [
                [
                    'pavingId' => 'S5',
                    'pavingName' => 'Pengaspalan jalan',
                    'ruasJalan' => 'Jl. Penghibur',
                    'pavingEnd' => $date(-10),
                    'protectionEndsAt' => $date(80),
                    'daysElapsed' => 10,
                    'excavations' => [
                        [
                            'id' => 'S6',
                            'instansi' => 'ISP',
                            'jenisLabel' => 'Fiber optik',
                            'tanggalMulai' => $date(30),
                            'tanggalSelesai' => $date(40),
                            'daysAfterPaving' => 40,
                            'jarakM' => 12,
                            'status' => 'GALI_TUTUP_GALI',
                        ],
                    ],
                ],
            ]
            : [];

        $digOnceOpportunities = $roleEnum === UserRole::ISP
            ? [
                [
                    'targetId' => 'S3',
                    'ownProjectId' => 'S4',
                    'instansi' => 'PLN',
                    'jenisLabel' => 'Kabel listrik',
                    'ruasJalan' => 'Jl. Pengayoman',
                    'targetMulai' => $date(2),
                    'targetSelesai' => $date(12),
                    'ownMulai' => $date(20),
                    'ownSelesai' => $date(30),
                    'jarakM' => 24,
                    'gapHari' => 8,
                ],
            ]
            : [];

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
                'galianBerdekatan' => 0,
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

        $notifications = $this->buildRoleNotifications($roleEnum, count($pendingVerification));

        return Inertia::render('dashboard', [
            'today' => $today->format('Y-m-d'),
            'role' => $role,
            'roleLabel' => $roleEnum->shortLabel(),
            'instansi' => $instansi,
            'isAdmin' => $isAdmin,
            'metrics' => $roleKpis,
            'projects' => $visibleProjects,
            'conflicts' => $scopedConflicts,
            'warnings' => array_slice($warnings, 0, 5),
            'notifications' => $notifications,
            'roleInsights' => [
                'nearbyZones' => $nearbyZones,
                'pavingWindows' => $pavingWindows,
                'digOnceOpportunities' => $digOnceOpportunities,
            ],
        ]);
    }

    /**
     * @return list<array{id: string, tipe: string, pesan: string, waktu: string, unread: bool}>
     */
    private function buildRoleNotifications(UserRole $role, int $pendingVerificationCount): array
    {
        return match ($role) {
            UserRole::ADMIN_PEMKOT => [
                [
                    'id' => 'notif-1',
                    'tipe' => 'KONFLIK_BARU',
                    'pesan' => 'Konflik lokasi & jadwal: PDAM × Dinas PU di Jl. Aroepala.',
                    'waktu' => '5 menit lalu',
                    'unread' => true,
                ],
                [
                    'id' => 'notif-2',
                    'tipe' => 'GALI_TUTUP_GALI',
                    'pesan' => 'Potensi gali-tutup-gali di Jl. Penghibur (Dinas PU × ISP).',
                    'waktu' => '18 menit lalu',
                    'unread' => true,
                ],
                [
                    'id' => 'notif-3',
                    'tipe' => 'PERLU_VERIFIKASI',
                    'pesan' => $pendingVerificationCount.' rencana proyek menunggu validasi izin.',
                    'waktu' => '1 jam lalu',
                    'unread' => false,
                ],
            ],
            UserRole::DINAS_PU => [
                [
                    'id' => 'notif-pu-1',
                    'tipe' => 'GALI_TUTUP_GALI',
                    'pesan' => 'Ruas Jl. Penghibur masih dalam masa tunggu 90 hari; ISP mengajukan galian di H+30.',
                    'waktu' => '12 menit lalu',
                    'unread' => true,
                ],
                [
                    'id' => 'notif-pu-2',
                    'tipe' => 'TINJAUAN_TEKNIS',
                    'pesan' => 'Proyek Drainase Jl. Aroepala beririsan dengan PDAM dan menunggu tinjauan teknis.',
                    'waktu' => '45 menit lalu',
                    'unread' => true,
                ],
            ],
            UserRole::PDAM => [
                [
                    'id' => 'notif-pdam-1',
                    'tipe' => 'KONFLIK_BARU',
                    'pesan' => 'Rencana drainase Dinas PU di Jl. Aroepala berjarak 18 m dari pipa PDAM aktif.',
                    'waktu' => '10 menit lalu',
                    'unread' => true,
                ],
            ],
            UserRole::PLN => [
                [
                    'id' => 'notif-pln-1',
                    'tipe' => 'JADWAL_BERDEKATAN',
                    'pesan' => 'Galian fiber optik ISP di Jl. Pengayoman dimulai 8 hari setelah jadwal PLN selesai.',
                    'waktu' => '25 menit lalu',
                    'unread' => true,
                ],
            ],
            UserRole::ISP => [
                [
                    'id' => 'notif-isp-1',
                    'tipe' => 'PELUANG_GALIAN',
                    'pesan' => 'Peluang menumpang galian PLN di Jl. Pengayoman (jarak 24 m, mulai H+2).',
                    'waktu' => '8 menit lalu',
                    'unread' => true,
                ],
                [
                    'id' => 'notif-isp-2',
                    'tipe' => 'GALI_TUTUP_GALI',
                    'pesan' => 'Pengajuan di Jl. Penghibur ditandai gali-tutup-gali (40 hari pasca-pengaspalan).',
                    'waktu' => '30 menit lalu',
                    'unread' => true,
                ],
            ],
            default => [],
        };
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
