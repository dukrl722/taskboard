<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\PublishRelease;
use App\Models\Project;
use App\Models\Release;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class ReleasePublicationController extends Controller
{
    public function store(Project $project, Release $release, PublishRelease $publishRelease): RedirectResponse
    {
        $publishRelease->handle($release);

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':name released', ['name' => $release->name])]);

        return back();
    }
}
