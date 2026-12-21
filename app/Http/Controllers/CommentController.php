<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\CreateComment;
use App\Actions\DeleteComment;
use App\Http\Requests\StoreCommentRequest;
use App\Models\Comment;
use App\Models\Issue;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class CommentController extends Controller
{
    public function store(StoreCommentRequest $request, Project $project, Issue $issue, CreateComment $createComment): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        /** @var list<UploadedFile> $images */
        $images = $request->file('images', []);

        $createComment->handle($issue, $user, $request->string('body')->trim()->toString(), $images);

        return back();
    }

    public function destroy(Project $project, Issue $issue, Comment $comment, DeleteComment $deleteComment): RedirectResponse
    {
        Gate::authorize('delete', $comment);

        $deleteComment->handle($comment);

        return back();
    }
}
