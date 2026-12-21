<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\CreateProject;
use App\Actions\StartCodeHostAuthorization;
use App\Enums\CodeHost;
use App\Enums\ColumnCategory;
use App\Enums\ProjectAccess;
use App\Enums\ProjectManagement;
use App\Enums\ProjectRole;
use App\Enums\ProjectTemplate;
use App\Http\Requests\StoreProjectRequest;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\Sprint;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class ProjectController extends Controller
{
    private const int PER_PAGE = 10;

    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        $search = $request->string('search')->trim()->toString();

        $projects = Project::query()
            ->visibleTo($user)
            ->matching($search)
            ->addSelect(['member_role' => ProjectMember::query()
                ->select('role')
                ->whereColumn('project_id', 'projects.id')
                ->where('user_id', $user->id)])
            ->with([
                'lead:id,name,avatar_path',
                'activeSprint' => fn(HasOne $query): HasOne => $query
                    ->withSum('issues as points', 'points')
                    ->withSum(['issues as done_points' => fn(Builder $query): Builder => $query->whereRelation('column', 'category', ColumnCategory::Done)], 'points'),
            ])
            ->withExists(['starredBy as starred' => fn(Builder $query): Builder => $query->whereKey($user->id)])
            ->withCount(['issues as open' => fn(Builder $query): Builder => $query->whereRelation('column', 'category', '!=', ColumnCategory::Done)])
            ->orderByDesc('starred')
            ->orderBy('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString()
            ->through(fn(Project $project): array => [
                'id' => $project->id,
                'name' => $project->name,
                'key' => $project->key,
                'description' => $project->description,
                'color' => $project->color,
                'lead' => $project->lead?->only('id', 'name', 'avatar_url'),
                'starred' => (bool) $project->getAttribute('starred'),
                'role' => $user->isAdmin()
                    ? ProjectRole::Admin
                    : (ProjectRole::tryFrom((string) $project->getAttribute('member_role')) ?? $project->access->defaultRole()),
                'open' => (int) $project->getAttribute('open'),
                'sprint' => $project->activeSprint instanceof Sprint ? [
                    'name' => $project->activeSprint->name,
                    'points' => (int) $project->activeSprint->getAttribute('points'),
                    'done' => (int) $project->activeSprint->getAttribute('done_points'),
                ] : null,
            ]);

        return Inertia::render('projects/index', [
            'projects' => $projects,
            'search' => $search,
            'hasProjects' => $search === '' ? $projects->total() > 0 : Project::query()->visibleTo($user)->exists(),
            'canCreate' => $user->can('create', Project::class),
        ]);
    }

    public function create(Request $request): Response
    {
        return Inertia::render('projects/create', [
            'users' => User::query()->orderBy('name')->get(['id', 'name']),
            'currentUserId' => $request->user()?->id,
            'managements' => $this->options(ProjectManagement::cases()),
            'accesses' => $this->options(ProjectAccess::cases()),
            'templates' => $this->options(ProjectTemplate::cases()),
            'codeHosts' => array_map(fn(CodeHost $codeHost): array => [
                'value' => $codeHost->value,
                'label' => $codeHost->label(),
                'server' => $codeHost->server(),
                'configured' => $codeHost->isConfigured(),
            ], CodeHost::cases()),
        ]);
    }

    public function store(StoreProjectRequest $request, CreateProject $createProject, StartCodeHostAuthorization $start): RedirectResponse|HttpResponse
    {
        $project = $createProject->handle($request->toData());
        $codeHost = $request->enum('code_host', CodeHost::class);

        if ($codeHost instanceof CodeHost) {
            return Inertia::location($start->handle($project, $codeHost, $request->filled('repository') ? $request->string('repository')->toString() : null));
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':name created', ['name' => $project->name])]);

        return $project->template === ProjectTemplate::Scrum
            ? to_route('projects.backlog.show', $project)
            : to_route('projects.board.show', $project);
    }

    /**
     * @param  list<ProjectManagement|ProjectAccess|ProjectTemplate>  $cases
     * @return list<array{value: string, label: string, description: string}>
     */
    private function options(array $cases): array
    {
        return array_map(fn(ProjectManagement|ProjectAccess|ProjectTemplate $case): array => [
            'value' => $case->value,
            'label' => $case->label(),
            'description' => $case->description(),
        ], $cases);
    }
}
