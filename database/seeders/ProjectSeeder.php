<?php

namespace Database\Seeders;

use App\Models\Project;
use App\Services\ProjectRegistry;
use Illuminate\Database\Seeder;

/**
 * Delapan proyek simulasi (PRD Bagian 13). Tanggal relatif terhadap hari
 * seeder dijalankan. Proyek yang sudah ada tidak pernah ditimpa.
 */
class ProjectSeeder extends Seeder
{
    private const PIC = [
        'DINAS_PU' => ['Andi Baso', '0812-4100-2202'],
        'PDAM' => ['Rahmat Hidayat', '0812-4100-2201'],
        'PLN' => ['Sitti Aminah', '0812-4100-2203'],
        'ISP' => ['Fajar Pratama', '0812-4100-2204'],
    ];

    public function run(ProjectRegistry $registry): void
    {
        if (Project::query()->exists()) {
            return;
        }

        $hariIni = $registry->hariIni();

        // id, instansi, jenis, nama, ruas, kelurahan, hari mulai, hari selesai, izin, pelaksanaan, progres, dampak, koridor
        $baris = [
            [1, 'PDAM', 'PIPA_AIR', 'Peremajaan pipa air', 'Jl. Aroepala', ['Gunung Sari', 'Karunrung'], -3, 11, 'BERIZIN', 'SEDANG_BERJALAN', 35, 'PENYEMPITAN_LAJUR', [[119.4464, -5.1855], [119.4481, -5.1858], [119.4497, -5.1860]]],
            [2, 'DINAS_PU', 'DRAINASE', 'Rehabilitasi saluran drainase', 'Jl. Aroepala', ['Gunung Sari', 'Karunrung'], 5, 20, 'DALAM_PENGAJUAN', 'DIRENCANAKAN', 0, 'PENYEMPITAN_LAJUR', [[119.4465, -5.18565], [119.4482, -5.18595], [119.4498, -5.18615]]],
            [3, 'PLN', 'KABEL_LISTRIK', 'Penataan kabel listrik', 'Jl. Pengayoman', ['Masale'], 2, 12, 'BERIZIN', 'DIRENCANAKAN', 0, 'TIDAK_ADA', [[119.4442, -5.1542], [119.4462, -5.1545]]],
            [4, 'ISP', 'FIBER_OPTIK', 'Galian jaringan fiber optik', 'Jl. Pengayoman', ['Masale'], 20, 30, 'DALAM_PENGAJUAN', 'DIRENCANAKAN', 0, 'TIDAK_ADA', [[119.4443, -5.1544], [119.4463, -5.1547]]],
            [5, 'DINAS_PU', 'PENGASPALAN', 'Pengaspalan jalan', 'Jl. Penghibur', ['Losari'], -40, -10, 'BERIZIN', 'SELESAI', 100, 'TIDAK_ADA', [[119.4070, -5.1440], [119.4075, -5.1456]]],
            [6, 'ISP', 'FIBER_OPTIK', 'Penarikan ducting fiber optik', 'Jl. Penghibur', ['Losari'], 30, 40, 'DALAM_PENGAJUAN', 'DIRENCANAKAN', 0, 'TIDAK_ADA', [[119.4071, -5.1441], [119.4076, -5.1457]]],
            [7, 'PDAM', 'PIPA_AIR', 'Pemasangan jaringan air', 'Jl. Perintis Kemerdekaan', ['Tamalanrea'], 15, 45, 'BERIZIN', 'DIRENCANAKAN', 0, 'TIDAK_ADA', [[119.4876, -5.1286], [119.4899, -5.1283]]],
            [8, 'PLN', 'KABEL_LISTRIK', 'Perbaikan jaringan listrik', 'Jl. Perintis Kemerdekaan', ['Daya'], -10, 5, 'BERIZIN', 'SEDANG_BERJALAN', 70, 'PENUTUPAN_SEBAGIAN', [[119.5125, -5.1125], [119.5146, -5.1119]]],
        ];

        foreach ($baris as [$id, $instansi, $jenis, $nama, $ruas, $kelurahan, $mulai, $selesai, $izin, $pelaksanaan, $progres, $dampak, $koridor]) {
            $project = new Project([
                'nama' => $nama,
                'instansi' => $instansi,
                'jenis_pekerjaan' => $jenis,
                'ruas_jalan' => $ruas,
                'kelurahan' => $kelurahan,
                'pic_nama' => self::PIC[$instansi][0],
                'pic_kontak' => self::PIC[$instansi][1],
                'tanggal_mulai' => $hariIni->addDays($mulai)->format('Y-m-d'),
                'tanggal_selesai' => $hariIni->addDays($selesai)->format('Y-m-d'),
                'koridor' => $koridor,
                'status_izin' => $izin,
                'status_pelaksanaan' => $pelaksanaan,
                'progres' => $progres,
                'dampak_akses' => $dampak,
            ]);
            // Id tetap: S1-S8 dipakai skenario demo dan tautan contoh.
            $project->id = $id;
            $project->save();
        }

        $registry->periksaSemua();
    }
}
