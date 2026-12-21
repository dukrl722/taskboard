<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Issue;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use RuntimeException;

class StoreIssueImages
{
    /**
     * @param  list<UploadedFile>  $images
     * @param  array{comment_id?: int, in_description?: bool}  $placement
     */
    public function handle(Issue $issue, User $user, array $images, array $placement): void
    {
        foreach ($images as $image) {
            $path = $image->store("attachments/{$issue->id}", Config::string('filesystems.attachments'));

            throw_if($path === false, RuntimeException::class, "Could not store the image {$image->getClientOriginalName()} for issue {$issue->id}.");

            $issue->attachments()->create([
                ...$placement,
                'user_id' => $user->id,
                'name' => $image->getClientOriginalName(),
                'path' => $path,
                'mime_type' => $image->getMimeType() ?? 'application/octet-stream',
                'size' => (int) $image->getSize(),
            ]);
        }
    }
}
