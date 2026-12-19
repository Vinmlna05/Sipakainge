<?php

use App\Http\Controllers\Api\PekerjaanController;
use Illuminate\Support\Facades\Route;

Route::get('/pekerjaan', PekerjaanController::class)
    ->middleware('throttle:60,1')
    ->name('api.pekerjaan');
