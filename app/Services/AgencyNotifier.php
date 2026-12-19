<?php

namespace App\Services;

use App\Models\AgencyNotification;
use App\Models\Conflict;
use App\Models\Project;
use App\Models\User;
use App\Support\Instansi;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

final class AgencyNotifier
{
    private const JUMLAH_TERBARU = 10;

    /** Kabari semua pihak konflik dan Admin Pemkot. */
    public function tentangKonflik(Conflict $conflict, string $tipe, string $pesan, ?User $pelaku = null): void
    {
        $this->kirim([...$conflict->pihak(), Instansi::PEMKOT], $tipe, $pesan, $pelaku, $conflict->id, null);
    }

    /**
     * @param  list<string>  $instansi
     */
    public function tentangProyek(Project $project, array $instansi, string $tipe, string $pesan, ?User $pelaku = null): void
    {
        $this->kirim($instansi, $tipe, $pesan, $pelaku, null, $project->id);
    }

    /**
     * @return list<array{id: string, tipe: string, pesan: string, waktu: string, tautan: string|null, unread: bool}>
     */
    public function terbaruUntuk(User $user): array
    {
        $instansi = $user->roleEnum()->instansi();

        if ($instansi === null) {
            return [];
        }

        return array_values(AgencyNotification::query()
            ->with('conflict')
            ->where('to_instansi', $instansi)
            ->withExists(['readers as terbaca' => fn (Builder $q) => $q->whereKey($user->id)])
            ->latest('id')
            ->limit(self::JUMLAH_TERBARU)
            ->get()
            ->map(fn (AgencyNotification $n): array => [
                'id' => (string) $n->id,
                'tipe' => $n->tipe,
                'pesan' => $n->pesan,
                'waktu' => $n->created_at->diffForHumans(),
                'tautan' => $n->tautan(),
                'unread' => ! $n->getAttribute('terbaca'),
            ])
            ->all());
    }

    /**
     * Riwayat kejadian sebuah konflik, terbaru lebih dulu.
     *
     * @return list<array{id: string, tipe: string, pesan: string, waktu: string, waktuLabel: string}>
     */
    public function riwayatKonflik(Conflict $conflict, string $instansi): array
    {
        return array_values(AgencyNotification::query()
            ->where('conflict_id', $conflict->id)
            ->where('to_instansi', $instansi)
            ->latest('id')
            ->limit(self::JUMLAH_TERBARU)
            ->get()
            ->map(fn (AgencyNotification $n): array => [
                'id' => (string) $n->id,
                'tipe' => $n->tipe,
                'pesan' => $n->pesan,
                'waktu' => $n->created_at->toIso8601String(),
                'waktuLabel' => $n->created_at->timezone('Asia/Makassar')->translatedFormat('d M Y, H:i').' WITA',
            ])
            ->all());
    }

    public function tandaiTerbaca(User $user): void
    {
        $instansi = $user->roleEnum()->instansi();

        if ($instansi === null) {
            return;
        }

        $ids = AgencyNotification::query()
            ->where('to_instansi', $instansi)
            ->whereDoesntHave('readers', fn (Builder $q) => $q->whereKey($user->id))
            ->pluck('id');

        $this->catatTerbaca($ids->all(), $user);
    }

    /**
     * @param  list<string>  $instansi
     */
    private function kirim(array $instansi, string $tipe, string $pesan, ?User $pelaku, ?int $conflictId, ?int $projectId): void
    {
        foreach (array_unique($instansi) as $tujuan) {
            $notifikasi = AgencyNotification::query()->create([
                'to_instansi' => $tujuan,
                'tipe' => $tipe,
                'pesan' => $pesan,
                'conflict_id' => $conflictId,
                'project_id' => $projectId,
            ]);

            // Pelaku sudah tahu apa yang baru saja dilakukannya.
            if ($pelaku !== null && $pelaku->roleEnum()->instansi() === $tujuan) {
                $this->catatTerbaca([$notifikasi->id], $pelaku);
            }
        }
    }

    /**
     * @param  array<array-key, mixed>  $ids
     */
    private function catatTerbaca(array $ids, User $user): void
    {
        DB::table('notification_reads')->insertOrIgnore(array_map(fn (mixed $id): array => [
            'agency_notification_id' => $id,
            'user_id' => $user->id,
            'read_at' => now(),
        ], array_values($ids)));
    }
}
