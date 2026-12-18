<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Release;
use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;

class PublishRelease
{
    public function handle(Release $release): void
    {
        if ($release->released_on instanceof CarbonImmutable) {
            throw ValidationException::withMessages(['release' => "{$release->name} is already released."]);
        }

        $release->update(['released_on' => today()]);
    }
}
