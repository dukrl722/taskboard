<?php

declare(strict_types = 1);

namespace App\CodeHosts;

final readonly class BranchDeleted
{
    public function __construct(public string $branch) {}
}
