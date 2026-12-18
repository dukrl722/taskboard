<?php

declare(strict_types = 1);

namespace App\Actions;

use App\CodeHosts\AccessToken;
use App\Enums\CodeHost;
use App\Enums\ColumnCategory;
use App\Models\CodeHostConnection;
use App\Models\Project;
use App\Models\User;

class ConnectCodeHost
{
    public function __construct(private readonly DisconnectCodeHost $disconnect) {}

    public function handle(Project $project, CodeHost $codeHost, AccessToken $token, User $user): CodeHostConnection
    {
        $current = $project->codeHost;

        if ($current instanceof CodeHostConnection && $current->provider !== $codeHost) {
            $this->disconnect->handle($current);
            $current = null;
        }

        $attributes = [
            'user_id' => $user->id,
            'provider' => $codeHost,
            'account' => $token->account,
            'access_token' => $token->token,
            'refresh_token' => $token->refreshToken,
            'token_expires_at' => $token->expiresAt,
        ];

        if ($current instanceof CodeHostConnection) {
            $current->update($attributes);

            return $current;
        }

        return $project->codeHost()->create([
            ...$attributes,
            'merged_column_id' => $project->columns()->where('category', ColumnCategory::Done)->value('id'),
        ]);
    }
}
