<?php

namespace App\Services;

use App\Exceptions\AksiDitolak;
use App\Models\Conflict;
use App\Models\ConflictReview;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Siklus koordinasi sebuah konflik: ajukan, setujui, minta penyesuaian, beri pendapat.
 *
 * Setiap aksi memeriksa ulang status di bawah kunci baris, karena instansi lain
 * bisa bertindak pada saat yang sama. Hak akses diperiksa oleh pemanggil.
 */
final class CoordinationService
{
    public function __construct(private readonly AgencyNotifier $notifier) {}

    /**
     * @param  list<array<string, mixed>>  $urutanKerja  Jadwal usulan, hanya untuk Opsi 2.
     */
    public function ajukan(Conflict $conflict, User $pelaku, int $opsi, array $urutanKerja): void
    {
        $this->terkunci($conflict, function (Conflict $conflict) use ($pelaku, $opsi, $urutanKerja): void {
            if (in_array($conflict->status, ['DISEPAKATI', 'TERSELESAIKAN'], true)) {
                throw new AksiDitolak('Konflik ini sudah disepakati atau selesai sehingga pengajuan baru tidak diperlukan.');
            }

            if ($conflict->status === 'DALAM_KOORDINASI' && ! $conflict->dimintaPenyesuaian()) {
                throw new AksiDitolak('Masih ada pengajuan aktif yang menunggu tanggapan instansi lain.');
            }

            $pengaju = $pelaku->roleEnum()->instansi();

            foreach ($conflict->pihak() as $instansi) {
                $this->catat($conflict, $instansi, $instansi === $pengaju ? 'SEPAKAT' : 'MENUNGGU', $pelaku);
            }

            $conflict->update([
                'status' => 'DALAM_KOORDINASI',
                'opsi_dipilih' => $opsi,
                'diajukan_oleh' => $pengaju,
                'diajukan_pada' => now(),
                'jadwal_disepakati' => $urutanKerja,
            ]);

            $this->notifier->tentangKonflik(
                $conflict,
                'PENGAJUAN',
                'Diajukan oleh '.$pelaku->roleEnum()->shortLabel().': Opsi '.$opsi,
                $pelaku,
            );

            // Dua proyek milik instansi yang sama tidak punya pihak lain yang perlu menyetujui.
            $this->sepakatiBilaLengkap($conflict);
        });
    }

    /** @return bool Apakah semua pihak sudah sepakat. */
    public function setujui(Conflict $conflict, User $pelaku): bool
    {
        return $this->terkunci($conflict, function (Conflict $conflict) use ($pelaku): bool {
            $this->pastikanBolehMenanggapi($conflict, $pelaku);

            if ($conflict->dimintaPenyesuaian()) {
                throw new AksiDitolak('Pengajuan sedang diminta penyesuaian. Tunggu pengajuan yang diperbarui.');
            }

            $this->catat($conflict, (string) $pelaku->roleEnum()->instansi(), 'SEPAKAT', $pelaku);
            $lengkap = $this->sepakatiBilaLengkap($conflict);

            $this->notifier->tentangKonflik(
                $conflict,
                'PERSETUJUAN',
                $pelaku->roleEnum()->shortLabel().' menyetujui Opsi '.$conflict->opsi_dipilih.($lengkap ? ' - konflik disepakati.' : '.'),
                $pelaku,
            );

            return $lengkap;
        });
    }

    public function mintaPenyesuaian(Conflict $conflict, User $pelaku, string $alasan): void
    {
        $this->terkunci($conflict, function (Conflict $conflict) use ($pelaku, $alasan): void {
            $this->pastikanBolehMenanggapi($conflict, $pelaku);
            $this->catat($conflict, (string) $pelaku->roleEnum()->instansi(), 'MINTA_PENYESUAIAN', $pelaku, $alasan);

            $this->notifier->tentangKonflik(
                $conflict,
                'PENYESUAIAN',
                $pelaku->roleEnum()->shortLabel().' meminta penyesuaian: '.$alasan,
                $pelaku,
            );
        });
    }

    /** Pendapat tidak mengubah status koordinasi; hanya pihak konflik yang boleh menulisnya. */
    public function simpanPendapat(Conflict $conflict, User $pelaku, string $sikap, ?string $catatan): void
    {
        $this->terkunci($conflict, function (Conflict $conflict) use ($pelaku, $sikap, $catatan): void {
            $instansi = (string) $pelaku->roleEnum()->instansi();

            $conflict->update(['pendapat' => [
                ...($conflict->pendapat ?? []),
                $instansi => [
                    'sikap' => $sikap,
                    'catatan' => $catatan,
                    'waktu' => now('Asia/Makassar')->toIso8601String(),
                ],
            ]]);

            $this->notifier->tentangKonflik(
                $conflict,
                'PENDAPAT',
                $pelaku->roleEnum()->shortLabel().' memberi pendapat tentang konflik di '.$conflict->projectA->ruas_jalan.'.',
                $pelaku,
            );
        });
    }

    /**
     * @template TReturn
     *
     * @param  callable(Conflict): TReturn  $aksi
     * @return TReturn
     */
    private function terkunci(Conflict $conflict, callable $aksi): mixed
    {
        return DB::transaction(fn () => $aksi(Conflict::query()
            ->with(['projectA', 'projectB', 'reviews'])
            ->lockForUpdate()
            ->findOrFail($conflict->id)));
    }

    private function pastikanBolehMenanggapi(Conflict $conflict, User $pelaku): void
    {
        if ($conflict->status !== 'DALAM_KOORDINASI') {
            throw new AksiDitolak('Belum ada pengajuan aktif yang dapat ditanggapi.');
        }

        if ($conflict->diajukan_oleh === $pelaku->roleEnum()->instansi()) {
            throw new AksiDitolak('Instansi pengaju tidak dapat menanggapi usulannya sendiri.');
        }
    }

    private function catat(Conflict $conflict, string $instansi, string $status, User $pelaku, ?string $alasan = null): void
    {
        $menunggu = $status === 'MENUNGGU';

        ConflictReview::query()->updateOrCreate(
            ['conflict_id' => $conflict->id, 'instansi' => $instansi],
            [
                'status' => $status,
                'alasan' => $alasan,
                'user_id' => $menunggu ? null : $pelaku->id,
                'ditanggapi_pada' => $menunggu ? null : now(),
            ],
        );
    }

    private function sepakatiBilaLengkap(Conflict $conflict): bool
    {
        $sepakat = $conflict->reviews()->where('status', 'SEPAKAT')->pluck('instansi')->all();

        if (array_diff($conflict->pihak(), $sepakat) !== []) {
            return false;
        }

        $conflict->update(['status' => 'DISEPAKATI']);

        return true;
    }
}
