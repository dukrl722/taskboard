<?php

declare(strict_types = 1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('issue_release', function (Blueprint $table): void {
            $table->foreignId('issue_id')->constrained()->cascadeOnDelete();
            $table->foreignId('release_id')->constrained()->cascadeOnDelete();

            $table->primary(['issue_id', 'release_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('issue_release');
    }
};
