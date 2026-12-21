<?php

declare(strict_types = 1);

namespace App\Http\Controllers\Settings;

use App\Actions\UpdateAvatar;
use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\AvatarUpdateRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class AvatarController extends Controller
{
    public function update(AvatarUpdateRequest $request, UpdateAvatar $updateAvatar): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $avatar = $request->file('avatar');

        abort_unless($avatar instanceof UploadedFile, Response::HTTP_UNPROCESSABLE_ENTITY);

        $updateAvatar->handle($user, $avatar);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Photo updated.')]);

        return to_route('profile.edit');
    }

    public function destroy(Request $request, UpdateAvatar $updateAvatar): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $updateAvatar->handle($user, null);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Photo removed.')]);

        return to_route('profile.edit');
    }
}
