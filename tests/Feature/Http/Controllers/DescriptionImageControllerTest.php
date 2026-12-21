<?php

declare(strict_types = 1);

use App\Models\Attachment;
use App\Models\Comment;
use App\Models\Issue;
use App\Models\ProjectMember;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\actingAs;

beforeEach(function (): void {
    config(['filesystems.attachments' => 's3']);
    Storage::fake('s3');
});

it('stores images in the description apart from the item attachments', function (): void {
    $issue = Issue::factory()->create();
    $user = User::factory()->create();

    actingAs($user)
        ->post(route('projects.issues.description-images.store', [$issue->project, $issue]), [
            'images' => [UploadedFile::fake()->image('flow.png'), UploadedFile::fake()->image('layout.jpg')],
        ])
        ->assertSessionHasNoErrors();

    $images = $issue->descriptionImages()->oldest('id')->get();

    expect($images->pluck('name')->all())->toBe(['flow.png', 'layout.jpg'])
        ->and($images->first())->user_id->toBe($user->id)->comment_id->toBeNull()
        ->and($issue->standaloneAttachments()->exists())->toBeFalse()
        ->and($issue->history()->exists())->toBeFalse();

    $images->each(fn(Attachment $attachment) => Storage::disk('s3')->assertExists($attachment->path));
});

it('accepts only images up to 10 MB in the description', function (UploadedFile $file): void {
    $issue = Issue::factory()->create();

    actingAs(User::factory()->create())
        ->post(route('projects.issues.description-images.store', [$issue->project, $issue]), ['images' => [$file]])
        ->assertSessionHasErrors('images.0');

    expect($issue->attachments()->exists())->toBeFalse();
})->with([
    'a document' => fn(): UploadedFile => UploadedFile::fake()->create('spec.pdf', 120, 'application/pdf'),
    'a large image' => fn(): UploadedFile => UploadedFile::fake()->image('huge.png')->size(10_241),
]);

it('removes an image from the description and from storage', function (): void {
    $issue = Issue::factory()->create();
    Storage::disk('s3')->put('attachments/flow.png', 'png');
    $image = Attachment::factory()->for($issue)->create(['in_description' => true, 'path' => 'attachments/flow.png']);

    actingAs(User::factory()->create())
        ->delete(route('projects.issues.description-images.destroy', [$issue->project, $issue, $image]))
        ->assertSessionHasNoErrors();

    expect($image->exists())->toBeFalse();
    Storage::disk('s3')->assertMissing('attachments/flow.png');
});

it('only removes images that belong to the description', function (bool $onComment): void {
    $issue = Issue::factory()->create();
    $attachment = Attachment::factory()->for($issue)->create([
        'comment_id' => $onComment ? Comment::factory()->for($issue)->create()->id : null,
    ]);

    actingAs(User::factory()->create())
        ->delete(route('projects.issues.description-images.destroy', [$issue->project, $issue, $attachment]))
        ->assertNotFound();

    expect($attachment->exists())->toBeTrue();
})->with([
    'an item attachment' => false,
    'a comment image' => true,
]);

it('does not let a viewer change the description images', function (): void {
    $issue = Issue::factory()->create();
    $viewer = ProjectMember::factory()->viewer()->for($issue->project)->create();

    actingAs($viewer->user)
        ->post(route('projects.issues.description-images.store', [$issue->project, $issue]), [
            'images' => [UploadedFile::fake()->image('flow.png')],
        ])
        ->assertForbidden();

    expect($issue->attachments()->exists())->toBeFalse();
});
