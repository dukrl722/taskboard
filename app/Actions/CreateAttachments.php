<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Issue;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class CreateAttachments
{
    /**
     * @param  list<UploadedFile>  $files
     */
    public function handle(Issue $issue, User $user, array $files): void
    {
        foreach ($files as $file) {
            $path = $file->store("attachments/{$issue->id}", Config::string('filesystems.attachments'));

            throw_if($path === false, RuntimeException::class, "Could not store the attachment {$file->getClientOriginalName()} for issue {$issue->id}.");

            DB::transaction(function () use ($issue, $user, $file, $path): void {
                $attachment = $issue->attachments()->create([
                    'user_id' => $user->id,
                    'name' => $file->getClientOriginalName(),
                    'path' => $path,
                    'mime_type' => $file->getMimeType() ?? 'application/octet-stream',
                    'size' => (int) $file->getSize(),
                ]);

                $issue->history()->create([
                    'user_id' => $user->id,
                    'field' => 'attachments',
                    'from' => null,
                    'to' => $attachment->name,
                ]);
            });
        }

        $issue->touch();
    }
}
