<?php

declare(strict_types = 1);

namespace App\Http\Middleware;

use App\Models\Project;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RememberRecentProject
{
    public const string SESSION_KEY = 'recent_projects';

    private const int LIMIT = 6;

    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $project = $request->route('project');

        if ($request->isMethod('GET') && $project instanceof Project) {
            /** @var list<int> $recent */
            $recent = $request->session()->get(self::SESSION_KEY, []);

            $request->session()->put(self::SESSION_KEY, array_slice(
                [$project->id, ...array_values(array_diff($recent, [$project->id]))],
                0,
                self::LIMIT,
            ));
        }

        return $next($request);
    }
}
