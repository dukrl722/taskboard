<?php

declare(strict_types = 1);

namespace App\Models;

use App\Enums\CodeHost;
use Carbon\CarbonImmutable;
use Database\Factories\CodeHostConnectionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $project_id
 * @property int|null $user_id
 * @property CodeHost $provider
 * @property string $account
 * @property string $access_token
 * @property string|null $refresh_token
 * @property CarbonImmutable|null $token_expires_at
 * @property int|null $opened_column_id
 * @property int|null $merged_column_id
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['project_id', 'user_id', 'provider', 'account', 'access_token', 'refresh_token', 'token_expires_at', 'opened_column_id', 'merged_column_id'])]
#[Hidden(['access_token', 'refresh_token'])]
class CodeHostConnection extends Model
{
    /** @use HasFactory<CodeHostConnectionFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return HasMany<Repository, $this>
     */
    public function repositories(): HasMany
    {
        return $this->hasMany(Repository::class)->orderBy('full_name');
    }

    /**
     * @return BelongsTo<Column, $this>
     */
    public function openedColumn(): BelongsTo
    {
        return $this->belongsTo(Column::class, 'opened_column_id');
    }

    /**
     * @return BelongsTo<Column, $this>
     */
    public function mergedColumn(): BelongsTo
    {
        return $this->belongsTo(Column::class, 'merged_column_id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'provider' => CodeHost::class,
            'access_token' => 'encrypted',
            'refresh_token' => 'encrypted',
            'token_expires_at' => 'immutable_datetime',
        ];
    }
}
