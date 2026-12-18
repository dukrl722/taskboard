<?php

declare(strict_types = 1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('repositories', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('code_host_connection_id')->constrained()->cascadeOnDelete();
            $table->string('external_id');
            $table->string('full_name');
            $table->string('url');
            $table->string('webhook_id')->nullable();
            $table->text('webhook_secret');
            $table->timestamps();

            $table->unique(['code_host_connection_id', 'full_name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('repositories');
    }
};
