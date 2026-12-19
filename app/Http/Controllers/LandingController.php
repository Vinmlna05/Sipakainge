<?php

namespace App\Http\Controllers;

use App\Services\PekerjaanPublik;
use App\Support\Kelurahan;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LandingController extends Controller
{
    public function __invoke(Request $request, PekerjaanPublik $pekerjaan): Response|RedirectResponse
    {
        if ($user = $request->user()) {
            return redirect()->route($user->homeRouteName());
        }

        return Inertia::render('landing', [
            'kelurahan' => $this->kelurahan(),
            'pekerjaan' => array_values(array_filter(
                $pekerjaan->daftar(),
                fn (array $p): bool => $p['status'] !== 'selesai',
            )),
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
}
