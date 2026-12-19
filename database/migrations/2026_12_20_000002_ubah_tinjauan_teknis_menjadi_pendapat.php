<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Pendapat kini milik semua pihak konflik, jadi disimpan per instansi. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('conflicts', fn (Blueprint $table) => $table->renameColumn('tinjauan_teknis', 'pendapat'));

        $this->ubahIsi(fn (array $lama): array => ['DINAS_PU' => $lama]);
    }

    public function down(): void
    {
        $this->ubahIsi(fn (array $pendapat): ?array => $pendapat['DINAS_PU'] ?? null);

        Schema::table('conflicts', fn (Blueprint $table) => $table->renameColumn('pendapat', 'tinjauan_teknis'));
    }

    private function ubahIsi(callable $ubah): void
    {
        foreach (DB::table('conflicts')->whereNotNull('pendapat')->get(['id', 'pendapat']) as $baris) {
            $isi = json_decode($baris->pendapat, true);

            if (is_array($isi)) {
                $baru = $ubah($isi);
                DB::table('conflicts')->where('id', $baris->id)->update(['pendapat' => $baru === null ? null : json_encode($baru)]);
            }
        }
    }
};
