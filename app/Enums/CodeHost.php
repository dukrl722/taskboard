<?php

declare(strict_types = 1);

namespace App\Enums;

use App\CodeHosts\BitbucketDriver;
use App\CodeHosts\CodeHostDriver;
use App\CodeHosts\GitHubDriver;
use App\CodeHosts\GitLabDriver;

enum CodeHost: string
{
    case GitHub = 'github';
    case GitLab = 'gitlab';
    case Bitbucket = 'bitbucket';

    public function label(): string
    {
        return match ($this) {
            self::GitHub => 'GitHub',
            self::GitLab => 'GitLab',
            self::Bitbucket => 'Bitbucket',
        };
    }

    public function driver(): CodeHostDriver
    {
        return resolve(match ($this) {
            self::GitHub => GitHubDriver::class,
            self::GitLab => GitLabDriver::class,
            self::Bitbucket => BitbucketDriver::class,
        });
    }

    public function server(): string
    {
        return (string) parse_url($this->url(), PHP_URL_HOST);
    }

    public function url(): string
    {
        return mb_rtrim((string) config("services.{$this->value}.url"), '/');
    }

    public function isConfigured(): bool
    {
        return filled(config("services.{$this->value}.client_id")) && filled(config("services.{$this->value}.client_secret"));
    }
}
