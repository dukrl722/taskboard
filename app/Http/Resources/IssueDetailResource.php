<?php

declare(strict_types = 1);

namespace App\Http\Resources;

use App\Enums\SprintStatus;
use App\Models\Comment;
use App\Models\Issue;
use App\Models\IssueChange;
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
            'reporter_id' => $this->reporter_id,
            'due_on' => $this->due_on?->toDateString(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'subtasks' => $this->subtasks()->get()->map(fn(Subtask $subtask): array => [
                'id' => $subtask->id,
                'title' => $subtask->title,
                'done' => $subtask->done,
            ]),
            'comments' => $this->comments()->with('user')->latest('id')->get()->map(fn(Comment $comment): array => [
                'id' => $comment->id,
                'body' => $comment->body,
                'author' => $comment->user->only('id', 'name'),
                'created_at' => $comment->created_at?->toIso8601String(),
                'can_delete' => $request->user()?->can('delete', $comment) ?? false,
            ]),
            'history' => $this->history()->with('user')->latest('id')->get()->map(fn(IssueChange $change): array => [
                'id' => $change->id,
                'field' => $change->field,
                'from' => $change->from,
                'to' => $change->to,
                'author' => $change->user?->only('id', 'name'),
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
        ];
    }
}
