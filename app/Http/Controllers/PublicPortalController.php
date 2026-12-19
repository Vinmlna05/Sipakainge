<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Services\PekerjaanPublik;
use App\Support\Kelurahan;
use Inertia\Inertia;
use Inertia\Response;

/** Portal warga di `/publik`. */
class PublicPortalController extends Controller
{
    public function __construct(private readonly PekerjaanPublik $pekerjaan) {}

    public function index(): Response
    {
        return Inertia::render('publik/index', [
            'kelurahan' => Kelurahan::daftar(),
            'pekerjaan' => $this->pekerjaan->daftar(),
        ]);
    }

    public function show(string $id): Response
    {
        $project = Project::query()->visibleToPublic()->findOrFail(Project::idDariKode($id));

        return Inertia::render('publik/show', [
            'pekerjaan' => $this->pekerjaan->ringkas($project),
        ]);
    }
}
