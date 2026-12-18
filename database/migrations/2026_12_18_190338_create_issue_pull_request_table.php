<?php

declare(strict_types = 1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('issue_pull_request', function (Blueprint $table): void {
            $table->foreignId('issue_id')->constrained()->cascadeOnDelete();
            $table->foreignId('pull_request_id')->constrained()->cascadeOnDelete();

            $table->primary(['issue_id', 'pull_request_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('issue_pull_request');
    }
};
