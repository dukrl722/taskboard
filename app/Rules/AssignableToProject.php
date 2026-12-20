<?php

declare(strict_types = 1);

namespace App\Rules;

use App\Models\Project;
use App\Models\User;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class AssignableToProject implements ValidationRule
{
    public function __construct(private readonly Project $project) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! User::query()->canContributeTo($this->project)->whereKey($value)->exists()) {
            $fail(__('Choose someone who works in this project.'));
        }
    }
}
