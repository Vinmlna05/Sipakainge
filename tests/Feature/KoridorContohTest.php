<?php

use App\Services\ProjectRegistry;
use Database\Seeders\ProjectSeeder;

beforeEach(fn () => $this->seed(ProjectSeeder::class));

test('koridor contoh berada di dalam batas peta Makassar', function () {
    $projects = app(ProjectRegistry::class)->projects();

    expect($projects)->toHaveCount(8);

    foreach ($projects as $project) {
        foreach ($project['koridor'] as [$bujur, $lintang]) {
            expect($bujur)->toBeBetween(119.398, 119.524)
                ->and($lintang)->toBeBetween(-5.196, -5.104);
        }
    }
});

test('koridor contoh tetap menghasilkan tiga konflik demo', function () {
    $conflicts = collect(app(ProjectRegistry::class)->conflicts());

    expect($conflicts->pluck('tipe', 'id')->sortKeys()->all())->toBe([
        'S1__S2' => 'LOKASI_JADWAL',
        'S3__S4' => 'JADWAL_BERDEKATAN',
        'S5__S6' => 'GALI_TUTUP_GALI',
    ])->and($conflicts->max('jarakM'))->toBeLessThan(50);
});
