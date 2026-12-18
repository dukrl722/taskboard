<?php

declare(strict_types = 1);

namespace App\Actions;

use App\CodeHosts\BranchDeleted;
use App\CodeHosts\BranchPushed;
use App\CodeHosts\ChecksChanged;
use App\CodeHosts\PullRequestChanged;
use App\CodeHosts\PullRequestReviewed;
use App\Enums\PullRequestState;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\Repository;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class RecordRepositoryEvents
{
    public function __construct(private readonly MoveIssue $moveIssue) {}

    /**
     * @param  list<BranchPushed|BranchDeleted|PullRequestChanged|PullRequestReviewed|ChecksChanged>  $events
     */
    public function handle(Repository $repository, array $events): void
    {
        DB::transaction(function () use ($repository, $events): void {
            foreach ($events as $event) {
                match (true) {
                    $event instanceof BranchPushed => $this->push($repository, $event),
                    $event instanceof BranchDeleted => $repository->branches()->where('name', $event->branch)->delete(),
                    $event instanceof PullRequestChanged => $this->pullRequest($repository, $event),
                    $event instanceof PullRequestReviewed => $repository->pullRequests()->where('number', $event->number)->update(['review' => $event->review]),
                    $event instanceof ChecksChanged => $repository->pullRequests()
                        ->where('source_branch', $event->branch)
                        ->whereIn('state', [PullRequestState::Open, PullRequestState::Draft])
                        ->update(['checks' => $event->status]),
                };
            }
        });
    }

    private function push(Repository $repository, BranchPushed $event): void
    {
        $branch = $repository->branches()->firstOrNew(['name' => $event->branch]);
        $branch->commits_count += $event->commits;
        $branch->last_commit_at = $event->at;
        $branch->save();

        $branch->issues()->syncWithoutDetaching($this->issues($repository, [$event->branch, ...$event->messages])->modelKeys());
    }

    private function pullRequest(Repository $repository, PullRequestChanged $event): void
    {
        $pullRequest = $repository->pullRequests()->firstOrNew(['number' => $event->number]);
        $previous = $pullRequest->exists ? $pullRequest->state : null;

        $pullRequest->fill([
            'title' => $event->title,
            'source_branch' => $event->sourceBranch,
            'target_branch' => $event->targetBranch,
            'state' => $event->state,
            'url' => $event->url,
        ]);
        $pullRequest->author ??= $event->author;
        $pullRequest->save();

        $branchIssues = $repository->branches()->where('name', $event->sourceBranch)->first()?->issues()->pluck('issues.id') ?? collect();
        $issues = $this->issues($repository, [$event->title, $event->sourceBranch])->modelKeys();
        $pullRequest->issues()->sync([...$issues, ...$branchIssues->all()]);

        $connection = $repository->connection;
        $opened = $event->state === PullRequestState::Open && ($previous === null || $previous === PullRequestState::Draft);
        $merged = $event->state === PullRequestState::Merged && $previous !== PullRequestState::Merged;
        $column = match (true) {
            $opened => $connection->openedColumn,
            $merged => $connection->mergedColumn,
            default => null,
        };

        if ($column instanceof Column) {
            $pullRequest->issues()->where('column_id', '!=', $column->id)->get()
                ->each(fn(Issue $issue) => $this->moveIssue->handle($issue, $column, null));
        }
    }

    /**
     * @param  list<string>  $texts
     * @return Collection<int, Issue>
     */
    private function issues(Repository $repository, array $texts): Collection
    {
        /** @var Project $project */
        $project = $repository->connection->project;
        $pattern = '/(?<![A-Za-z0-9])'.preg_quote($project->key, '/').'-(\d+)(?!\d)/i';
        $numbers = [];

        foreach ($texts as $text) {
            preg_match_all($pattern, $text, $matches);
            array_push($numbers, ...array_map(intval(...), $matches[1]));
        }

        if ($numbers === []) {
            return new Collection();
        }

        return $project->issues()->whereIn('number', array_unique($numbers))->get();
    }
}
