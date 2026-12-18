<?php

declare(strict_types = 1);

use App\Models\Comment;
use App\Models\Issue;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('adds a comment by the signed in user', function (): void {
    $issue = Issue::factory()->create();
    $user = User::factory()->create();

    actingAs($user)
        ->post(route('projects.issues.comments.store', [$issue->project, $issue]), ['body' => 'Looks good'])
        ->assertSessionHasNoErrors();

    expect($issue->comments()->sole())
        ->body->toBe('Looks good')
        ->user_id->toBe($user->id);
});

it('lets only the author delete a comment', function (): void {
    $comment = Comment::factory()->create();
    $route = [$comment->issue->project, $comment->issue, $comment];

    actingAs(User::factory()->create())
        ->delete(route('projects.issues.comments.destroy', $route))
        ->assertForbidden();

    actingAs($comment->user)->delete(route('projects.issues.comments.destroy', $route));

    expect($comment->exists())->toBeFalse();
});
