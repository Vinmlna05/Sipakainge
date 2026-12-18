<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('last_login_at')->nullable()->after('is_active');
            $table->foreignId('created_by')->nullable()->after('last_login_at')->constrained('users')->nullOnDelete();
        });

        Schema::create('login_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('email')->index();
            $table->string('role')->nullable()->index();
            $table->string('instansi')->nullable();
            $table->string('status', 20)->default('BERHASIL')->index();
            $table->string('metode', 20)->default('EMAIL');
            $table->json('ua')->nullable();
            $table->string('ua_hash', 64)->nullable()->index();
            $table->string('ip_masked', 64)->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });

        Schema::create('role_audits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('oleh_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('target_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('field', 32);
            $table->string('dari')->nullable();
            $table->string('ke')->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('role_audits');
        Schema::dropIfExists('login_events');

        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('created_by');
            $table->dropColumn('last_login_at');
        });
    }
};
