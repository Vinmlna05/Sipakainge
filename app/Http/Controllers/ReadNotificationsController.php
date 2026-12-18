<?php

namespace App\Http\Controllers;

use App\Services\AgencyNotifier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ReadNotificationsController extends Controller
{
    public function __invoke(Request $request, AgencyNotifier $notifier): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 403);

        $notifier->tandaiTerbaca($user);

        return back();
    }
}
