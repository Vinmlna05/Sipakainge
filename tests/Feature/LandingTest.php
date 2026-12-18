<?php

use App\Models\User;
use Database\Seeders\ProjectSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(fn () => $this->seed(ProjectSeeder::class));

test('tamu melihat halaman depan', function () {
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('landing'));
});

test('pengguna yang sudah masuk diarahkan ke halamannya', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('home'))
        ->assertRedirect(route($user->homeRouteName()));
});

test('landing mengirim semua kelurahan dan hanya pekerjaan berizin', function () {
    $this->get(route('home'))->assertInertia(function (Assert $page) {
        $props = $page->toArray()['props'];
        $pekerjaan = collect($props['pekerjaan']);

        expect($props['kelurahan'])->toHaveCount(153)
            ->and(collect($props['kelurahan'])->pluck('id')->unique())->toHaveCount(153)
            // S2, S4, S6 belum berizin; S5 sudah selesai. Gangguan terberat tampil dulu.
            ->and($pekerjaan->pluck('id')->all())->toBe(['S8', 'S1', 'S3', 'S7'])
            ->and($pekerjaan->first())->not->toHaveKeys(['picNama', 'picKontak', 'catatanAdmin']);
    });
});

test('id kelurahan landing sama dengan portal publik', function () {
    $dipakai = collect($this->getJson(route('publik.data'))->json())->pluck('kelurahanIds')->flatten();

    $this->get(route('home'))->assertInertia(function (Assert $page) use ($dipakai) {
        $id = array_column($page->toArray()['props']['kelurahan'], 'id');

        expect($dipakai)->not->toBeEmpty()
            ->and($dipakai->diff($id)->all())->toBe([]);
    });
});
