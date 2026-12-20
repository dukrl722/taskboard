<?php

declare(strict_types = 1);

namespace App\Http\Resources;

use App\Enums\PullRequestState;
use App\Models\Issue;
use App\Models\PullRequest;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Issue
 */
class IssueResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'key' => "{$this->project->key}-{$this->number}",
            'title' => $this->title,
            'type' => $this->type,
            'priority' => $this->priority,
            'points' => $this->points,
            'labels' => $this->labels,
            'assignee_id' => $this->assignee_id,
            'column_id' => $this->column_id,
            'sprint_id' => $this->sprint_id,
            'epic_id' => $this->epic_id,
            'attachments_count' => $this->whenCounted('attachments'),
            'development' => $this->whenLoaded('pullRequests', fn(): ?array => $this->development()),
        ];
    }

    /**
     * @return array{state: PullRequestState|null, number: int|null, checks: string|null, branches: int}|null
     */
    private function development(): ?array
    {
        $pullRequest = $this->pullRequests
            ->sortBy(fn(PullRequest $pullRequest): int => match ($pullRequest->state) {
                PullRequestState::Open, PullRequestState::Draft => 0,
                PullRequestState::Merged => 1,
                PullRequestState::Declined => 2,
            })
            ->first();
        $branches = $this->relationLoaded('branches') ? $this->branches->count() : 0;

        if (! $pullRequest instanceof PullRequest && $branches === 0) {
            return null;
        }

        return [
            'state' => $pullRequest?->state,
            'number' => $pullRequest?->number,
            'checks' => $pullRequest?->checks?->value,
            'branches' => $branches,
        ];
    }
}
