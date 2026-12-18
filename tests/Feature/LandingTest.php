<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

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
