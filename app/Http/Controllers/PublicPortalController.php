<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Support\Instansi;
use App\Support\Kelurahan;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Portal warga di `/publik`: halaman statis yang mengambil datanya dari
 * `/publik/data`.
 */
class PublicPortalController extends Controller
{
    private const PELAKSANAAN = [
        'DIRENCANAKAN' => 'Direncanakan',
        'SEDANG_BERJALAN' => 'Sedang berjalan',
        'SELESAI' => 'Selesai',
    ];

    public function index(Request $request): Response
    {
        return $this->halaman($request);
    }

    public function show(Request $request, string $id): Response
    {
        Project::query()->visibleToPublic()->findOrFail(Project::idDariKode($id));

        return $this->halaman($request);
    }

    /**
     * Hanya field publik: tanpa PIC, catatan Admin, maupun status izin internal.
     */
    public function data(): JsonResponse
    {
        return response()->json(Project::query()
            ->visibleToPublic()
            ->orderBy('id')
            ->get()
            ->map(fn (Project $p): array => [
                'id' => $p->kode(),
                'nama' => $p->nama,
                'ruas' => $p->ruas_jalan,
                'instansi' => Instansi::label($p->instansi),
                'jenis' => $p->jenisLabel(),
                'kelurahanIds' => Kelurahan::idDariNama($p->kelurahan),
                'tanggalMulai' => $p->tanggal_mulai,
                'tanggalSelesai' => $p->tanggal_selesai,
                'statusIzin' => 'Berizin',
                'statusPelaksanaan' => self::PELAKSANAAN[$p->status_pelaksanaan] ?? 'Direncanakan',
                'progres' => $p->progres,
                'dampak' => $p->dampak_akses === 'TIDAK_ADA' ? 'Tidak ada' : $p->dampakLabel(),
                'koridor' => $p->koridor,
                'ringkasanWarga' => $this->ringkasan($p),
            ]))
            ->header('Cache-Control', 'no-cache');
    }

    /** Templat cadangan PRD 10.2, dipakai selama ringkasan Gemini belum ada. */
    private function ringkasan(Project $project): string
    {
        $dampak = $project->dampak_keterangan
            ?? ($project->dampak_akses === 'TIDAK_ADA'
                ? 'Tidak ada gangguan akses jalan'
                : 'Dampak akses: '.mb_strtolower($project->dampakLabel()));

        return sprintf(
            '%s mengerjakan %s di %s, Kel. %s, sekitar %s sampai %s. %s. Estimasi dapat berubah.',
            Instansi::label($project->instansi),
            mb_strtolower($project->jenisLabel()),
            $project->ruas_jalan,
            implode(' dan ', $project->kelurahan),
            $this->tanggal($project->tanggal_mulai),
            $this->tanggal($project->tanggal_selesai),
            rtrim($dampak, '. '),
        );
    }

    private function tanggal(string $tanggal): string
    {
        return CarbonImmutable::parse($tanggal)->settings(['locale' => 'id'])->translatedFormat('j F Y');
    }

    private function halaman(Request $request): Response
    {
        if ($request->header('X-Inertia')) {
            return Inertia::location($request->fullUrl());
        }

        return response()->file(public_path('sipakainge/index.html'), ['Content-Type' => 'text/html; charset=UTF-8']);
    }
}
