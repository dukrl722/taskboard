<?php

declare(strict_types = 1);

namespace App\Models;

use App\Enums\CheckStatus;
use App\Enums\PullRequestState;
use App\Enums\ReviewStatus;
use Carbon\CarbonImmutable;
use Database\Factories\PullRequestFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * @property int $id
 * @property int $repository_id
 * @property int $number
 * @property string $title
 * @property string $source_branch
 * @property string $target_branch
 * @property PullRequestState $state
 * @property CheckStatus|null $checks
 * @property ReviewStatus|null $review
 * @property string $author
 * @property string $url
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['repository_id', 'number', 'title', 'source_branch', 'target_branch', 'state', 'checks', 'review', 'author', 'url'])]
class PullRequest extends Model
{
    /** @use HasFactory<PullRequestFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<Repository, $this>
     */
    public function repository(): BelongsTo
    {
        return $this->belongsTo(Repository::class);
    }

    /**
     * @return BelongsToMany<Issue, $this>
     */
    public function issues(): BelongsToMany
    {
        return $this->belongsToMany(Issue::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'state' => PullRequestState::class,
            'checks' => CheckStatus::class,
            'review' => ReviewStatus::class,
        ];
    }
}
