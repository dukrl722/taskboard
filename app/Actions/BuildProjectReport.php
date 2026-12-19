<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\ColumnCategory;
use App\Enums\ProjectTemplate;
use App\Enums\SprintStatus;
use App\Models\Column;
use App\Models\Issue;
use App\Models\IssueTransition;
use App\Models\Project;
use App\Models\Sprint;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Support\Collection;

class BuildProjectReport
{
    private const int KANBAN_DAYS = 14;

    /**
     * @return array{sprint: array{name: string, starts_on: string, ends_on: string}|null, days: list<string>, columns: list<array{id: int, name: string, category: ColumnCategory}>, burndown: array{total: int, remaining: list<int>}|null, flow: list<list<int>>, workload: list<array{name: string|null, points: list<int>, items: list<int>}>}|null
     */
    public function handle(Project $project): ?array
    {
        $now = CarbonImmutable::now();
        $sprint = $project->template === ProjectTemplate::Scrum
            ? $project->sprints()->where('status', SprintStatus::Active)->first()
            : null;

        if ($project->template === ProjectTemplate::Scrum && ! $sprint instanceof Sprint) {
            return null;
        }

        $start = $sprint instanceof Sprint ? $sprint->starts_on->startOfDay() : $now->startOfDay()->subDays(self::KANBAN_DAYS - 1);
        $end = $sprint instanceof Sprint ? $sprint->ends_on->max($start)->startOfDay() : $now->startOfDay();
        $days = collect(range(0, (int) $start->diffInDays($end)))->map(fn(int $offset): CarbonImmutable => $start->addDays($offset));
        $moments = $days->filter(fn(CarbonImmutable $day): bool => $day->lessThanOrEqualTo($now))
            ->map(fn(CarbonImmutable $day): CarbonImmutable => $day->endOfDay()->min($now))
            ->values();

        $columns = $project->columns()->get();
        $issues = ($sprint instanceof Sprint ? $sprint->issues() : $project->issues())
            ->with(['transitions', 'assignee:id,name'])
            ->get();
        $snapshots = $moments->map(fn(CarbonImmutable $moment): Collection => $issues
            ->mapWithKeys(fn(Issue $issue): array => [$issue->id => $this->columnAt($issue, $moment)])
            ->filter(fn(?int $column): bool => $column !== null));

        return [
            'sprint' => $sprint instanceof Sprint ? [
                'name' => $sprint->name,
                'starts_on' => $sprint->starts_on->toDateString(),
                'ends_on' => $sprint->ends_on->toDateString(),
            ] : null,
            'days' => array_values($days->map(fn(CarbonImmutable $day): string => $day->toDateString())->all()),
            'columns' => array_values($columns->map(fn(Column $column): array => [
                'id' => $column->id,
                'name' => $column->name,
                'category' => $column->category,
            ])->all()),
            'burndown' => $sprint instanceof Sprint ? $this->burndown($issues, $columns, $snapshots) : null,
            'flow' => array_values($snapshots->map(fn(Collection $snapshot): array => array_values($columns
                ->map(fn(Column $column): int => $snapshot->filter(fn(int $id): bool => $id === $column->id)->count())
                ->all()))->all()),
            'workload' => $this->workload($issues, $columns),
        ];
    }

    private function columnAt(Issue $issue, CarbonImmutable $moment): ?int
    {
        if ($issue->created_at?->greaterThan($moment) ?? false) {
            return null;
        }

        $first = $issue->transitions->first();

        if (! $first instanceof IssueTransition) {
            return $issue->column_id;
        }

        $last = $issue->transitions->last(fn(IssueTransition $transition): bool => $transition->created_at?->lessThanOrEqualTo($moment) ?? false);

        return $last instanceof IssueTransition ? $last->column_id : $first->from_column_id;
    }

    /**
     * @param  EloquentCollection<int, Issue>  $issues
     * @param  EloquentCollection<int, Column>  $columns
     * @param  Collection<int, Collection<int, int>>  $snapshots
     * @return array{total: int, remaining: list<int>}
     */
    private function burndown(Collection $issues, Collection $columns, Collection $snapshots): array
    {
        $done = $columns->where('category', ColumnCategory::Done)->modelKeys();
        $points = $issues->mapWithKeys(fn(Issue $issue): array => [$issue->id => $issue->points ?? 0]);

        return [
            'total' => (int) $points->sum(),
            'remaining' => array_values($snapshots->map(fn(Collection $snapshot): int => (int) $snapshot
                ->reject(fn(int $column): bool => in_array($column, $done, true))
                ->keys()
                ->sum(fn(int $issue): int => $points[$issue]))->all()),
        ];
    }

    /**
     * @param  EloquentCollection<int, Issue>  $issues
     * @param  EloquentCollection<int, Column>  $columns
     * @return list<array{name: string|null, points: list<int>, items: list<int>}>
     */
    private function workload(Collection $issues, Collection $columns): array
    {
        $categories = $columns->mapWithKeys(fn(Column $column): array => [$column->id => $column->category]);

        return array_values($issues
            ->groupBy(fn(Issue $issue): int => $issue->assignee_id ?? 0)
            ->map(function (Collection $assigned) use ($categories): array {
                $byCategory = collect(ColumnCategory::cases())->map(fn(ColumnCategory $category): Collection => $assigned
                    ->filter(fn(Issue $issue): bool => $categories[$issue->column_id] === $category));

                return [
                    'name' => $assigned->first()?->assignee?->name,
                    'points' => array_values($byCategory->map(fn(Collection $group): int => (int) $group->sum('points'))->all()),
                    'items' => array_values($byCategory->map(fn(Collection $group): int => $group->count())->all()),
                ];
            })
            ->sortBy(fn(array $person): string => $person['name'] ?? "\u{10FFFF}")
            ->all());
    }
}
