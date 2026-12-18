<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\CodeHost;
use App\Models\Project;
use Illuminate\Support\Str;

class StartCodeHostAuthorization
{
    public function handle(Project $project, CodeHost $codeHost, ?string $repository): string
    {
        $state = Str::random(40);

        session()->put('code_host_authorization', [
            'state' => $state,
            'project_id' => $project->id,
            'provider' => $codeHost->value,
            'repository' => $repository,
        ]);

        return $codeHost->driver()->authorizationUrl($state);
    }
}
