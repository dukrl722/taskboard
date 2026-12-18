<?php

declare(strict_types = 1);

use App\Models\CodeHostConnection;
use App\Models\Column;
use App\Models\ProjectMember;
use App\Models\Repository;
use Illuminate\Support\Facades\Http;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

it('chooses the columns items move to when pull requests open and merge', function (): void {
    $member = ProjectMember::factory()->admin()->create();
    $connection = CodeHostConnection::factory()->for($member->project)->create();
    $review = Column::factory()->for($member->project)->create();

    actingAs($member->user)
        ->put(route('projects.code-host.update', $member->project), ['opened_column_id' => $review->id, 'merged_column_id' => null])
        ->assertRedirect();

    expect($connection->fresh()?->only('opened_column_id', 'merged_column_id'))->toBe(['opened_column_id' => $review->id, 'merged_column_id' => null]);
});

it('refuses columns of another project', function (): void {
    $member = ProjectMember::factory()->admin()->create();
    CodeHostConnection::factory()->for($member->project)->create();

    actingAs($member->user)
        ->put(route('projects.code-host.update', $member->project), ['opened_column_id' => Column::factory()->create()->id, 'merged_column_id' => null])
        ->assertSessionHasErrors('opened_column_id');
});

it('disconnects the code host and its repositories even when a webhook cannot be deleted', function (): void {
    $member = ProjectMember::factory()->admin()->create();
    $connection = CodeHostConnection::factory()->for($member->project)->create();
    Repository::factory()->for($connection, 'connection')->count(2)->create();
    Http::fake(['api.github.com/*' => Http::response(status: Response::HTTP_INTERNAL_SERVER_ERROR)]);

    actingAs($member->user)
        ->delete(route('projects.code-host.destroy', $member->project))
        ->assertRedirect();

    expect(CodeHostConnection::query()->count())->toBe(0)
        ->and(Repository::query()->count())->toBe(0);
});
