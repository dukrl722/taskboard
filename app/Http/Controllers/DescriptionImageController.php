<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\StoreIssueImages;
use App\Http\Requests\StoreDescriptionImageRequest;
use App\Models\Attachment;
use App\Models\Issue;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class DescriptionImageController extends Controller
{
    public function store(StoreDescriptionImageRequest $request, Project $project, Issue $issue, StoreIssueImages $storeIssueImages): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        /** @var list<UploadedFile> $images */
        $images = $request->file('images');

        $storeIssueImages->handle($issue, $user, $images, ['in_description' => true]);
        $issue->touch();

        return back();
    }

    public function destroy(Project $project, Issue $issue, Attachment $descriptionImage): RedirectResponse
    {
        $descriptionImage->delete();
        $issue->touch();

        Storage::disk(Config::string('filesystems.attachments'))->delete($descriptionImage->path);

        return back();
    }
}
