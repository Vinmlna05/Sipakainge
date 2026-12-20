<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\KonflikController;
use App\Http\Controllers\LandingController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\PublicPortalController;
use App\Http\Controllers\ReadNotificationsController;
use App\Http\Controllers\SuperAdminController;
use Illuminate\Support\Facades\Route;

Route::get('/', LandingController::class)->name('home');

Route::get('/publik', [PublicPortalController::class, 'index'])->name('publik');
Route::get('/publik/proyek/{id}', [PublicPortalController::class, 'show'])->name('publik.proyek');

Route::middleware(['auth', 'verified', 'role:ADMIN_PEMKOT,DINAS_PU,PDAM,PLN,ISP'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::get('proyek', [ProjectController::class, 'index'])->name('proyek.index');

    Route::get('proyek/tambah', [ProjectController::class, 'create'])->name('proyek.create');
    Route::post('proyek', [ProjectController::class, 'store'])->name('proyek.store');

    Route::get('proyek/{id}', [ProjectController::class, 'show'])->name('proyek.show');
    Route::get('proyek/{id}/edit', [ProjectController::class, 'edit'])->name('proyek.edit');
    Route::match(['put', 'patch'], 'proyek/{id}', [ProjectController::class, 'update'])->name('proyek.update');
    Route::patch('proyek/{id}/izin', [ProjectController::class, 'updatePermit'])->name('proyek.izin');
    Route::patch('proyek/{id}/pelaksanaan', [ProjectController::class, 'updateProgress'])->name('proyek.pelaksanaan');

    Route::post('notifikasi/terbaca', ReadNotificationsController::class)->name('notifikasi.terbaca');

    Route::get('konflik', [KonflikController::class, 'index'])->name('konflik.index');
    Route::get('konflik/{konflikId}', [KonflikController::class, 'show'])->name('konflik.show');

    Route::get('rekomendasi', [KonflikController::class, 'recommendationIndex'])->name('rekomendasi.index');
    Route::get('rekomendasi/{konflikId}', [KonflikController::class, 'recommendation'])->name('rekomendasi.show');
    Route::get('rekomendasi/{konflikId}/tahap', [KonflikController::class, 'recommendationStage'])->name('rekomendasi.tahap');
    Route::post('rekomendasi/{konflikId}/ajukan', [KonflikController::class, 'submitCoordination'])->name('rekomendasi.ajukan');
    Route::post('rekomendasi/{konflikId}/setujui', [KonflikController::class, 'approveProposal'])->name('rekomendasi.setujui');
    Route::post('rekomendasi/{konflikId}/minta-penyesuaian', [KonflikController::class, 'requestAdjustment'])->name('rekomendasi.minta-penyesuaian');
    Route::post('rekomendasi/{konflikId}/terapkan-jadwal', [KonflikController::class, 'applySchedule'])->name('rekomendasi.terapkan-jadwal');
    Route::post('rekomendasi/{konflikId}/pendapat', [KonflikController::class, 'saveOpinion'])->name('rekomendasi.pendapat');
    Route::post('rekomendasi/{konflikId}/jalan-tengah', [KonflikController::class, 'seekMiddleGround'])
        ->middleware('throttle:5,1,jalan-tengah')
        ->name('rekomendasi.jalan-tengah');
    Route::post('rekomendasi/{konflikId}/buat-ulang', [KonflikController::class, 'regenerateRecommendation'])
        ->middleware('throttle:5,1,buat-ulang')
        ->name('rekomendasi.buat-ulang');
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
        Route::get('/konflik/{konflikId}', [KonflikController::class, 'showForSuperAdmin'])->name('superadmin.konflik');

        Route::post('/users', [SuperAdminController::class, 'storeUser'])->name('superadmin.users.store');
        Route::patch('/users/{targetUser}', [SuperAdminController::class, 'updateUser'])->name('superadmin.users.update');
    });

require __DIR__.'/settings.php';
