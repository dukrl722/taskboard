<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Issue;
use App\Models\Project;
use Illuminate\Support\Str;

class FindIssueByKey
{
    public function handle(Project $project, string $key): ?Issue
    {
        if (! Str::startsWith($key, $project->key.'-')) {
            return null;
        }

        $number = Str::after($key, $project->key.'-');

        if (! ctype_digit($number)) {
            return null;
        }

        return $project->issues()->where('number', (int) $number)->first();
    }
}
