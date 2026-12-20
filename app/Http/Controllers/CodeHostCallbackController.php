<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\ConnectCodeHost;
use App\Actions\LinkRepository;
use App\CodeHosts\CodeHostException;
use App\Enums\CodeHost;
use App\Models\Project;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class CodeHostCallbackController extends Controller
{
    public function show(Request $request, CodeHost $codeHost, ConnectCodeHost $connect, LinkRepository $link): RedirectResponse
    {
        /** @var array{state: string, project_id: int, provider: string, repository: string|null}|null $pending */
        $pending = $request->session()->pull('code_host_authorization');

        abort_unless(
            is_array($pending) && $pending['provider'] === $codeHost->value && hash_equals($pending['state'], $request->string('state')->toString()),
            Response::HTTP_FORBIDDEN,
        );

        $project = Project::query()->findOrFail($pending['project_id']);
        Gate::authorize('manage', $project);
        $back = to_route('projects.integration.show', $project);

        if (! $request->filled('code')) {
            Inertia::flash('toast', ['type' => 'warning', 'message' => __(':host wasn’t connected', ['host' => $codeHost->label()])]);

            return $back;
        }

        try {
            $token = $codeHost->driver()->requestToken($request->string('code')->toString());
        } catch (RequestException|ConnectionException|CodeHostException $exception) {
            report($exception);
            Inertia::flash('toast', ['type' => 'error', 'message' => __('Couldn’t connect to :host. Try again.', ['host' => $codeHost->label()])]);

            return $back;
        }

        /** @var User $user */
        $user = $request->user();
        $connection = $connect->handle($project, $codeHost, $token, $user);
        $message = ['type' => 'success', 'message' => $connection->repositories()->exists()
            ? __('Connected to :host', ['host' => $codeHost->label()])
            : __('Connected to :host. Now link a repository.', ['host' => $codeHost->label()])];

        if ($pending['repository'] !== null) {
            try {
                $repository = $link->handle($connection, $pending['repository']);
                $message = $repository instanceof Repository
                    ? ['type' => 'success', 'message' => __('Connected to :host and linked :repository', ['host' => $codeHost->label(), 'repository' => $repository->full_name])]
                    : ['type' => 'warning', 'message' => __('Connected to :host, but :repository wasn’t found', ['host' => $codeHost->label(), 'repository' => $pending['repository']])];
            } catch (RequestException|ConnectionException|CodeHostException $exception) {
                report($exception);
                $message = ['type' => 'warning', 'message' => __('Connected to :host, but :repository couldn’t be linked', ['host' => $codeHost->label(), 'repository' => $pending['repository']])];
            }
        }

        Inertia::flash('toast', $message);

        return $back;
    }
}
