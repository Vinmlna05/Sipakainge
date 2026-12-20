<?php

namespace App\Providers;

use App\Actions\Fortify\ResetUserPassword;
use App\Http\Responses\LoginResponse;
use App\Http\Responses\TautanSandiDiminta;
use App\Models\User;
use App\Services\LoginActivityRecorder;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Laravel\Fortify\Contracts\FailedPasswordResetLinkRequestResponse;
use Laravel\Fortify\Contracts\LoginResponse as LoginResponseContract;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    private const MAKS_PANJANG_EMAIL = 255;

    /** Sandi acak yang tidak dipakai siapa pun, supaya email tak terdaftar dijawab selama email terdaftar. */
    private const SANDI_PEMBANDING = '$2y$12$XvY64Ko1l2dWX2vBUqIovuaCAo8CriAQY/as5bLLhVbnU.j/MC8qG';

    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(LoginResponseContract::class, LoginResponse::class);
        $this->app->bind(FailedPasswordResetLinkRequestResponse::class, TautanSandiDiminta::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureActions();
        $this->configureViews();
        $this->configureAuthentication();
        $this->configureRateLimiting();
    }

    /**
     * Configure Fortify actions.
     */
    private function configureActions(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
    }

    /**
     * Configure Fortify views.
     */
    private function configureViews(): void
    {
        Fortify::loginView(fn (Request $request) => Inertia::render('auth/login', [
            'canResetPassword' => Features::enabled(Features::resetPasswords()),
            'status' => $request->session()->get('status'),
        ]));

        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('auth/reset-password', [
            'email' => $request->email,
            'token' => $request->route('token'),
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]));

        Fortify::requestPasswordResetLinkView(fn (Request $request) => Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
        ]));
    }

    private function configureAuthentication(): void
    {
        Fortify::authenticateUsing(function (Request $request): ?User {
            $email = Str::lower(trim((string) $request->input(Fortify::username())));
            $password = (string) $request->input('password');
            $recorder = app(LoginActivityRecorder::class);

            if (Str::length($email) > self::MAKS_PANJANG_EMAIL) {
                return null;
            }

            $user = User::query()->where('email', $email)->first();
            $cocok = Hash::check($password, $user->password ?? self::SANDI_PEMBANDING);

            if (! $user || ! $cocok) {
                $recorder->recordFailed($request, $email, $user);

                return null;
            }

            if (! $user->is_active) {
                $recorder->recordFailed($request, $email, $user);

                throw ValidationException::withMessages([
                    Fortify::username() => ['Akun Anda berstatus nonaktif. Hubungi Super Admin.'],
                ]);
            }

            $recorder->recordSuccess($request, $user);

            return $user;
        });
    }

    /**
     * Configure rate limiting.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('login', function (Request $request) {
            $email = $request->input(Fortify::username());
            $throttleKey = Str::transliterate(Str::lower(is_string($email) ? $email : '').'|'.$request->ip());

            return Limit::perMinute(5)->by($throttleKey);
        });

        // Berlaku untuk semua halaman Fortify (config/fortify.php). Batas per alamat IP
        // menahan tebakan satu sandi ke banyak akun; batas `login` hanya per email.
        RateLimiter::for('akun', fn (Request $request): Limit => match (true) {
            ! $request->isMethod('POST') => Limit::none(),
            $request->is('login') => Limit::perMinute(30)->by('login|'.$request->ip()),
            $request->is('forgot-password', 'reset-password') => Limit::perMinute(6)->by('sandi|'.$request->ip()),
            default => Limit::none(),
        });
    }
}
