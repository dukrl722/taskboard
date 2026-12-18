<?php

declare(strict_types = 1);

namespace App\Models;

use Carbon\CarbonImmutable;
use Database\Factories\IssueChangeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $issue_id
 * @property int|null $user_id
 * @property string $field
 * @property string|null $from
 * @property string|null $to
 * @property CarbonImmutable|null $created_at
 */
#[Fillable(['issue_id', 'user_id', 'field', 'from', 'to'])]
class IssueChange extends Model
{
    /** @use HasFactory<IssueChangeFactory> */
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
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
