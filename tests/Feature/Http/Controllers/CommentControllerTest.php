<?php

declare(strict_types = 1);

use App\Models\Attachment;
use App\Models\Comment;
use App\Models\Issue;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\actingAs;

beforeEach(function (): void {
    config(['filesystems.attachments' => 's3']);
    Storage::fake('s3');
});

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

it('stores the images of a comment apart from the item attachments', function (): void {
    $issue = Issue::factory()->create();
    $user = User::factory()->create();

    actingAs($user)
        ->post(route('projects.issues.comments.store', [$issue->project, $issue]), [
            'body' => 'Here is the bug',
            'images' => [UploadedFile::fake()->image('error.png'), UploadedFile::fake()->image('console.jpg')],
        ])
        ->assertSessionHasNoErrors();

    $comment = $issue->comments()->sole();

    expect($comment->attachments()->oldest('id')->pluck('name')->all())->toBe(['error.png', 'console.jpg'])
        ->and($comment->attachments()->first())->issue_id->toBe($issue->id)->user_id->toBe($user->id)
        ->and($issue->attachments()->whereNull('comment_id')->exists())->toBeFalse()
        ->and($issue->history()->where('field', 'attachments')->exists())->toBeFalse();

    $comment->attachments->each(fn(Attachment $attachment) => Storage::disk('s3')->assertExists($attachment->path));

    actingAs($user)
        ->get(route('projects.issues.attachments.show', [$issue->project, $issue, $comment->attachments()->first()]))
        ->assertOk();
});

it('adds a comment with only an image', function (): void {
    $issue = Issue::factory()->create();

    actingAs(User::factory()->create())
        ->post(route('projects.issues.comments.store', [$issue->project, $issue]), [
            'images' => [UploadedFile::fake()->image('screenshot.webp')],
        ])
        ->assertSessionHasNoErrors();

    expect($issue->comments()->sole())->body->toBe('')
        ->attachments->toHaveCount(1);
});

it('requires a text or an image', function (): void {
    $issue = Issue::factory()->create();

    actingAs(User::factory()->create())
        ->post(route('projects.issues.comments.store', [$issue->project, $issue]), ['body' => ''])
        ->assertSessionHasErrors('body');

    expect($issue->comments()->exists())->toBeFalse();
});

it('accepts only images up to 10 MB in a comment', function (UploadedFile $file): void {
    $issue = Issue::factory()->create();

    actingAs(User::factory()->create())
        ->post(route('projects.issues.comments.store', [$issue->project, $issue]), ['body' => 'See attached', 'images' => [$file]])
        ->assertSessionHasErrors('images.0');

    expect($issue->comments()->exists())->toBeFalse();
})->with([
    'a document' => fn(): UploadedFile => UploadedFile::fake()->create('spec.pdf', 120, 'application/pdf'),
    'an svg' => fn(): UploadedFile => UploadedFile::fake()->create('logo.svg', 4, 'image/svg+xml'),
    'a large image' => fn(): UploadedFile => UploadedFile::fake()->image('huge.png')->size(10_241),
]);

it('removes the images of a deleted comment from storage', function (): void {
    $comment = Comment::factory()->create();
    Storage::disk('s3')->put('attachments/error.png', 'png');
    Attachment::factory()->for($comment->issue)->create(['comment_id' => $comment->id, 'path' => 'attachments/error.png']);

    actingAs($comment->user)->delete(route('projects.issues.comments.destroy', [$comment->issue->project, $comment->issue, $comment]));

    expect(Attachment::query()->exists())->toBeFalse();
    Storage::disk('s3')->assertMissing('attachments/error.png');
});
