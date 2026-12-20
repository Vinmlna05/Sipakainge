<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('conflicts', fn (Blueprint $table) => $table->json('jalan_tengah')->nullable());
    }

    public function down(): void
    {
        Schema::table('conflicts', fn (Blueprint $table) => $table->dropColumn('jalan_tengah'));
    }
};
