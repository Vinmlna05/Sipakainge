<?php

namespace App\Services;

use App\Models\LoginEvent;
use App\Models\User;
use App\Support\IpMasker;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;

class LoginActivityRecorder
{
    public function recordSuccess(Request $request, User $user, string $metode = 'EMAIL'): void
    {
        $now = CarbonImmutable::now('Asia/Makassar');
        $ua = $this->parseUserAgent((string) $request->userAgent());

        $user->forceFill(['last_login_at' => $now])->save();

        LoginEvent::query()->create([
            'user_id' => $user->id,
            'email' => $user->email,
            'role' => $user->role,
            'instansi' => $user->instansi,
            'status' => 'BERHASIL',
            'metode' => $metode,
            'ua' => $ua,
            'ua_hash' => hash('sha256', implode('|', $ua)),
            'ip_masked' => IpMasker::mask($request->ip()),
            'created_at' => $now,
        ]);
    }

    public function recordFailed(Request $request, string $email, ?User $user = null, string $metode = 'EMAIL'): void
    {
        $now = CarbonImmutable::now('Asia/Makassar');
        $ua = $this->parseUserAgent((string) $request->userAgent());

        LoginEvent::query()->create([
            'user_id' => $user?->id,
            'email' => strtolower(trim($email)),
            'role' => $user?->role,
            'instansi' => $user?->instansi,
            'status' => 'GAGAL',
            'metode' => $metode,
            'ua' => $ua,
            'ua_hash' => hash('sha256', implode('|', $ua)),
            'ip_masked' => IpMasker::mask($request->ip()),
            'created_at' => $now,
        ]);
    }

    /**
     * @return array{browser: string, os: string, tipe: string}
     */
    private function parseUserAgent(string $raw): array
    {
        $browser = match (true) {
            str_contains($raw, 'Edg/') => 'Edge',
            str_contains($raw, 'Chrome/') => 'Chrome',
            str_contains($raw, 'Firefox/') => 'Firefox',
            str_contains($raw, 'Safari/') && ! str_contains($raw, 'Chrome/') => 'Safari',
            default => 'Browser',
        };

        $os = match (true) {
            str_contains($raw, 'Windows') => 'Windows',
            str_contains($raw, 'Android') => 'Android',
            str_contains($raw, 'iPhone') || str_contains($raw, 'iPad') => 'iOS',
            str_contains($raw, 'Macintosh') || str_contains($raw, 'Mac OS') => 'macOS',
            str_contains($raw, 'Linux') => 'Linux',
            default => 'Lainnya',
        };

        $tipe = match (true) {
            str_contains($raw, 'Mobile') || str_contains($raw, 'Android') || str_contains($raw, 'iPhone') => 'Mobile',
            str_contains($raw, 'iPad') || str_contains($raw, 'Tablet') => 'Tablet',
            default => 'Desktop',
        };

        return [
            'browser' => $browser,
            'os' => $os,
            'tipe' => $tipe,
        ];
    }
}
