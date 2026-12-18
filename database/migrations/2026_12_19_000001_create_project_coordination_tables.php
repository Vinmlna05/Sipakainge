<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('nama', 120);
            $table->string('instansi', 20)->index();
            $table->string('jenis_pekerjaan', 30);
            $table->string('ruas_jalan', 160);
            $table->json('kelurahan');
            $table->string('pic_nama', 100);
            $table->string('pic_kontak', 30);
            $table->date('tanggal_mulai');
            $table->date('tanggal_selesai');
            $table->json('koridor');
            $table->string('status_izin', 20)->default('DALAM_PENGAJUAN')->index();
            $table->text('catatan_admin')->nullable();
            $table->string('status_pelaksanaan', 20)->default('DIRENCANAKAN');
            $table->unsignedTinyInteger('progres')->default(0);
            $table->string('dampak_akses', 30)->default('TIDAK_ADA');
            $table->string('dampak_keterangan', 140)->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('conflicts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_a_id')->constrained('projects')->cascadeOnDelete();
            $table->foreignId('project_b_id')->constrained('projects')->cascadeOnDelete();
            $table->string('tipe', 30);
            $table->string('tingkat', 10);
            $table->unsignedInteger('jarak_m');
            $table->string('ringkasan_waktu');
            $table->json('pusat');
            $table->string('status', 20)->default('BARU')->index();
            $table->unsignedTinyInteger('opsi_dipilih')->nullable();
            $table->string('diajukan_oleh', 20)->nullable();
            $table->dateTime('diajukan_pada')->nullable();
            $table->json('jadwal_disepakati')->nullable();
            $table->json('jadwal_diterapkan')->nullable();
            $table->json('tinjauan_teknis')->nullable();
            $table->dateTime('detected_at');
            $table->dateTime('resolved_at')->nullable();
            $table->timestamps();

            $table->unique(['project_a_id', 'project_b_id']);
        });

        Schema::create('conflict_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conflict_id')->constrained()->cascadeOnDelete();
            $table->string('instansi', 20);
            $table->string('status', 20)->default('MENUNGGU');
            $table->string('alasan', 500)->nullable();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->dateTime('ditanggapi_pada')->nullable();
            $table->timestamps();

            $table->unique(['conflict_id', 'instansi']);
        });

        // Bukan `notifications`: nama itu dipakai trait Notifiable bawaan Laravel.
        Schema::create('agency_notifications', function (Blueprint $table) {
            $table->id();
            $table->string('to_instansi', 20);
            $table->string('tipe', 30);
            $table->text('pesan');
            $table->foreignId('conflict_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['to_instansi', 'id']);
        });

        Schema::create('notification_reads', function (Blueprint $table) {
            $table->foreignId('agency_notification_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamp('read_at')->useCurrent();

            $table->primary(['agency_notification_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_reads');
        Schema::dropIfExists('agency_notifications');
        Schema::dropIfExists('conflict_reviews');
        Schema::dropIfExists('conflicts');
        Schema::dropIfExists('projects');
    }
};
