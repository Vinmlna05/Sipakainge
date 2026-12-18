<?php

namespace App\Http\Controllers;

use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class LandingController extends Controller
{
    /** Pekerjaan yang mulai lebih lama dari ini belum ditampilkan ke warga. */
    private const HARI_SEGERA_DIMULAI = 30;

    /** Urutan kartu: gangguan akses terberat lebih dulu. */
    private const BOBOT_DAMPAK = [
        'PENUTUPAN_TOTAL' => 3,
        'PENUTUPAN_SEBAGIAN' => 2,
        'PENYEMPITAN_LAJUR' => 1,
    ];

    private const INSTANSI = [
        'DINAS_PU' => 'Dinas PU',
        'PEMKOT' => 'Pemkot',
    ];

    public function __construct(private readonly ProjectController $projects) {}

    public function __invoke(Request $request): Response|RedirectResponse
    {
        if ($user = $request->user()) {
            return redirect()->route($user->homeRouteName());
        }

        return Inertia::render('landing', [
            'kelurahan' => $this->kelurahan(),
            'pekerjaan' => $this->pekerjaan($request),
        ]);
    }

    /**
     * Id sama dengan portal publik (`public/sipakainge/data.js`), sehingga
     * tautan `/publik?kel=` membuka kelurahan yang sama.
     *
     * @return list<array{id: string, nama: string, kecamatan: string}>
     */
    private function kelurahan(): array
    {
        $daftar = [];

        foreach (ProjectController::KELURAHAN_GROUPS as $grup) {
            foreach ($grup['kelurahan'] as $nama) {
                $daftar[] = [
                    'id' => Str::slug($grup['kecamatan'].' '.$nama),
                    'nama' => $nama,
                    'kecamatan' => $grup['kecamatan'],
                ];
            }
        }

        usort($daftar, fn (array $a, array $b): int => strcasecmp($a['nama'], $b['nama']));

        return $daftar;
    }

    /**
     * Hanya pekerjaan berizin dan hanya data yang boleh dilihat warga.
     *
     * @return list<array<string, mixed>>
     */
    private function pekerjaan(Request $request): array
    {
        $hariIni = CarbonImmutable::now('Asia/Makassar')->startOfDay();
        $batas = $hariIni->addDays(self::HARI_SEGERA_DIMULAI)->format('Y-m-d');

        $pekerjaan = collect($this->projects->allProjects($request, $hariIni))
            ->filter(fn (array $p): bool => $p['statusIzin'] === 'BERIZIN' && (
                $p['statusPelaksanaan'] === 'SEDANG_BERJALAN'
                || ($p['statusPelaksanaan'] === 'DIRENCANAKAN' && $p['tanggalMulai'] <= $batas)
            ))
            ->sortBy([
                fn (array $a, array $b): int => (self::BOBOT_DAMPAK[$b['dampakAkses']] ?? 0) <=> (self::BOBOT_DAMPAK[$a['dampakAkses']] ?? 0),
                fn (array $a, array $b): int => $a['tanggalSelesai'] <=> $b['tanggalSelesai'],
            ])
            ->map(fn (array $p): array => [
                'id' => $p['id'],
                'nama' => $p['nama'],
                'ruas' => $p['ruasJalan'],
                'instansi' => self::INSTANSI[$p['instansi']] ?? $p['instansi'],
                'jenis' => $p['jenisLabel'],
                'kelurahan' => $p['kelurahan'],
                'berjalan' => $p['statusPelaksanaan'] === 'SEDANG_BERJALAN',
                'mulai' => $p['tanggalMulai'],
                'selesai' => $p['tanggalSelesai'],
                'progres' => $p['progres'],
                'dampak' => $p['dampakAkses'],
                'dampakLabel' => $p['dampakLabel'],
            ])
            ->all();

        return array_values($pekerjaan);
    }
}
