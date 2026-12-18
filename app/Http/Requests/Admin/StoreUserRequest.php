<?php

declare(strict_types = 1);

namespace App\Http\Requests\Admin;

use App\Enums\ProjectRole;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreUserRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class)],
            'role' => ['required', Rule::enum(UserRole::class)],
            'projects' => ['array'],
            'projects.*.id' => ['required', 'integer', 'distinct', Rule::exists('projects', 'id')],
            'projects.*.role' => ['required', Rule::enum(ProjectRole::class)],
        ];
    }

    /**
     * @return array{name: string, email: string, role: UserRole, projects: array<int, ProjectRole>}
     */
    public function toData(): array
    {
        /** @var list<array{id: int|string, role: string}> $projects */
        $projects = $this->array('projects');

        return [
            'name' => $this->string('name')->trim()->toString(),
            'email' => $this->string('email')->trim()->lower()->toString(),
            'role' => $this->enum('role', UserRole::class) ?? UserRole::Member,
            'projects' => collect($projects)->mapWithKeys(fn(array $project): array => [(int) $project['id'] => ProjectRole::from($project['role'])])->all(),
        ];
    }
}
