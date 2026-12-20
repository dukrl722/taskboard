<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Attachment;
use App\Models\User;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class DeleteAttachment
{
    public function handle(Attachment $attachment, User $user): void
    {
        DB::transaction(function () use ($attachment, $user): void {
            $attachment->issue->history()->create([
                'user_id' => $user->id,
                'field' => 'attachments',
                'from' => $attachment->name,
                'to' => null,
            ]);

            $attachment->delete();
            $attachment->issue->touch();
        });

        Storage::disk(Config::string('filesystems.attachments'))->delete($attachment->path);
    }
}
