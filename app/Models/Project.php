<?php

declare(strict_types = 1);

namespace App\Models;

use App\Enums\ProjectAccess;
use App\Enums\ProjectManagement;
use App\Enums\ProjectRole;
use App\Enums\ProjectTemplate;
use App\Enums\SprintStatus;
use Database\Factories\ProjectFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $key
 * @property string|null $description
 * @property string $color
 * @property ProjectManagement $management
 * @property ProjectAccess $access
 * @property ProjectTemplate $template
 * @property int|null $lead_id
 * @property int $last_issue_number
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'key', 'description', 'color', 'management', 'access', 'template', 'lead_id'])]
class Project extends Model
{
    /** @use HasFactory<ProjectFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<User, $this>
     */
    public function lead(): BelongsTo
    {
        return $this->belongsTo(User::class, 'lead_id');
    }

    /**
     * @return HasMany<Column, $this>
     */
    public function columns(): HasMany
    {
        return $this->hasMany(Column::class)->orderBy('position');
    }

    /**
     * @return HasMany<Release, $this>
     */
    public function releases(): HasMany
    {
        return $this->hasMany(Release::class);
    }

    /**
     * @return HasMany<Epic, $this>
     */
    public function epics(): HasMany
    {
        return $this->hasMany(Epic::class)->oldest('id');
    }

    /**
     * @return HasMany<Sprint, $this>
     */
    public function sprints(): HasMany
    {
        return $this->hasMany(Sprint::class)->oldest('starts_on')->orderBy('id');
    }

    /**
     * @return HasOne<Sprint, $this>
     */
    public function activeSprint(): HasOne
    {
        return $this->hasOne(Sprint::class)->where('status', SprintStatus::Active);
    }

    /**
     * @return HasMany<Issue, $this>
     */
    public function issues(): HasMany
    {
        return $this->hasMany(Issue::class)->chaperone();
    }

    /**
     * @return HasMany<ProjectMember, $this>
     */
    public function memberships(): HasMany
    {
        return $this->hasMany(ProjectMember::class);
    }

    /**
     * @return HasOne<CodeHostConnection, $this>
     */
    public function codeHost(): HasOne
    {
        return $this->hasOne(CodeHostConnection::class);
    }

    /**
     * @return HasManyThrough<Repository, CodeHostConnection, $this>
     */
    public function repositories(): HasManyThrough
    {
        return $this->hasManyThrough(Repository::class, CodeHostConnection::class);
    }

    public function roleFor(User $user): ?ProjectRole
    {
        if ($user->isAdmin()) {
            return ProjectRole::Admin;
        }

        return $this->memberships()->where('user_id', $user->id)->first()->role ?? $this->access->defaultRole();
    }

    /**
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function visibleTo(Builder $query, User $user): void
    {
        if ($user->isAdmin()) {
            return;
        }

        $query->where(fn(Builder $query): Builder => $query
            ->where('access', '!=', ProjectAccess::Private)
            ->orWhereHas('memberships', fn(Builder $query): Builder => $query->where('user_id', $user->id)));
    }

    /**
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function matching(Builder $query, string $term): void
    {
        $term = mb_trim($term);

        if ($term === '') {
            return;
        }

        $like = '%'.addcslashes($term, '%_\\').'%';

        $query->where(fn(Builder $query): Builder => $query
            ->whereLike('name', $like)
            ->orWhereLike('key', $like)
            ->orWhereLike('description', $like));
    }

    /**
     * @return BelongsToMany<User, $this>
     */
    public function starredBy(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'project_stars')->withTimestamps();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'management' => ProjectManagement::class,
            'access' => ProjectAccess::class,
            'template' => ProjectTemplate::class,
        ];
    }
}
