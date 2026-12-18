<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\KonflikController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\SuperAdminController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function (Request $request) {
    if ($user = $request->user()) {
        return redirect()->route($user->homeRouteName());
    }
    if ($request->header('X-Inertia')) {
        return Inertia::location($request->fullUrl());
    }

    return response()->file(public_path('sipakainge/index.html'), ['Content-Type' => 'text/html; charset=UTF-8']);
})->name('home');

Route::get('/publik', function (Request $request) {
    if ($request->header('X-Inertia')) {
        return Inertia::location($request->fullUrl());
    }

    return response()->file(public_path('sipakainge/index.html'), ['Content-Type' => 'text/html; charset=UTF-8']);
})->name('publik');

Route::get('/publik/proyek/{id}', function (Request $request, string $id) {
    abort_unless(in_array($id, ['S1', 'S3', 'S5', 'S7', 'S8'], true), 404);
    if ($request->header('X-Inertia')) {
        return Inertia::location($request->fullUrl());
    }

    return response()->file(public_path('sipakainge/index.html'), ['Content-Type' => 'text/html; charset=UTF-8']);
})->name('publik.proyek');

Route::middleware(['auth', 'verified', 'role:ADMIN_PEMKOT,DINAS_PU,PDAM,PLN,ISP'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::get('proyek', [ProjectController::class, 'index'])->name('proyek.index');

    Route::get('proyek/tambah', [ProjectController::class, 'create'])->name('proyek.create');
    Route::post('proyek', [ProjectController::class, 'store'])->name('proyek.store');

    Route::get('proyek/{id}', [ProjectController::class, 'show'])->name('proyek.show');
    Route::get('proyek/{id}/edit', [ProjectController::class, 'edit'])->name('proyek.edit');
    Route::match(['put', 'patch'], 'proyek/{id}', [ProjectController::class, 'update'])->name('proyek.update');

    Route::get('konflik', [KonflikController::class, 'index'])->name('konflik.index');
    Route::get('konflik/{konflikId}', [KonflikController::class, 'show'])->name('konflik.show');

    Route::get('rekomendasi', [KonflikController::class, 'recommendationIndex'])->name('rekomendasi.index');
    Route::get('rekomendasi/{konflikId}', [KonflikController::class, 'recommendation'])->name('rekomendasi.show');
    Route::post('rekomendasi/{konflikId}/ajukan', [KonflikController::class, 'submitCoordination'])->name('rekomendasi.ajukan');
    Route::post('rekomendasi/{konflikId}/setujui', [KonflikController::class, 'approveProposal'])->name('rekomendasi.setujui');
    Route::post('rekomendasi/{konflikId}/minta-penyesuaian', [KonflikController::class, 'requestAdjustment'])->name('rekomendasi.minta-penyesuaian');
    Route::post('rekomendasi/{konflikId}/terapkan-jadwal', [KonflikController::class, 'applySchedule'])->name('rekomendasi.terapkan-jadwal');
    Route::post('rekomendasi/{konflikId}/tinjauan-teknis', [KonflikController::class, 'saveTechnicalReview'])->name('rekomendasi.tinjauan-teknis');
    Route::post('rekomendasi/{konflikId}/buat-ulang', [KonflikController::class, 'regenerateRecommendation'])->name('rekomendasi.buat-ulang');
});

Route::middleware(['auth', 'verified', 'role:SUPER_ADMIN'])
    ->prefix('superadmin')
    ->group(function () {
        Route::get('/', [SuperAdminController::class, 'index'])
            ->defaults('section', 'ringkasan')
            ->name('superadmin');
        Route::get('/pengguna', [SuperAdminController::class, 'index'])
            ->defaults('section', 'pengguna')
            ->name('superadmin.pengguna');
        Route::get('/peran', [SuperAdminController::class, 'index'])
            ->defaults('section', 'peran')
            ->name('superadmin.peran');
        Route::get('/aktivitas-login', [SuperAdminController::class, 'index'])
            ->defaults('section', 'aktivitas')
            ->name('superadmin.aktivitas');

        Route::post('/users', [SuperAdminController::class, 'storeUser'])->name('superadmin.users.store');
        Route::patch('/users/{targetUser}', [SuperAdminController::class, 'updateUser'])->name('superadmin.users.update');
    });

require __DIR__.'/settings.php';
