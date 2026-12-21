<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\IssueActivityType;
use App\Models\Comment;
use App\Models\Issue;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class CreateComment
{
    public function __construct(
        private readonly NotifyIssueActivity $notify,
        private readonly StoreIssueImages $storeIssueImages,
    ) {}

    /**
     * @param  list<UploadedFile>  $images
     */
    public function handle(Issue $issue, User $author, string $body, array $images = []): Comment
    {
        $comment = $issue->comments()->create(['user_id' => $author->id, 'body' => $body]);

        $this->storeIssueImages->handle($issue, $author, $images, ['comment_id' => $comment->id]);

        $excerpt = Str::limit($body, 160);
        $mentioned = $this->mentioned($issue->project, $body);

        $this->notify->handle($issue, $author, IssueActivityType::Mentioned, $mentioned, $excerpt);

        $this->notify->handle(
            $issue,
            $author,
            IssueActivityType::Commented,
            collect([$issue->assignee, $issue->reporter])->reject(fn(?User $user): bool => $user instanceof User && $mentioned->contains('id', $user->id)),
            $excerpt,
        );

        return $comment;
    }

    /**
     * @return Collection<int, User>
     */
    private function mentioned(Project $project, string $body): Collection
    {
        if (! str_contains($body, '@')) {
            return collect();
        }

        $found = collect();

        $people = User::query()->canView($project)->get()->sortByDesc(fn(User $user): int => mb_strlen($user->name));

        foreach ($people as $user) {
            $pattern = '/(?<![\p{L}\p{N}_@])@'.preg_quote($user->name, '/').'(?![\p{L}\p{N}_])/u';

            if (preg_match($pattern, $body) === 1) {
                $found->push($user);
                $body = (string) preg_replace($pattern, '', $body);
            }
        }

        return $found;
    }
}
