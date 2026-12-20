<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\ColumnCategory;
use App\Enums\ProjectAccess;
use App\Enums\ProjectManagement;
use App\Enums\ProjectRole;
use App\Enums\ProjectTemplate;
use App\Enums\SprintStatus;
use App\Enums\UserRole;
use App\Models\Project;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class CreateProject
{
    /** @var list<array{string, int, ColumnCategory}> */
    private const array COLUMNS = [
        ['To Do', 0, ColumnCategory::ToDo],
        ['In Progress', 3, ColumnCategory::InProgress],
        ['In Review', 2, ColumnCategory::InProgress],
        ['Change Request', 0, ColumnCategory::InProgress],
        ['QA', 2, ColumnCategory::InProgress],
        ['Done', 0, ColumnCategory::Done],
    ];

    private const array COLORS = ['#3566c8', '#0b7fb3', '#2f7d46', '#c23d68', '#b7791f', '#8e3fa6', '#1f7a7a', '#4b4fd6'];

    /**
     * @param  array{name: string, key: string, management: ProjectManagement, access: ProjectAccess, template: ProjectTemplate, lead_id: int|null}  $attributes
     */
    public function handle(array $attributes): Project
    {
        return DB::transaction(function () use ($attributes): Project {
            $project = Project::query()->create([
                ...$attributes,
                'color' => self::COLORS[Project::query()->count() % count(self::COLORS)],
            ]);

            foreach (self::COLUMNS as $index => [$name, $wipLimit, $category]) {
                $project->columns()->create([
                    'name' => __($name),
                    'wip_limit' => $wipLimit,
                    'category' => $category,
                    'position' => $index + 1,
                ]);
            }

            if (User::query()->whereKey($project->lead_id)->where('role', UserRole::Member)->exists()) {
                $project->memberships()->create(['user_id' => $project->lead_id, 'role' => ProjectRole::Admin]);
            }

            if ($project->template === ProjectTemplate::Scrum) {
                $project->sprints()->create([
                    'name' => "{$project->key} Sprint 1",
                    'starts_on' => CarbonImmutable::today(),
                    'ends_on' => CarbonImmutable::today()->addDays(11),
                    'status' => SprintStatus::Future,
                ]);
            }

            return $project;
        });
    }
}
