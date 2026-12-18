<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserRole
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->guest(route('login'));
        }

        if (! $user->is_active) {
            auth()->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->withErrors([
                'email' => 'Akun Anda berstatus nonaktif. Hubungi Super Admin.',
            ]);
        }

        if (! $user->hasAnyRole(array_values($roles))) {
            if ($request->expectsJson() && ! $request->header('X-Inertia')) {
                abort(403, 'Anda tidak memiliki akses ke halaman ini.');
            }

            return Inertia::render('errors/403', [
                'homeUrl' => route($user->homeRouteName(), absolute: false),
                'role' => $user->roleEnum()->label(),
            ])->toResponse($request)->setStatusCode(403);
        }

        return $next($request);
    }
}
