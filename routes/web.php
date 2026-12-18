<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    if (auth()->check()) {
        return redirect()->route('dashboard');
    }
    if (request()->header('X-Inertia')) {
        return \Inertia\Inertia::location(request()->fullUrl());
    }
    return response()->file(public_path('sipakainge/index.html'), ['Content-Type' => 'text/html; charset=UTF-8']);
})->name('home');

Route::get('/publik', function () {
    if (request()->header('X-Inertia')) {
        return \Inertia\Inertia::location(request()->fullUrl());
    }
    return response()->file(public_path('sipakainge/index.html'), ['Content-Type' => 'text/html; charset=UTF-8']);
})->name('publik');

Route::get('/publik/proyek/{id}', function (string $id) {
    abort_unless(in_array($id, ['S1', 'S3', 'S5', 'S7', 'S8'], true), 404);
    if (request()->header('X-Inertia')) {
        return \Inertia\Inertia::location(request()->fullUrl());
    }
    return response()->file(public_path('sipakainge/index.html'), ['Content-Type' => 'text/html; charset=UTF-8']);
})->name('publik.proyek');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

require __DIR__.'/settings.php';
