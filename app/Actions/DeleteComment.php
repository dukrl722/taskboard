<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Comment;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;

class DeleteComment
{
    public function handle(Comment $comment): void
    {
        $paths = $comment->attachments()->pluck('path')->all();

        $comment->delete();

        if ($paths !== []) {
            Storage::disk(Config::string('filesystems.attachments'))->delete($paths);
        }
    }
}
