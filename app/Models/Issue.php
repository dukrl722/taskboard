<?php

declare(strict_types = 1);

namespace App\Models;

use App\Enums\IssuePriority;
use App\Enums\IssueType;
use Database\Factories\IssueFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $project_id
 * @property int $column_id
 * @property int|null $sprint_id
 * @property int $number
 * @property string $title
 * @property string|null $description
 * @property IssueType $type
 * @property IssuePriority $priority
 * @property int|null $points
 * @property list<string> $labels
 * @property int|null $assignee_id
 * @property int|null $reporter_id
 * @property int $position
 * @property int $rank
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['project_id', 'column_id', 'sprint_id', 'number', 'title', 'description', 'type', 'priority', 'points', 'labels', 'assignee_id', 'reporter_id', 'position', 'rank'])]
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
        ];
    }
}
