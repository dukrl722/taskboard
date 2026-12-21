<?php

declare(strict_types = 1);

namespace App\Models;

use App\Enums\IssuePriority;
use App\Enums\IssueType;
use Carbon\CarbonImmutable;
use Database\Factories\IssueFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $project_id
 * @property int $column_id
 * @property int|null $sprint_id
 * @property int|null $epic_id
 * @property int $number
 * @property string $title
 * @property string|null $description
 * @property IssueType $type
 * @property IssuePriority $priority
 * @property int|null $points
 * @property CarbonImmutable|null $due_on
 * @property list<string> $labels
 * @property int|null $assignee_id
 * @property int|null $reporter_id
 * @property int $position
 * @property int $rank
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['project_id', 'column_id', 'sprint_id', 'epic_id', 'number', 'title', 'description', 'type', 'priority', 'points', 'due_on', 'labels', 'assignee_id', 'reporter_id', 'position', 'rank'])]
class Issue extends Model
{
    /** @use HasFactory<IssueFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return BelongsTo<Column, $this>
     */
    public function column(): BelongsTo
    {
        return $this->belongsTo(Column::class);
    }

    /**
     * @return BelongsTo<Sprint, $this>
     */
    public function sprint(): BelongsTo
    {
        return $this->belongsTo(Sprint::class);
    }

    /**
     * @return BelongsTo<Epic, $this>
     */
    public function epic(): BelongsTo
    {
        return $this->belongsTo(Epic::class);
    }

    /**
     * @return BelongsToMany<Release, $this>
     */
    public function releases(): BelongsToMany
    {
        return $this->belongsToMany(Release::class)->oldest('name');
    }

    /**
     * @return BelongsToMany<Branch, $this>
     */
    public function branches(): BelongsToMany
    {
        return $this->belongsToMany(Branch::class);
    }

    /**
     * @return BelongsToMany<PullRequest, $this>
     */
    public function pullRequests(): BelongsToMany
    {
        return $this->belongsToMany(PullRequest::class);
    }

    /**
     * @return HasMany<Subtask, $this>
     */
    public function subtasks(): HasMany
    {
        return $this->hasMany(Subtask::class)->orderBy('position');
    }

    /**
     * @return HasMany<Comment, $this>
     */
    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    /**
     * @return HasMany<Attachment, $this>
     */
    public function attachments(): HasMany
    {
        return $this->hasMany(Attachment::class);
    }

    /**
     * @return HasMany<Attachment, $this>
     */
    public function standaloneAttachments(): HasMany
    {
        return $this->hasMany(Attachment::class)->standalone();
    }

    /**
     * @return HasMany<Attachment, $this>
     */
    public function descriptionImages(): HasMany
    {
        return $this->hasMany(Attachment::class)->where('in_description', true);
    }

    /**
     * @return HasMany<IssueChange, $this>
     */
    public function history(): HasMany
    {
        return $this->hasMany(IssueChange::class);
    }

    /**
     * @return HasMany<IssueTransition, $this>
     */
    public function transitions(): HasMany
    {
        return $this->hasMany(IssueTransition::class)->oldest()->orderBy('id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reporter_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assignee_id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => IssueType::class,
            'priority' => IssuePriority::class,
            'labels' => 'array',
            'due_on' => 'date',
        ];
    }
}
