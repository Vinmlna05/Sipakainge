<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\PekerjaanPublik;
use Illuminate\Http\JsonResponse;

/** Data pekerjaan yang boleh diambil aplikasi lain, misalnya Lontara+. */
class PekerjaanController extends Controller
{
    public function __invoke(PekerjaanPublik $pekerjaan): JsonResponse
    {
        return response()->json([
            'keterangan' => 'Data simulasi bukan informasi aktual',
            'diambil_pada' => now('Asia/Makassar')->toIso8601String(),
            'data' => $pekerjaan->untukAplikasiLain(),
        ]);
    }
}
