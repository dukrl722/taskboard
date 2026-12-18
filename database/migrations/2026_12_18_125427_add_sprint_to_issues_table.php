<?php

declare(strict_types = 1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('issues', function (Blueprint $table): void {
            $table->foreignId('sprint_id')->nullable()->after('column_id')->constrained()->nullOnDelete();
            $table->unsignedInteger('rank')->default(0)->after('position');
        });
    }

    public function down(): void
    {
        Schema::table('issues', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('sprint_id');
            $table->dropColumn('rank');
        });
    }
};
