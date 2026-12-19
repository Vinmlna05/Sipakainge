<?php

namespace Database\Seeders;

use App\Models\Project;
use App\Services\ProjectRegistry;
use App\Support\CaraKerja;
use Illuminate\Database\Seeder;

/**
 * Delapan proyek simulasi (PRD Bagian 13). Tanggal relatif terhadap hari
 * seeder dijalankan. Koridor mengikuti garis jalan OpenStreetMap dan
 * kelurahannya diperiksa dengan batas wilayah BIG. Proyek yang sudah ada tidak pernah ditimpa.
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
            $this->lengkapiProyekLama();

            return;
        }

        $hariIni = $registry->hariIni();

        // id, instansi, jenis, nama, ruas, kelurahan, hari mulai, hari selesai, izin, pelaksanaan, progres, dampak, koridor
        $baris = [
            [1, 'PDAM', 'PIPA_AIR', 'Peremajaan pipa air', 'Jl. Aroepala', ['Gunung Sari', 'Karunrung'], -3, 11, 'BERIZIN', 'SEDANG_BERJALAN', 35, 'PENYEMPITAN_LAJUR', [[119.45595, -5.17568], [119.45682, -5.17614], [119.4582, -5.17674]]],
            [2, 'DINAS_PU', 'DRAINASE', 'Rehabilitasi saluran drainase', 'Jl. Aroepala', ['Gunung Sari', 'Karunrung'], 5, 20, 'DALAM_PENGAJUAN', 'DIRENCANAKAN', 0, 'PENYEMPITAN_LAJUR', [[119.45604, -5.17562], [119.45677, -5.176], [119.45756, -5.17635], [119.4583, -5.17668]]],
            [3, 'PLN', 'KABEL_LISTRIK', 'Penataan kabel listrik', 'Jl. Pengayoman', ['Masale'], 2, 12, 'BERIZIN', 'DIRENCANAKAN', 0, 'TIDAK_ADA', [[119.44244, -5.15858], [119.44405, -5.15875]]],
            [4, 'ISP', 'FIBER_OPTIK', 'Galian jaringan fiber optik', 'Jl. Pengayoman', ['Masale'], 20, 30, 'DALAM_PENGAJUAN', 'DIRENCANAKAN', 0, 'TIDAK_ADA', [[119.44253, -5.1587], [119.44405, -5.15886]]],
            [5, 'DINAS_PU', 'PENGASPALAN', 'Pengaspalan jalan', 'Jl. Penghibur', ['Losari'], -40, -10, 'BERIZIN', 'SELESAI', 100, 'TIDAK_ADA', [[119.40819, -5.14408], [119.40886, -5.14673]]],
            [6, 'ISP', 'FIBER_OPTIK', 'Penarikan ducting fiber optik', 'Jl. Penghibur', ['Losari'], 30, 40, 'DALAM_PENGAJUAN', 'DIRENCANAKAN', 0, 'TIDAK_ADA', [[119.40829, -5.14406], [119.40896, -5.1467]]],
            [7, 'PDAM', 'PIPA_AIR', 'Pemasangan jaringan air', 'Jl. Perintis Kemerdekaan', ['Tamalanrea'], 15, 45, 'BERIZIN', 'DIRENCANAKAN', 0, 'TIDAK_ADA', [[119.50092, -5.12782], [119.50225, -5.12702], [119.50397, -5.12582]]],
            [8, 'PLN', 'KABEL_LISTRIK', 'Perbaikan jaringan listrik', 'Jl. Perintis Kemerdekaan', ['Daya'], -10, 5, 'BERIZIN', 'SEDANG_BERJALAN', 70, 'PENUTUPAN_SEBAGIAN', [[119.5118, -5.11351], [119.51158, -5.11284], [119.51135, -5.1113]]],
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
                ...$this->caraKerja($instansi, $dampak),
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

    /** Proyek contoh yang dibuat sebelum ada isian cara kerja. Proyek buatan pengguna tidak disentuh. */
    private function lengkapiProyekLama(): void
    {
        Project::query()
            ->whereNull('created_by')
            ->whereNull('cara_kerja')
            ->get()
            ->each(fn (Project $p) => $p->update($this->caraKerja($p->instansi, $p->dampak_akses)));
    }

    /**
     * @return array{cara_kerja: array<string, string|float>, dokumen: list<string>}
     */
    private function caraKerja(string $instansi, string $dampak): array
    {
        return [
            'cara_kerja' => CaraKerja::rapikan($instansi, [
                'metode' => $instansi === 'ISP' ? 'BOR_MENDATAR' : 'GALIAN_TERBUKA',
                'posisi' => 'LUAR_BAHU',
                'kedalaman' => CaraKerja::KEDALAMAN_MINIMAL,
                'pemulihan' => 'SEMULA',
                'lalulintas' => $dampak === 'TIDAK_ADA' ? 'RAMBU' : 'BERGANTIAN',
            ]),
            'dokumen' => CaraKerja::semuaDokumen($instansi),
        ];
    }
}
