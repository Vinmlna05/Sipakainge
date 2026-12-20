<?php

namespace App\Services;

use App\Exceptions\AksiDitolak;
use App\Models\Conflict;
use App\Models\Project;
use App\Models\User;
use App\Support\CaraKerja;
use App\Support\ConflictDetector;
use App\Support\Instansi;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Satu-satunya pintu untuk membaca dan mengubah proyek beserta konfliknya.
 *
 * Setiap perubahan menjalankan detektor di dalam transaksi yang mengunci
 * seluruh proyek, sehingga dua instansi yang menyimpan bersamaan tetap
 * saling terdeteksi.
 */
final class ProjectRegistry
{
    private const PERCOBAAN_TRANSAKSI = 3;

    /** Perubahan kolom ini membuat kesepakatan lama tidak berlaku (PRD 5.4). */
    private const KOLOM_PENENTU_KONFLIK = [
        'instansi',
        'jenis_pekerjaan',
        'tanggal_mulai',
        'tanggal_selesai',
        'koridor',
    ];

    private const URUTAN_PELAKSANAAN = [
        'DIRENCANAKAN' => 0,
        'SEDANG_BERJALAN' => 1,
        'SELESAI' => 2,
    ];

    public function __construct(
        private readonly ConflictDetector $detector,
        private readonly AgencyNotifier $notifier,
        private readonly RingkasanWarga $ringkasanWarga,
    ) {}

