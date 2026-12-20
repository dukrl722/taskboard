<?php

declare(strict_types = 1);

use App\Models\Attachment;
use App\Models\Issue;
use App\Models\ProjectMember;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

beforeEach(function (): void {
    config(['filesystems.attachments' => 's3']);
    Storage::fake('s3');
});

it('stores the uploaded files and records them in the history', function (): void {
    $issue = Issue::factory()->create();
    $user = User::factory()->create();

    actingAs($user)
        ->post(route('projects.issues.attachments.store', [$issue->project, $issue]), [
            'files' => [UploadedFile::fake()->image('mockup.png'), UploadedFile::fake()->create('spec.pdf', 120, 'application/pdf')],
        ])
        ->assertSessionHasNoErrors();

    $attachments = $issue->attachments()->oldest('id')->get();

    expect($attachments->pluck('name')->all())->toBe(['mockup.png', 'spec.pdf'])
        ->and($attachments->first())->user_id->toBe($user->id)->mime_type->toBe('image/png')
        ->and($issue->history()->where('field', 'attachments')->pluck('to')->all())->toBe(['mockup.png', 'spec.pdf']);

    $attachments->each(fn(Attachment $attachment) => Storage::disk('s3')->assertExists($attachment->path));
});

it('rejects files larger than 10 MB', function (): void {
    $issue = Issue::factory()->create();

    actingAs(User::factory()->create())
        ->post(route('projects.issues.attachments.store', [$issue->project, $issue]), [
            'files' => [UploadedFile::fake()->create('video.mp4', 10_241)],
        ])
        ->assertSessionHasErrors('files.0');

    expect($issue->attachments()->exists())->toBeFalse();
});

it('lets a viewer download attachments but not add them', function (): void {
    $issue = Issue::factory()->create();
    $viewer = ProjectMember::factory()->viewer()->for($issue->project)->create();
    Storage::disk('s3')->put('attachments/report.pdf', 'pdf body');
    $attachment = Attachment::factory()->for($issue)->create(['name' => 'Report.pdf', 'path' => 'attachments/report.pdf']);

    actingAs($viewer->user)
        ->post(route('projects.issues.attachments.store', [$issue->project, $issue]), [
            'files' => [UploadedFile::fake()->create('notes.txt', 1)],
        ])
        ->assertForbidden();

    $response = actingAs($viewer->user)
        ->get(route('projects.issues.attachments.show', [$issue->project, $issue, $attachment]))
        ->assertOk()
        ->assertDownload('Report.pdf')
        ->assertHeader('Content-Security-Policy', 'sandbox');

    expect($response->streamedContent())->toBe('pdf body');
});

it('does not serve an attachment through another issue', function (): void {
    $issue = Issue::factory()->create();
    $attachment = Attachment::factory()->create();

    actingAs(User::factory()->create())
        ->get(route('projects.issues.attachments.show', [$issue->project, $issue, $attachment]))
        ->assertStatus(Response::HTTP_NOT_FOUND);
});

it('deletes the attachment and its file and records it in the history', function (): void {
    $attachment = Attachment::factory()->create();
    Storage::disk('s3')->put($attachment->path, 'body');
    $user = User::factory()->create();

    actingAs($user)
        ->delete(route('projects.issues.attachments.destroy', [$attachment->issue->project, $attachment->issue, $attachment]))
        ->assertSessionHasNoErrors();

    expect($attachment->exists())->toBeFalse()
        ->and($attachment->issue->history()->sole())->from->toBe($attachment->name)->to->toBeNull()->user_id->toBe($user->id);

    Storage::disk('s3')->assertMissing($attachment->path);
});
