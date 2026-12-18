<?php

declare(strict_types = 1);

namespace App\Models;

use App\Enums\ColumnCategory;
use App\Enums\ReleaseStatus;
use Carbon\CarbonImmutable;
use Database\Factories\ReleaseFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * @property int $id
 * @property int $project_id
 * @property string $name
 * @property string|null $description
 * @property CarbonImmutable|null $due_on
 * @property CarbonImmutable|null $released_on
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['project_id', 'name', 'description', 'due_on', 'released_on'])]
class Release extends Model
{
    /** @use HasFactory<ReleaseFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return BelongsToMany<Issue, $this>
     */
    public function issues(): BelongsToMany
    {
        return $this->belongsToMany(Issue::class);
    }

    public function status(): ReleaseStatus
    {
        if ($this->released_on instanceof CarbonImmutable) {
            return ReleaseStatus::Released;
        }

        $started = $this->issues->contains(fn(Issue $issue): bool => $issue->column->category !== ColumnCategory::ToDo);

        return $started ? ReleaseStatus::InProgress : ReleaseStatus::Planned;
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'due_on' => 'date',
            'released_on' => 'date',
        ];
    }
}
