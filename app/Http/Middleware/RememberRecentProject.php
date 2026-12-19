<?php

declare(strict_types = 1);

namespace App\Http\Middleware;

use App\Models\Project;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RememberRecentProject
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $project = $request->route('project');
        $user = $request->user();

        if ($request->isMethod('GET') && $project instanceof Project && $user instanceof User) {
            $user->visitedProjects()->syncWithoutDetaching([$project->id => ['visited_at' => now()]]);
        }

        return $next($request);
    }
}
