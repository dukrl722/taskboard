<?php

declare(strict_types = 1);

namespace App\Rules;

use App\Models\Project;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class ListsEveryProjectColumn implements ValidationRule
{
    public function __construct(private readonly Project $project) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $given = collect(is_array($value) ? $value : [])->map(intval(...))->sort()->values()->all();
        $expected = $this->project->columns()->pluck('id')->sort()->values()->all();

        if ($given !== $expected) {
            $fail(__('The column order must list every column of the board once.'));
        }
    }
}