    public function hariIni(): CarbonImmutable
    {
        return CarbonImmutable::now('Asia/Makassar')->startOfDay();
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function projects(): array
    {
        $projects = Project::query()->orderBy('id')->get();
        $conflicts = $this->konflikAktif();

        return array_values($projects
            ->map(fn (Project $p): array => $this->projectPayload($p, $conflicts))
            ->all());
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function conflicts(): array
    {
        return array_values(Conflict::query()
            ->with(['projectA', 'projectB', 'reviews'])
            ->orderBy('id')
            ->get()
            ->map($this->conflictPayload(...))
            ->all());
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed> Laporan konflik untuk ditampilkan di form.
     */
    public function create(array $data, ?User $pelaku = null): array
    {
        return $this->dalamTransaksi(function (Collection $semua) use ($data, $pelaku): array {
            $project = Project::query()->create([
                ...$data,
                'status_izin' => 'DALAM_PENGAJUAN',
                'status_pelaksanaan' => 'DIRENCANAKAN',
                'progres' => 0,
                'created_by' => $pelaku?->id,
            ]);

            $hasil = $this->periksaKonflik($project, $semua, pelaku: $pelaku);

            $this->notifier->tentangProyek(
                $project,
                [Instansi::PEMKOT],
                'PERLU_VERIFIKASI',
                Instansi::label($project->instansi).' mendaftarkan '.$project->nama.' di '.$project->ruas_jalan.'.',
                $pelaku,
            );

            return $this->laporan($project, $semua, 'create', $hasil);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed> Laporan konflik untuk ditampilkan di form.
     */
    public function update(string $kode, array $data, ?User $pelaku = null): array
    {
        return $this->dalamTransaksi(function (Collection $semua) use ($kode, $data, $pelaku): array {
            $project = $this->ambil($semua, $kode);
            $project->fill($data);

            // Pengajuan yang sudah diperbaiki kembali ke antrean Admin.
            if ($project->status_izin === 'PERLU_REVISI') {
                $project->status_izin = 'DALAM_PENGAJUAN';
            }

            $hasil = $this->simpanPerubahan($project, $semua, $pelaku);

            return $this->laporan($project, $semua, 'edit', $hasil);
        });
    }

    /**
     * Pindahkan jadwal sesuai kesepakatan sebuah konflik. Kesepakatan konflik
     * itu tetap berlaku walau jadwal berubah (PRD 5.4).
     */
    public function terapkanJadwal(Conflict $kesepakatan, string $kode, string $mulai, string $selesai, ?User $pelaku = null): void
    {
        $this->dalamTransaksi(function (Collection $semua) use ($kesepakatan, $kode, $mulai, $selesai, $pelaku): void {
            $konflik = Conflict::query()->lockForUpdate()->findOrFail($kesepakatan->id);

            if ($konflik->status !== 'DISEPAKATI') {
                throw new AksiDitolak('Jadwal hanya dapat diterapkan setelah konflik berstatus Disepakati.');
            }

            $project = $this->ambil($semua, $kode);
            $lama = ['mulai' => $project->tanggal_mulai, 'selesai' => $project->tanggal_selesai];

            $project->fill(['tanggal_mulai' => $mulai, 'tanggal_selesai' => $selesai]);

            if (! $project->isDirty()) {
                throw new AksiDitolak('Jadwal proyek sudah sesuai dengan usulan yang disepakati.');
            }

            $this->simpanPerubahan($project, $semua, $pelaku, $konflik->id);

            $konflik->refresh()->update(['jadwal_diterapkan' => [
                ...($konflik->jadwal_diterapkan ?? []),
                $kode => [
                    'oldMulai' => $lama['mulai'],
                    'oldSelesai' => $lama['selesai'],
                    'newMulai' => $mulai,
                    'newSelesai' => $selesai,
                    'appliedAt' => now('Asia/Makassar')->toIso8601String(),
                ],
            ]]);

            $this->notifier->tentangKonflik(
                $konflik,
                'JADWAL',
                'Jadwal '.$project->nama.' diterapkan: '.$this->tanggal($lama['mulai']).' - '.$this->tanggal($lama['selesai'])
                    .' menjadi '.$this->tanggal($mulai).' - '.$this->tanggal($selesai).'.',
                $pelaku,
            );
        });
    }

    public function ubahIzin(string $kode, string $status, ?string $catatan, ?User $pelaku = null): void
    {
        $this->dalamTransaksi(function (Collection $semua) use ($kode, $status, $catatan, $pelaku): void {
            $project = $this->ambil($semua, $kode);
            $pengunci = $status === 'BERIZIN' && $project->status_izin !== 'BERIZIN'
                ? $this->alasanTerkunci($project, $this->konflikAktif())
                : null;

            if ($pengunci !== null) {
                throw new AksiDitolak('Izin belum dapat disetujui: '.$pengunci);
            }

            $project->fill(['status_izin' => $status, 'catatan_admin' => $catatan]);

            if (! $project->isDirty()) {
                return;
            }

            $project->save();

            $this->notifier->tentangProyek(
                $project,
                [$project->instansi],
                'IZIN_DIUBAH',
                match ($status) {
                    'BERIZIN' => 'Izin '.$project->nama.' disetujui dan tampil ke warga.',
                    'PERLU_REVISI' => $project->nama.' perlu revisi: '.$catatan,
                    default => 'Izin '.$project->nama.' kembali ke Dalam pengajuan.',
                },
                $pelaku,
            );

            $this->ringkasanWarga->jadwalkan($project);
        });
    }

    public function ubahPelaksanaan(string $kode, string $status, int $progres, bool $bolehMundur, ?User $pelaku = null): void
    {
        $this->dalamTransaksi(function (Collection $semua) use ($kode, $status, $progres, $bolehMundur, $pelaku): void {
            $project = $this->ambil($semua, $kode);
            $mundur = self::URUTAN_PELAKSANAAN[$status] < self::URUTAN_PELAKSANAAN[$project->status_pelaksanaan];

            if ($mundur && ! $bolehMundur) {
                throw new AksiDitolak('Mengembalikan status ke tahap sebelumnya hanya dapat dilakukan Admin Pemkot.');
            }

            $project->update([
                'status_pelaksanaan' => $status,
                'progres' => $status === 'SELESAI' ? 100 : $progres,
            ]);

            $this->periksaKonflik($project, $semua, pelaku: $pelaku);
        });
    }

    /** Jalankan detektor untuk semua proyek, dipakai setelah data diisi massal. */
    public function periksaSemua(): void
    {
        $this->dalamTransaksi(function (Collection $semua): void {
            foreach ($semua as $project) {
                $this->periksaKonflik($project, $semua);
            }
        });
    }

    /**
     * @template TReturn
     *
     * @param  callable(Collection<int, Project>): TReturn  $aksi
     * @return TReturn
     */
    private function dalamTransaksi(callable $aksi): mixed
    {
        return DB::transaction(
            fn () => $aksi(Project::query()->orderBy('id')->lockForUpdate()->get()),
            self::PERCOBAAN_TRANSAKSI,
        );
    }

    /**
     * @param  Collection<int, Project>  $semua
     */
    private function ambil(Collection $semua, string $kode): Project
    {
        $project = $semua->firstWhere('id', Project::idDariKode($kode));
        abort_if($project === null, 404);

        return $project;
    }

    /**
     * @param  Collection<int, Project>  $semua
     * @return array{conflicts: list<array<string, mixed>>, resolved: list<string>}
     */
    private function simpanPerubahan(Project $project, Collection $semua, ?User $pelaku, ?int $konflikDisepakati = null): array
    {
        $penentuBerubah = $project->isDirty(self::KOLOM_PENENTU_KONFLIK);
        $pengunciLama = $this->idPengunci($project);
        $dokumenDicabut = $project->isDirty(['dokumen', 'instansi']) && $this->dokumenKurang($project) !== [];

        $project->save();

        $hasil = $this->periksaKonflik($project, $semua, $penentuBerubah, $konflikDisepakati, $pelaku);

        // Perubahan oleh pemilik yang memunculkan bentrokan baru mencabut izinnya (PRD 5.3).
        if ($project->status_izin === 'BERIZIN' && array_diff($this->idPengunci($project), $pengunciLama) !== []) {
            $project->update(['status_izin' => 'DALAM_PENGAJUAN']);

            $this->notifier->tentangProyek(
                $project,
                [$project->instansi, Instansi::PEMKOT],
                'IZIN_DIUBAH',
                'Izin '.$project->nama.' kembali ke Dalam pengajuan karena perubahan jadwal atau koridor menimbulkan konflik.',
                $pelaku,
            );
        }

        // Izin keluar berdasarkan dokumen itu, jadi ikut gugur bila dokumennya ditarik.
        if ($project->status_izin === 'BERIZIN' && $dokumenDicabut) {
            $project->update(['status_izin' => 'DALAM_PENGAJUAN']);

            $this->notifier->tentangProyek(
                $project,
                [$project->instansi, Instansi::PEMKOT],
                'IZIN_DIUBAH',
                'Izin '.$project->nama.' kembali ke Dalam pengajuan karena dokumennya tidak lengkap lagi.',
                $pelaku,
            );
        }

        $this->ringkasanWarga->jadwalkan($project);

        return $hasil;
    }

    /**
     * Samakan tabel konflik dengan hasil detektor untuk satu proyek (PRD 9.5).
     *
     * @param  Collection<int, Project>  $semua
     * @return array{conflicts: list<array<string, mixed>>, resolved: list<string>}
     */
    private function periksaKonflik(
        Project $project,
        Collection $semua,
        bool $penentuBerubah = false,
        ?int $konflikDisepakati = null,
        ?User $pelaku = null,
    ): array {
        $temuan = $this->detector->detect($this->detectorInput($project), $this->proyekLain($project, $semua));
        $tersimpan = Conflict::query()
            ->with(['projectA', 'projectB'])
            ->melibatkanProyek($project->id)
            ->lockForUpdate()
            ->get()
            ->toBase() // `except()` milik koleksi Eloquent memakai id tabel, bukan kode konflik.
            ->keyBy(fn (Conflict $c): string => $c->kode());
        $aktif = [];
        $kodeAktif = [];

        foreach ($temuan as $fakta) {
            $kode = (string) $fakta['id'];
            $conflict = $tersimpan->get($kode) ?? new Conflict([
                'project_a_id' => Project::idDariKode($fakta['projectAId']),
                'project_b_id' => Project::idDariKode($fakta['projectBId']),
            ]);
            $masihBerlaku = $conflict->exists && $conflict->id === $konflikDisepakati;
            $aktif[] = $this->catatTemuan($conflict, $fakta, $penentuBerubah && ! $masihBerlaku, $pelaku);
            $kodeAktif[] = $kode;
        }

        $terselesaikan = [];

        foreach ($tersimpan->except($kodeAktif) as $conflict) {
            if ($conflict->selesai()) {
                continue;
            }

            $conflict->update(['status' => 'TERSELESAIKAN', 'resolved_at' => now()]);
            $terselesaikan[] = $conflict->kode();
            $this->notifier->tentangKonflik(
                $conflict,
                'KONFLIK_SELESAI',
                'Konflik '.$this->judulKonflik($conflict).' terselesaikan.',
                $pelaku,
            );
        }

        return ['conflicts' => $aktif, 'resolved' => $terselesaikan];
    }

    /**
     * @param  array<string, mixed>  $fakta
     * @return array<string, mixed>
     */
    private function catatTemuan(Conflict $conflict, array $fakta, bool $penentuBerubah, ?User $pelaku): array
    {
        $baru = ! $conflict->exists || $conflict->selesai();
        $kesepakatanGugur = ! $baru
            && $penentuBerubah
            && $conflict->status !== 'BARU'
            && in_array($fakta['tipe'], Conflict::TIPE_PENGUNCI_IZIN, true);

        $conflict->fill([
            'tipe' => $fakta['tipe'],
            'tingkat' => $fakta['tingkat'],
            'jarak_m' => $fakta['jarakM'],
            'ringkasan_waktu' => $fakta['ringkasanWaktu'],
            'pusat' => $fakta['center'],
        ]);

        if ($baru || $kesepakatanGugur) {
            $conflict->fill([
                'status' => 'BARU',
                'opsi_dipilih' => null,
                'diajukan_oleh' => null,
                'diajukan_pada' => null,
                'jadwal_disepakati' => null,
                'jadwal_diterapkan' => null,
                'jalan_tengah' => null,
            ]);
        }

        if ($baru) {
            $conflict->fill(['pendapat' => null, 'detected_at' => now(), 'resolved_at' => null]);
        }

        $conflict->save();
        $conflict->load(['projectA', 'projectB']);

        if ($baru || $kesepakatanGugur) {
            $conflict->reviews()->delete();
            $this->notifier->tentangKonflik(
                $conflict,
                $baru ? 'KONFLIK_BARU' : 'KESEPAKATAN_GUGUR',
                $baru
                    ? $fakta['tipeLabel'].': '.$this->judulKonflik($conflict).'. '.$fakta['ringkasanWaktu'].'.'
                    : 'Jadwal atau koridor berubah, koordinasi '.$this->judulKonflik($conflict).' perlu diulang.',
                $pelaku,
            );
        }

        return $this->conflictPayload($conflict);
    }

    /**
     * @param  Collection<int, Project>  $semua
     * @param  array{conflicts: list<array<string, mixed>>, resolved: list<string>}  $hasil
     * @return array<string, mixed>
     */
    private function laporan(Project $project, Collection $semua, string $mode, array $hasil): array
    {
        return [
            'savedProjectId' => $project->kode(),
            'mode' => $mode,
            'conflicts' => $hasil['conflicts'],
            'resolvedConflictIds' => $hasil['resolved'],
            'suggestions' => $this->detector->safeDateSuggestions(
                $this->detectorInput($project),
                $this->proyekLain($project, $semua),
                $this->hariIni()->format('Y-m-d'),
            ),
            'statusPelaksanaan' => $project->status_pelaksanaan,
        ];
    }

    /**
     * @param  Collection<int, Project>  $semua
     * @return list<array<string, mixed>>
     */
    private function proyekLain(Project $project, Collection $semua): array
    {
        return array_values($semua
            ->reject(fn (Project $p): bool => $p->id === $project->id)
            ->map($this->detectorInput(...))
            ->all());
    }

    /**
     * @return array<string, mixed>
     */
    private function detectorInput(Project $project): array
    {
        return [
            'id' => $project->kode(),
            'instansi' => $project->instansi,
            'jenisPekerjaan' => $project->jenis_pekerjaan,
            'ruasJalan' => $project->ruas_jalan,
            'tanggalMulai' => $project->tanggal_mulai,
            'tanggalSelesai' => $project->tanggal_selesai,
            'statusPelaksanaan' => $project->status_pelaksanaan,
            'koridor' => $project->koridor,
        ];
    }

    /**
     * @return Collection<int, Conflict>
     */
    private function konflikAktif(): Collection
    {
        return Conflict::query()
            ->with(['projectA', 'projectB'])
            ->where('status', '!=', 'TERSELESAIKAN')
            ->orderBy('id')
            ->get();
    }

    /**
     * @return list<int>
     */
    private function idPengunci(Project $project): array
    {
        return array_values(Conflict::query()
            ->melibatkanProyek($project->id)
            ->get()
            ->filter(fn (Conflict $c): bool => $c->mengunciIzin())
            ->map(fn (Conflict $c): int => $c->id)
            ->all());
    }

    /**
     * @param  Collection<int, Conflict>  $konflikAktif
     */
    private function alasanTerkunci(Project $project, Collection $konflikAktif): ?string
    {
        $pengunci = $konflikAktif
            ->filter(fn (Conflict $c): bool => $c->mengunciIzin() && $c->melibatkan($project))
            ->sortBy(fn (Conflict $c): int => $c->tipe === 'LOKASI_JADWAL' ? 0 : 1)
            ->first();

        if ($pengunci === null) {
            $kurang = $this->dokumenKurang($project);

            return $kurang === [] ? null : 'Dokumen belum ada: '.implode(', ', $kurang).'.';
        }

        $lawan = $pengunci->project_a_id === $project->id ? $pengunci->projectB : $pengunci->projectA;

        return ($pengunci->tipe === 'GALI_TUTUP_GALI'
            ? 'Konflik gali-tutup-gali (ungu)'
            : 'Konflik lokasi & jadwal (merah)')
            .' dengan '.Instansi::label($lawan->instansi).' belum disepakati.';
    }

    /**
     * @return list<string>
     */
    private function dokumenKurang(Project $project): array
    {
        return CaraKerja::dokumenKurang($project->instansi, $project->dokumen);
    }

    /**
     * @param  Collection<int, Conflict>  $konflikAktif
     * @return array<string, mixed>
     */
    private function projectPayload(Project $project, Collection $konflikAktif): array
    {
        return [
            'id' => $project->kode(),
            'nama' => $project->nama,
            'instansi' => $project->instansi,
            'jenisPekerjaan' => $project->jenis_pekerjaan,
            'jenisLabel' => $project->jenisLabel(),
            'ruasJalan' => $project->ruas_jalan,
            'kelurahan' => $project->kelurahan,
            'tanggalMulai' => $project->tanggal_mulai,
            'tanggalSelesai' => $project->tanggal_selesai,
            'statusIzin' => $project->status_izin,
            'statusPelaksanaan' => $project->status_pelaksanaan,
            'progres' => $project->progres,
            'dampakAkses' => $project->dampak_akses,
            'dampakLabel' => $project->dampakLabel(),
            'dampakKeterangan' => $project->dampak_keterangan,
            'koridor' => $project->koridor,
            'caraKerja' => $project->cara_kerja,
            'dokumen' => $project->dokumen,
            'dokumenKurang' => $this->dokumenKurang($project),
            'picNama' => $project->pic_nama,
            'picKontak' => $project->pic_kontak,
            'catatanAdmin' => $project->catatan_admin,
            'conflictIds' => array_values($konflikAktif
                ->filter(fn (Conflict $c): bool => $c->melibatkan($project))
                ->map(fn (Conflict $c): string => $c->kode())
                ->all()),
            'izinBlockedReason' => $project->status_izin === 'BERIZIN'
                ? null
                : $this->alasanTerkunci($project, $konflikAktif),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function conflictPayload(Conflict $conflict): array
    {
        $a = $conflict->projectA;
        $b = $conflict->projectB;

        return [
            'id' => $conflict->kode(),
            'projectAId' => $a->kode(),
            'projectBId' => $b->kode(),
            'tipe' => $conflict->tipe,
            'tipeLabel' => ConflictDetector::TIPE_LABEL[$conflict->tipe] ?? $conflict->tipe,
            'tingkat' => $conflict->tingkat,
            'status' => $conflict->status,
            'instansiA' => $a->instansi,
            'instansiB' => $b->instansi,
            'ruasJalan' => $a->ruas_jalan === $b->ruas_jalan ? $a->ruas_jalan : $a->ruas_jalan.' / '.$b->ruas_jalan,
            'jarakM' => $conflict->jarak_m,
            'ringkasanWaktu' => $conflict->ringkasan_waktu,
            'center' => $conflict->pusat,
            'pendapat' => $conflict->pendapat ?? [],
            'tugas' => $conflict->tugas(),
        ];
    }

    private function judulKonflik(Conflict $conflict): string
    {
        return Instansi::label($conflict->projectA->instansi).' × '.Instansi::label($conflict->projectB->instansi)
            .' di '.$conflict->projectA->ruas_jalan;
    }

    private function tanggal(string $tanggal): string
    {
        return CarbonImmutable::parse($tanggal, 'Asia/Makassar')->translatedFormat('d M Y');
    }
}
