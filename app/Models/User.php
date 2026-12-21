<?php

declare(strict_types = 1);

namespace App\Models;

use App\Enums\Locale;
use App\Enums\ProjectRole;
use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Appends;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string|null $job_title
 * @property string|null $team
 * @property string|null $avatar_path
 * @property-read string|null $avatar_url
 * @property Locale|null $locale
 * @property UserRole $role
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'job_title', 'team', 'locale', 'role', 'password'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token', 'avatar_path'])]
#[Appends(['avatar_url'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory;
    use Notifiable;
    use PasskeyAuthenticatable;
    use TwoFactorAuthenticatable;

    protected static function booted(): void
    {
        static::deleted(function (User $user): void {
            if ($user->avatar_path !== null) {
                Storage::disk(Config::string('filesystems.attachments'))->delete($user->avatar_path);
            }
        });
    }

    public function isAdmin(): bool
    {
        return $this->role === UserRole::Admin;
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
            ->orWhereLike('email', $like));
    }

    /**
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function canView(Builder $query, Project $project): void
    {
        $query->where(fn(Builder $query): Builder => $query
            ->where('role', UserRole::Admin)
            ->orWhereHas('memberships', fn(Builder $query): Builder => $query->where('project_id', $project->id))
            ->when(
                $project->access->defaultRole() instanceof ProjectRole,
                fn(Builder $query): Builder => $query->orWhereDoesntHave('memberships', fn(Builder $query): Builder => $query->where('project_id', $project->id)),
            ));
    }

    /**
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function canContributeTo(Builder $query, Project $project): void
    {
        $query->where(fn(Builder $query): Builder => $query
            ->where('role', UserRole::Admin)
            ->orWhereHas('memberships', fn(Builder $query): Builder => $query
                ->where('project_id', $project->id)
                ->whereIn('role', [ProjectRole::Member, ProjectRole::Admin]))
            ->when(
                (bool) $project->access->defaultRole()?->canContribute(),
                fn(Builder $query): Builder => $query->orWhereDoesntHave('memberships', fn(Builder $query): Builder => $query->where('project_id', $project->id)),
            ));
    }

    /**
     * @return HasMany<ProjectMember, $this>
     */
    public function memberships(): HasMany
    {
        return $this->hasMany(ProjectMember::class);
    }

    /**
     * @return BelongsToMany<Project, $this>
     */
    public function starredProjects(): BelongsToMany
    {
        return $this->belongsToMany(Project::class, 'project_stars')->withTimestamps();
    }

    /**
     * @return BelongsToMany<Project, $this>
     */
    public function visitedProjects(): BelongsToMany
    {
        return $this->belongsToMany(Project::class, 'project_visits')->withPivot('visited_at');
    }

    /**
     * @return Attribute<string|null, never>
     */
    protected function avatarUrl(): Attribute
    {
        return Attribute::get(fn(): ?string => $this->avatar_path === null
            ? null
            : route('users.avatar.show', ['user' => $this->id, 'v' => pathinfo($this->avatar_path, PATHINFO_FILENAME)]));
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'locale' => Locale::class,
            'two_factor_confirmed_at' => 'datetime',
        ];
    }
}
