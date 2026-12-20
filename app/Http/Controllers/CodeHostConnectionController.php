<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\DisconnectCodeHost;
use App\Http\Requests\UpdateCodeHostConnectionRequest;
use App\Models\CodeHostConnection;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class CodeHostConnectionController extends Controller
{
    public function update(UpdateCodeHostConnectionRequest $request, Project $project): RedirectResponse
    {
        $this->connection($project)->update($request->toData());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Automation updated')]);

        return back();
    }

    public function destroy(Project $project, DisconnectCodeHost $disconnect): RedirectResponse
    {
        $connection = $this->connection($project);
        $disconnect->handle($connection);

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':host disconnected', ['host' => $connection->provider->label()])]);

        return back();
    }

    private function connection(Project $project): CodeHostConnection
    {
        return $project->codeHost()->firstOrFail();
    }
}
