<?php

use App\Models\Project;
use Database\Seeders\ProjectSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(fn () => $this->seed(ProjectSeeder::class));

test('portal hanya menampilkan pekerjaan berizin, dan yang selesai paling bawah', function () {
    $this->get(route('publik'))->assertOk()->assertInertia(function (Assert $page) {
        $page->component('publik/index')->has('kelurahan', 153);
        $pekerjaan = collect($page->toArray()['props']['pekerjaan']);
        $id = array_column($page->toArray()['props']['kelurahan'], 'id');

        expect($pekerjaan->pluck('id')->all())->toBe(['S8', 'S1', 'S3', 'S7', 'S5'])
            ->and($pekerjaan->pluck('kelurahanIds')->flatten()->diff($id)->all())->toBe([])
            ->and($pekerjaan->first())->not->toHaveKeys(['picNama', 'picKontak', 'catatanAdmin', 'conflictIds']);
    });
});

test('rencana yang mulai lebih dari 30 hari lagi belum tampil', function () {
    Project::query()->findOrFail(3)->update([
        'tanggal_mulai' => now('Asia/Makassar')->addDays(31)->format('Y-m-d'),
        'tanggal_selesai' => now('Asia/Makassar')->addDays(40)->format('Y-m-d'),
    ]);

    $this->get(route('publik'))->assertInertia(
        fn (Assert $page) => expect(array_column($page->toArray()['props']['pekerjaan'], 'id'))->not->toContain('S3'),
    );
});

test('detail publik terbuka dari tautan bersama dan menolak yang belum berizin', function () {
    $this->get(route('publik.proyek', 'S1'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('publik/show')->where('pekerjaan.ruas', 'Jl. Aroepala'));

    $this->get(route('publik.proyek', 'S2'))->assertNotFound();
    $this->get(route('publik.proyek', 'S999'))->assertNotFound();
});
