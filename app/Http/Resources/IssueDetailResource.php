<?php

declare(strict_types = 1);

namespace App\Http\Resources;

use App\Enums\SprintStatus;
use App\Models\Attachment;
use App\Models\Branch;
use App\Models\CodeHostConnection;
use App\Models\Comment;
use App\Models\Issue;
use App\Models\IssueChange;
use App\Models\PullRequest;
use App\Models\Release;
use App\Models\Sprint;
use App\Models\Subtask;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Issue
 */
class IssueDetailResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            ...IssueResource::make($this->resource)->toArray($request),
            'description' => $this->description,
            'description_images' => $this->descriptionImages()->with('user')->oldest('id')->get()->map($this->attachment(...)),
            'reporter_id' => $this->reporter_id,
            'due_on' => $this->due_on?->toDateString(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'subtasks' => $this->subtasks()->get()->map(fn(Subtask $subtask): array => [
                'id' => $subtask->id,
                'title' => $subtask->title,
                'done' => $subtask->done,
            ]),
            'comments' => $this->comments()->with(['user', 'attachments.user'])->latest('id')->get()->map(fn(Comment $comment): array => [
                'id' => $comment->id,
                'body' => $comment->body,
                'images' => $comment->attachments->map($this->attachment(...))->values(),
                'author' => $comment->user->only('id', 'name', 'avatar_url'),
                'created_at' => $comment->created_at?->toIso8601String(),
                'can_delete' => $request->user()?->can('delete', $comment) ?? false,
            ]),
            'attachments' => $this->standaloneAttachments()->with('user')->latest('id')->get()->map($this->attachment(...)),
            'history' => $this->history()->with('user')->latest('id')->get()->map(fn(IssueChange $change): array => [
                'id' => $change->id,
                'field' => $change->field,
                'from' => $change->from,
                'to' => $change->to,
                'author' => $change->user?->only('id', 'name', 'avatar_url'),
                'created_at' => $change->created_at?->toIso8601String(),
            ]),
            'releases' => $this->releases()->get()->map(fn(Release $release): array => $release->only('id', 'name')),
            'release_options' => $this->project->releases()
                ->where(fn(Builder $query): Builder => $query
                    ->whereNull('released_on')
                    ->orWhereHas('issues', fn(Builder $issues): Builder => $issues->whereKey($this->id)))
                ->oldest('name')
                ->get()
                ->map(fn(Release $release): array => $release->only('id', 'name')),
            'sprints' => $this->project->sprints()
                ->where(fn(Builder $query): Builder => $query
                    ->whereNot('status', SprintStatus::Closed)
                    ->orWhere('id', $this->sprint_id))
                ->get()
                ->map(fn(Sprint $sprint): array => $sprint->only('id', 'name', 'status')),
            'development' => $this->development(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function attachment(Attachment $attachment): array
    {
        return [
            'id' => $attachment->id,
            'name' => $attachment->name,
            'mime_type' => $attachment->mime_type,
            'size' => $attachment->size,
            'url' => route('projects.issues.attachments.show', [$this->project_id, $this->id, $attachment->id]),
            'author' => $attachment->user?->only('id', 'name', 'avatar_url'),
            'created_at' => $attachment->created_at?->toIso8601String(),
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function development(): ?array
    {
        $connection = $this->project->codeHost;

        if (! $connection instanceof CodeHostConnection) {
            return null;
        }

        $driver = $connection->provider->driver();

        return [
            'provider' => $connection->provider,
            'repositories' => $connection->repositories()->pluck('full_name'),
            'pull_requests' => $this->pullRequests()->with('repository')->latest('updated_at')->get()->map(fn(PullRequest $pullRequest): array => [
                'id' => $pullRequest->id,
                'number' => $pullRequest->number,
                'title' => $pullRequest->title,
                'state' => $pullRequest->state,
                'checks' => $pullRequest->checks,
                'review' => $pullRequest->review,
                'author' => $pullRequest->author,
                'source_branch' => $pullRequest->source_branch,
                'target_branch' => $pullRequest->target_branch,
                'repository' => $pullRequest->repository->full_name,
                'url' => $pullRequest->url,
                'updated_at' => $pullRequest->updated_at?->toIso8601String(),
            ]),
            'branches' => $this->branches()->with('repository')->latest('last_commit_at')->get()->map(fn(Branch $branch): array => [
                'id' => $branch->id,
                'name' => $branch->name,
                'repository' => $branch->repository->full_name,
                'commits' => $branch->commits_count,
                'last_commit_at' => $branch->last_commit_at?->toIso8601String(),
                'new_pull_request_url' => $driver->newPullRequestUrl($branch->repository, $branch->name),
            ]),
        ];
    }
}
