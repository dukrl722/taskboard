<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\CreateAttachments;
use App\Actions\DeleteAttachment;
use App\Http\Requests\StoreAttachmentRequest;
use App\Models\Attachment;
use App\Models\Issue;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AttachmentController extends Controller
{
    public function store(StoreAttachmentRequest $request, Project $project, Issue $issue, CreateAttachments $createAttachments): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        /** @var list<UploadedFile> $files */
        $files = $request->file('files');

        $createAttachments->handle($issue, $user, $files);

        return back();
    }

    public function show(Project $project, Issue $issue, Attachment $attachment): StreamedResponse
    {
        abort_unless(Storage::disk(Config::string('filesystems.attachments'))->exists($attachment->path), Response::HTTP_NOT_FOUND);

        return Storage::disk(Config::string('filesystems.attachments'))->download($attachment->path, $attachment->name, [
            'Content-Type' => $attachment->mime_type,
            'X-Content-Type-Options' => 'nosniff',
            'Content-Security-Policy' => 'sandbox',
        ]);
    }

    public function destroy(Request $request, Project $project, Issue $issue, Attachment $attachment, DeleteAttachment $deleteAttachment): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $deleteAttachment->handle($attachment, $user);

        return back();
    }
}
