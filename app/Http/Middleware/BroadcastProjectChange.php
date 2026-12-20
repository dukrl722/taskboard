<?php

declare(strict_types = 1);

namespace App\Http\Middleware;

use App\Events\ProjectBoardChanged;
use App\Models\Project;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class BroadcastProjectChange
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        $project = $request->route('project');

        if ($project instanceof Project && ! $request->isMethodSafe() && ! $response->isClientError() && ! $response->isServerError() && ! $request->session()->has('errors')) {
            broadcast(new ProjectBoardChanged($project))->toOthers();
        }

        return $response;
    }
}
