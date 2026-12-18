<?php

declare(strict_types = 1);

use App\Actions\DeleteColumn;
use App\Models\Column;
use App\Models\Issue;
use Illuminate\Validation\ValidationException;

it('deletes an empty column', function (): void {
    $column = Column::factory()->create();
    Column::factory()->for($column->project)->create();

    resolve(DeleteColumn::class)->handle($column);

    expect(Column::query()->whereKey($column->id)->exists())->toBeFalse();
});

it('keeps a column that still has issues', function (): void {
    $column = Column::factory()->create();
    Column::factory()->for($column->project)->create();
    Issue::factory()->for($column)->create();

    expect(fn() => resolve(DeleteColumn::class)->handle($column))->toThrow(ValidationException::class);
});

it('keeps the last column of a board', function (): void {
    $column = Column::factory()->create();

    expect(fn() => resolve(DeleteColumn::class)->handle($column))->toThrow(ValidationException::class);
});
