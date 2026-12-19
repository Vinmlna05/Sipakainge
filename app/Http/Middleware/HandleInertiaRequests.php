<?php

namespace App\Http\Middleware;

use App\Services\AgencyNotifier;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->roleEnum()->value,
                    'roleLabel' => $user->roleEnum()->shortLabel(),
                    'instansi' => $user->instansi,
                    'is_active' => (bool) $user->is_active,
                    'homeUrl' => route($user->homeRouteName(), absolute: false),
                    'email_verified_at' => $user->email_verified_at,
                    'created_at' => $user->created_at,
                    'updated_at' => $user->updated_at,
                ] : null,
            ],
            'notifications' => fn (): array => $user ? app(AgencyNotifier::class)->terbaruUntuk($user) : [],
            // Selalu ikut, agar polling parsial tidak mengulang pesan lama.
            'flash' => Inertia::always(fn (): array => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
            ]),
        ];
    }
}
