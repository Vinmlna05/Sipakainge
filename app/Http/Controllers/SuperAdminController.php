<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\Conflict;
use App\Models\LoginEvent;
use App\Models\Project;
use App\Models\RoleAudit;
use App\Models\User;
use App\Support\Instansi;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SuperAdminController extends Controller
{
    private const MAKS_CATATAN_LOGIN = 500;

    public function index(Request $request, string $section = 'ringkasan'): Response
    {
        $allowedSections = ['ringkasan', 'pengguna', 'peran', 'aktivitas'];
        if (! in_array($section, $allowedSections, true)) {
            $section = 'ringkasan';
        }

        $now = CarbonImmutable::now('Asia/Makassar');
        $since24h = $now->subHours(24);

        $users = User::query()
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->get()
            ->map(function (User $u): array {
                $roleEnum = $u->roleEnum();

                return [
                    'id' => $u->id,
                    'name' => $u->name,
                    'email' => $u->email,
                    'role' => $roleEnum->value,
                    'roleLabel' => $roleEnum->shortLabel(),
                    'instansi' => $u->instansi,
                    'isActive' => (bool) $u->is_active,
                    'lastLoginFormatted' => $u->last_login_at
                        ? $u->last_login_at->timezone('Asia/Makassar')->translatedFormat('d M Y, H:i').' WITA'
                        : 'Belum pernah login',
                ];
            })
            ->values();

        $totalUsers = $users->count();
        $activeUsers = $users->where('isActive', true)->count();
        $inactiveUsers = $totalUsers - $activeUsers;
        $activeSuperAdmins = $users
            ->where('role', UserRole::SUPER_ADMIN->value)
            ->where('isActive', true)
            ->count();

        $logins24h = LoginEvent::query()
            ->where('status', 'BERHASIL')
            ->where('created_at', '>=', $since24h)
            ->count();

        $failedLogins24h = LoginEvent::query()
            ->where('status', 'GAGAL')
            ->where('created_at', '>=', $since24h)
            ->count();

        $recentEventsRaw = LoginEvent::query()
            ->orderByDesc('created_at')
            ->limit(self::MAKS_CATATAN_LOGIN)
            ->get();

        $seenHashesPerUser = [];
        $loginEvents = $recentEventsRaw->reverse()->map(function (LoginEvent $event) use (&$seenHashesPerUser): array {
            $userKey = $event->email;
            $hash = $event->ua_hash ?? '';
            $isNewDevice = false;

            if ($hash !== '') {
                $known = $seenHashesPerUser[$userKey] ?? [];
                if (! in_array($hash, $known, true)) {
                    $isNewDevice = count($known) > 0;
                    $seenHashesPerUser[$userKey][] = $hash;
                }
            }

            return [
                'id' => $event->id,
                'email' => $event->email,
                'role' => $event->role ?? '—',
                'instansi' => $event->instansi,
                'status' => $event->status,
                'metode' => $event->metode,
                'browser' => $event->ua['browser'] ?? 'Browser',
                'os' => $event->ua['os'] ?? 'OS',
                'deviceType' => $event->ua['tipe'] ?? 'Desktop',
                'ipMasked' => $event->ip_masked ?? '0.0.xx.xx',
                'isNewDevice' => $isNewDevice,
                'timeFormatted' => $event->created_at->timezone('Asia/Makassar')->translatedFormat('d M Y, H:i').' WITA',
            ];
        })->reverse()->values();

        $roleAudits = RoleAudit::query()
            ->with(['actor:id,name', 'target:id,name,email'])
            ->orderByDesc('created_at')
            ->limit(20)
            ->get()
            ->map(fn (RoleAudit $audit): array => [
                'id' => $audit->id,
                'actorName' => $audit->actor->name ?? 'Sistem',
                'targetName' => $audit->target->name ?? 'Pengguna',
                'targetEmail' => $audit->target->email ?? '—',
                'field' => $audit->field,
                'dari' => $audit->dari ?? '—',
                'ke' => $audit->ke ?? '—',
                'timeFormatted' => $audit->created_at->timezone('Asia/Makassar')->translatedFormat('d M Y, H:i').' WITA',
            ])
            ->values();

        $roleCounts = $users->where('isActive', true)->countBy('role');
        $roles = array_map(fn (array $meta): array => [
            ...$meta,
            'activeCount' => (int) ($roleCounts[$meta['value']] ?? 0),
        ], UserRole::metadata());

        $alerts = [];
        if ($activeSuperAdmins <= 1) {
            $alerts[] = [
                'id' => 'single-super-admin',
                'severity' => 'warn',
                'title' => 'Super Admin aktif hanya tersisa satu akun',
                'detail' => 'Tambah satu lagi sebagai cadangan.',
            ];
        }
        if ($failedLogins24h > 0) {
            $alerts[] = [
                'id' => 'failed-logins',
                'severity' => 'alert',
                'title' => $failedLogins24h.' percobaan masuk gagal dalam 24 jam terakhir',
                'detail' => 'Cek email dan perangkatnya.',
            ];
        }
        if ($inactiveUsers > 0) {
            $alerts[] = [
                'id' => 'inactive-accounts',
                'severity' => 'info',
                'title' => $inactiveUsers.' akun dalam status nonaktif',
                'detail' => 'Akun ini tidak bisa masuk.',
            ];
        }

        return Inertia::render('superadmin/dashboard', [
            'today' => $now->format('Y-m-d'),
            'activeSection' => $section,
            'stats' => [
                'totalUsers' => $totalUsers,
                'activeUsers' => $activeUsers,
                'inactiveUsers' => $inactiveUsers,
                'logins24h' => $logins24h,
                'failedLogins24h' => $failedLogins24h,
                'activeSuperAdmins' => $activeSuperAdmins,
            ],
            'alerts' => $alerts,
            'bentrok' => $this->bentrok(),
            'users' => $users,
            'roles' => $roles,
            'loginEvents' => $loginEvents,
            'roleAudits' => $roleAudits,
        ]);
    }

    /**
     * Konflik yang belum selesai, hanya untuk dibaca. Nama proyek, PIC, izin, dan
     * kemajuan sengaja tidak ikut: Super Admin tidak mengoperasikan proyek.
     *
     * @return list<array<string, mixed>>
     */
    private function bentrok(): array
    {
        $pihak = fn (Project $p): array => [
            'instansi' => Instansi::label($p->instansi),
            'akun' => $p->pembuat?->name,
            'mulai' => $p->tanggal_mulai,
            'selesai' => $p->tanggal_selesai,
        ];

        return array_values(Conflict::query()
            ->with(['projectA.pembuat', 'projectB.pembuat'])
            ->where('status', '!=', 'TERSELESAIKAN')
            ->latest('detected_at')
            ->get()
            ->map(fn (Conflict $c): array => [
                'id' => $c->kode(),
                'ruasJalan' => $c->projectA->ruas_jalan,
                'tipe' => $c->tipe,
                'status' => $c->status,
                'ringkasanWaktu' => $c->ringkasan_waktu,
                'pihak' => [$pihak($c->projectA), $pihak($c->projectB)],
            ])
            ->all());
    }

    public function storeUser(Request $request): RedirectResponse
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => Str::lower(trim($request->input('email')))]);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'role' => ['required', 'string', Rule::in(array_column(UserRole::cases(), 'value'))],
            'password' => ['required', 'string', 'min:8', 'max:100'],
        ], [
            'email.unique' => 'Email tersebut sudah terdaftar.',
            'password.min' => 'Kata sandi minimal 8 karakter.',
        ]);

        $roleEnum = UserRole::from($validated['role']);
        $actor = $request->user();

        $created = User::query()->create([
            'name' => trim($validated['name']),
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => $roleEnum->value,
            'instansi' => $roleEnum->instansi(),
            'is_active' => true,
            'email_verified_at' => now(),
            'created_by' => $actor?->id,
        ]);

        RoleAudit::query()->create([
            'oleh_user_id' => $actor?->id,
            'target_user_id' => $created->id,
            'field' => 'akun_baru',
            'dari' => null,
            'ke' => $roleEnum->value,
            'created_at' => CarbonImmutable::now(),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pengguna baru berhasil ditambahkan.']);

        return back();
    }

    public function updateUser(Request $request, User $targetUser): RedirectResponse
    {
        $validated = $request->validate([
            'role' => ['required', 'string', Rule::in(array_column(UserRole::cases(), 'value'))],
            'is_active' => ['required', 'boolean'],
        ]);

        /** @var User $actor */
        $actor = $request->user();
        $nextRole = UserRole::from($validated['role']);
        $nextActive = (bool) $validated['is_active'];

        if ($targetUser->id === $actor->id) {
            if ($nextRole !== $targetUser->roleEnum() || ! $nextActive) {
                throw ValidationException::withMessages([
                    'role' => ['Super Admin tidak dapat mengubah peran atau menonaktifkan dirinya sendiri.'],
                ]);
            }
        }

        DB::transaction(fn () => $this->terapkanPeran($targetUser, $actor, $nextRole, $nextActive));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Peran dan status pengguna diperbarui.']);

        return back();
    }

    private function terapkanPeran(User $targetUser, User $actor, UserRole $nextRole, bool $nextActive): void
    {
        $activeSuperAdmins = User::jumlahSuperAdminAktif();
        $targetUser->refresh();

        $isCurrentlyActiveSuperAdmin = $targetUser->isSuperAdmin() && $targetUser->is_active;
        $willRemainActiveSuperAdmin = $nextRole === UserRole::SUPER_ADMIN && $nextActive;

        if ($isCurrentlyActiveSuperAdmin && ! $willRemainActiveSuperAdmin && $activeSuperAdmins <= 1) {
            throw ValidationException::withMessages([
                'role' => ['Sistem harus menyisakan minimal satu Super Admin aktif.'],
            ]);
        }

        $now = CarbonImmutable::now();
        $oldRole = $targetUser->role;
        $oldActive = (bool) $targetUser->is_active;

        $targetUser->forceFill([
            'role' => $nextRole->value,
            'instansi' => $nextRole->instansi(),
            'is_active' => $nextActive,
        ])->save();

        if ($oldRole !== $nextRole->value) {
            RoleAudit::query()->create([
                'oleh_user_id' => $actor->id,
                'target_user_id' => $targetUser->id,
                'field' => 'role',
                'dari' => $oldRole,
                'ke' => $nextRole->value,
                'created_at' => $now,
            ]);
        }

        if ($oldActive !== $nextActive) {
            RoleAudit::query()->create([
                'oleh_user_id' => $actor->id,
                'target_user_id' => $targetUser->id,
                'field' => 'aktif',
                'dari' => $oldActive ? 'Aktif' : 'Nonaktif',
                'ke' => $nextActive ? 'Aktif' : 'Nonaktif',
                'created_at' => $now,
            ]);
        }

        if ($oldRole !== $nextRole->value || $oldActive !== $nextActive) {
            $targetUser->keluarkanPerangkat();
        }
    }
}
