<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\IssuePriority;
use App\Enums\IssueType;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Sprint;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class UpdateIssue
{
    public function __construct(private readonly MoveIssue $moveIssue) {}

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function handle(Issue $issue, User $user, array $attributes): void
    {
        DB::transaction(function () use ($issue, $user, $attributes): void {
            foreach ($attributes as $field => $value) {
                $before = $this->display($field, $issue->getAttribute($field));
                $after = $this->display($field, $value);

                if ($before === $after) {
                    continue;
                }

                if ($field === 'column_id') {
                    $this->moveIssue->handle($issue, $issue->project->columns()->findOrFail((int) $value), null);
                } else {
                    $issue->update([$field => $value]);
                }

                $issue->history()->create([
                    'user_id' => $user->id,
                    'field' => $field,
                    'from' => $field === 'description' ? null : $before,
                    'to' => $field === 'description' ? null : $after,
                ]);
            }
        });
    }

    private function display(string $field, mixed $value): ?string
    {
        return match (true) {
            $value === null, $value === '', $value === [] => null,
            $field === 'column_id' => Column::query()->whereKey($value)->value('name'),
            $field === 'sprint_id' => Sprint::query()->whereKey($value)->value('name'),
            in_array($field, ['assignee_id', 'reporter_id'], true) => User::query()->whereKey($value)->value('name'),
            $field === 'priority' => ($value instanceof IssuePriority ? $value : IssuePriority::from((int) $value))->label(),
            $field === 'type' => ($value instanceof IssueType ? $value : IssueType::from((string) $value))->label(),
            $field === 'due_on' => CarbonImmutable::parse($value)->format('M j, Y'),
            $field === 'labels' => implode(', ', (array) $value),
            is_scalar($value) => (string) $value,
            default => null,
        };
    }
}
