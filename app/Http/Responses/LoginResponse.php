<?php

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Fortify\Contracts\LoginResponse as LoginResponseContract;
use Symfony\Component\HttpFoundation\Response;

class LoginResponse implements LoginResponseContract
{
    public function toResponse($request): Response
    {
        /** @var Request $request */
        $user = $request->user();
        $defaultRoute = $user?->homeRouteName() ?? 'dashboard';
        $defaultUrl = route($defaultRoute, absolute: false);

        if ($request->wantsJson()) {
            return new JsonResponse(['two_factor' => false, 'redirect' => $defaultUrl], 200);
        }

        $intended = (string) $request->session()->pull('url.intended', '');
        if ($intended !== '') {
            $path = parse_url($intended, PHP_URL_PATH) ?: '';
            $isSuperAdminPath = str_starts_with($path, '/superadmin');
            $isSuperAdmin = $user?->isSuperAdmin() ?? false;

            if (($isSuperAdmin && $isSuperAdminPath) || (! $isSuperAdmin && ! $isSuperAdminPath)) {
                return redirect()->to($intended);
            }
        }

        return redirect()->to($defaultUrl);
    }
}
