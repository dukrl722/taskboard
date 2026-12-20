<?php

declare(strict_types = 1);

namespace App\Http\Middleware;

use App\Actions\ListSidebarProjects;
use App\Enums\Locale;
use App\Http\Resources\NotificationResource;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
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
            'locale' => app()->getLocale(),
            'locales' => fn(): array => array_map(fn(Locale $locale): array => ['value' => $locale->value, 'label' => $locale->label()], Locale::cases()),
            'translations' => $this->translations(...),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'sidebar' => fn(): ?array => $this->sidebar($request),
            'unreadNotifications' => fn(): int => $request->user()?->unreadNotifications()->count() ?? 0,
            'notifications' => Inertia::optional(fn(): array => NotificationResource::collection(
                $request->user()?->notifications()->latest()->limit(30)->get() ?? collect(),
            )->resolve($request)),
        ];
    }

    /**
     * @return array<string, string>
     */
    private function translations(): array
    {
        $path = lang_path(app()->getLocale().'.json');

        if (! is_file($path)) {
            return [];
        }

        return Cache::rememberForever('translations.'.app()->getLocale().'.'.filemtime($path), fn(): array => (array) json_decode((string) file_get_contents($path), true, flags: JSON_THROW_ON_ERROR));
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

        $project = $request->route('project');

        return [
            ...resolve(ListSidebarProjects::class)->handle($user),
            'current' => $project instanceof Project ? $project->id : null,
        ];
    }
}
