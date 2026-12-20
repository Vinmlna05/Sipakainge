<?php

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Fortify\Contracts\FailedPasswordResetLinkRequestResponse;
use Symfony\Component\HttpFoundation\Response;

/**
 * Jawaban untuk email yang tidak terdaftar atau baru saja meminta tautan. Sengaja
 * sama dengan jawaban berhasil, supaya halaman ini tidak bisa dipakai menebak akun.
 */
class TautanSandiDiminta implements FailedPasswordResetLinkRequestResponse
{
    public function toResponse($request): Response
    {
        /** @var Request $request */
        return $request->wantsJson()
            ? new JsonResponse(['message' => trans('passwords.sent')], 200)
            : back()->with('status', trans('passwords.sent'));
    }
}
