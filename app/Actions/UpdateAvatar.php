<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class UpdateAvatar
{
    public function handle(User $user, ?UploadedFile $image): void
    {
        $disk = Storage::disk(Config::string('filesystems.attachments'));
        $previous = $user->avatar_path;
        $path = null;

        if ($image instanceof UploadedFile) {
            $path = $image->store("avatars/{$user->id}", Config::string('filesystems.attachments'));

            throw_if($path === false, RuntimeException::class, "Could not store the avatar of user {$user->id}.");
        }

        $user->forceFill(['avatar_path' => $path])->save();

        if ($previous !== null) {
            $disk->delete($previous);
        }
    }
}
