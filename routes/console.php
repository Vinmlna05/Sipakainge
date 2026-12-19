<?php

use App\Models\Project;
use App\Services\RingkasanWarga;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('warga:ringkas', function (RingkasanWarga $ringkasan) {
    foreach (Project::query()->visibleToPublic()->get() as $project) {
        $this->line($project->kode().': '.($ringkasan->susun($project) ?? 'belum berhasil'));
    }
})->purpose('Susun penjelasan singkat untuk semua pekerjaan yang tampil ke warga');
