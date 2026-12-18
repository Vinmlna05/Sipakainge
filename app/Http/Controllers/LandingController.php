<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Support\Instansi;
use App\Support\Kelurahan;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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

    public function __invoke(Request $request): Response|RedirectResponse
    {
        if ($user = $request->user()) {
            return redirect()->route($user->homeRouteName());
        }

        return Inertia::render('landing', [
            'kelurahan' => $this->kelurahan(),
            'pekerjaan' => $this->pekerjaan(),
        ]);
    }

    /**
     * @return list<array{id: string, nama: string, kecamatan: string}>
     */
    private function kelurahan(): array
    {
        $daftar = Kelurahan::daftar();
        usort($daftar, fn (array $a, array $b): int => strcasecmp($a['nama'], $b['nama']));

        return $daftar;
    }

    /**
     * Hanya pekerjaan berizin dan hanya data yang boleh dilihat warga.
     *
     * @return list<array<string, mixed>>
     */
    private function pekerjaan(): array
    {
        $batas = CarbonImmutable::now('Asia/Makassar')
            ->addDays(self::HARI_SEGERA_DIMULAI)
            ->format('Y-m-d');

        return array_values(Project::query()
            ->visibleToPublic()
            ->where('status_pelaksanaan', '!=', 'SELESAI')
            ->get()
            ->filter(fn (Project $p): bool => $p->status_pelaksanaan === 'SEDANG_BERJALAN' || $p->tanggal_mulai <= $batas)
            ->sortBy([
                fn (Project $a, Project $b): int => (self::BOBOT_DAMPAK[$b->dampak_akses] ?? 0) <=> (self::BOBOT_DAMPAK[$a->dampak_akses] ?? 0),
                fn (Project $a, Project $b): int => $a->tanggal_selesai <=> $b->tanggal_selesai,
            ])
            ->map(fn (Project $p): array => [
                'id' => $p->kode(),
                'nama' => $p->nama,
                'ruas' => $p->ruas_jalan,
                'instansi' => Instansi::label($p->instansi),
                'jenis' => $p->jenisLabel(),
                'kelurahan' => $p->kelurahan,
                'berjalan' => $p->status_pelaksanaan === 'SEDANG_BERJALAN',
                'mulai' => $p->tanggal_mulai,
                'selesai' => $p->tanggal_selesai,
                'progres' => $p->progres,
                'dampak' => $p->dampak_akses,
                'dampakLabel' => $p->dampakLabel(),
            ])
            ->all());
    }
}
