<?php

namespace App\Providers;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Inertia\ExceptionResponse;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->aturHalamanGalat();
    }

    /**
     * Galat tampil sebagai halaman sendiri (PRD 7.12), bukan halaman bawaan berbahasa Inggris.
     */
    private function aturHalamanGalat(): void
    {
        Inertia::handleExceptionsUsing(function (ExceptionResponse $galat): ExceptionResponse|Response|null {
            $request = $galat->request;
            $status = $galat->statusCode();

            if ($request->is('api/*') || ($request->expectsJson() && ! $request->header('X-Inertia'))) {
                return null;
            }

            if ($status === 419) {
                return back(303)->with('error', 'Halaman terlalu lama terbuka. Silakan coba lagi.');
            }

            // Saat pengembangan, rincian galat server lebih berguna daripada halaman ini.
            $ditangani = in_array($status, [403, 404, 429], true)
                || (in_array($status, [500, 503], true) && ! config('app.debug'));

            if (! $ditangani) {
                return null;
            }

            $user = $status >= 500 ? null : $request->user();

            return $galat->render('errors/galat', [
                'status' => $status,
                'homeUrl' => $user instanceof User ? route($user->homeRouteName(), absolute: false) : '/',
            ]);
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);
        CarbonImmutable::setLocale('id');

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
