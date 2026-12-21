<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class UserAvatarController extends Controller
{
    public function __invoke(User $user): StreamedResponse
    {
        $disk = Storage::disk(Config::string('filesystems.attachments'));

        abort_if($user->avatar_path === null || ! $disk->exists($user->avatar_path), Response::HTTP_NOT_FOUND);

        return $disk->response($user->avatar_path, null, [
            'Cache-Control' => 'private, max-age=31536000, immutable',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Security-Policy' => 'sandbox',
        ]);
    }
}
