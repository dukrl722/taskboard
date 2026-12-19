<?php

declare(strict_types = 1);

namespace App\Http\Middleware;

use App\Actions\ListSidebarProjects;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Middleware;
use Override;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    #[Override]
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'sidebar' => fn(): ?array => $this->sidebar($request),
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function sidebar(Request $request): ?array
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return null;
        }

        /** @var list<int> $recent */
        $recent = $request->session()->get(RememberRecentProject::SESSION_KEY, []);
        $project = $request->route('project');

        return [
            ...resolve(ListSidebarProjects::class)->handle($user, $recent),
            'project' => $project instanceof Project ? [
                ...$project->only('id', 'name', 'key', 'color', 'template'),
                'can' => ['manage' => $user->can('manage', $project)],
            ] : null,
        ];
    }
}
