<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\LinkRepository;
use App\Actions\UnlinkRepository;
use App\CodeHosts\CodeHostException;
use App\Http\Requests\StoreRepositoryRequest;
use App\Models\Project;
use App\Models\Repository;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class RepositoryController extends Controller
{
    public function store(StoreRepositoryRequest $request, Project $project, LinkRepository $link): RedirectResponse
    {
        $connection = $project->codeHost()->firstOrFail();
        $fullName = $request->string('repository')->toString();

        try {
            $repository = $link->handle($connection, $fullName);
        } catch (RequestException|ConnectionException|CodeHostException $exception) {
            report($exception);

            throw ValidationException::withMessages(['repository' => __(':repository couldn’t be linked. Check that you can manage its webhooks.', ['repository' => $fullName])]);
        }

        if (! $repository instanceof Repository) {
            throw ValidationException::withMessages(['repository' => __(':repository wasn’t found on :host.', ['repository' => $fullName, 'host' => $connection->provider->label()])]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':repository linked', ['repository' => $repository->full_name])]);

        return back();
    }

    public function destroy(Project $project, Repository $repository, UnlinkRepository $unlink): RedirectResponse
    {
        $unlink->handle($repository);

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':repository unlinked', ['repository' => $repository->full_name])]);

        return back();
    }
}
