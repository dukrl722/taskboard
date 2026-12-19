<?php

declare(strict_types = 1);

namespace App\Models;

use Carbon\CarbonImmutable;
use Database\Factories\IssueTransitionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $issue_id
 * @property int|null $from_column_id
 * @property int|null $column_id
 * @property CarbonImmutable|null $created_at
 */
#[Fillable(['issue_id', 'from_column_id', 'column_id', 'created_at'])]
class IssueTransition extends Model
{
    /** @use HasFactory<IssueTransitionFactory> */
    use HasFactory;

    public const null UPDATED_AT = null;

    /**
     * @return BelongsTo<Issue, $this>
     */
    public function issue(): BelongsTo
    {
        return $this->belongsTo(Issue::class);
    }

    /**
     * @return BelongsTo<Column, $this>
     */
    public function column(): BelongsTo
    {
        return $this->belongsTo(Column::class);
    }
}
