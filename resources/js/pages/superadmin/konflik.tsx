import { Head, usePoll } from '@inertiajs/react';
import { Kepala } from '@/components/petugas/bagian';
import {
    IZIN,
    JENIS_KONFLIK,
    PELAKSANAAN,
    rentang,
    STATUS_KONFLIK,
} from '@/components/petugas/data-petugas';
import { PetaPetugas } from '@/components/petugas/peta-petugas';
import {
    Butir,
    Dasar,
    DuaJadwal,
    DuaPilihan,
    judulJarak,
    SIKAP,
} from '@/components/petugas/rincian-konflik';
import { warnaKonflik } from '@/lib/keadaan-peta';
import { JEDA_POLLING } from '@/lib/polling';
import type {
    ConflictProjectDetail,
    SuperAdminKonflikProps,
} from '@/types/sipakainge';

function RincianProyek({
    p,
    akun,
    jawaban,
}: {
    p: ConflictProjectDetail;
    akun: string | null;
    jawaban: string;
}) {
    const baris: [string, string | null | undefined][] = [
        ['Pekerjaan', `${p.jenisLabel}, ${p.nama}`],
        ['Jadwal', rentang(p.tanggalMulai, p.tanggalSelesai)],
        ['Izin', p.statusIzin && IZIN[p.statusIzin].teks],
        [
            'Kemajuan',
            p.statusPelaksanaan &&
                `${PELAKSANAAN[p.statusPelaksanaan].teks}, ${p.progres ?? 0}%`,
        ],
        ['Akses jalan', p.dampakLabel],
        ['Kelurahan', p.kelurahan.join(', ')],
        ...p.caraKerja.map(({ label, nilai }): [string, string] => [
            label,
            nilai,
        ]),
        ['Didaftarkan oleh', akun ?? 'Data contoh'],
        ['Jawaban', jawaban],
    ];

    return (
        <div>
            <h2>{p.instansiLabel}</h2>
            <dl className="pt-data">
                {baris.map(
                    ([label, nilai]) =>
                        nilai && (
                            <div key={label} className="contents">
                                <dt>{label}</dt>
                                <dd>{nilai}</dd>
                            </div>
                        ),
                )}
            </dl>
        </div>
    );
}

/** Rincian satu konflik untuk Super Admin: hanya dibaca, tanpa kontak PIC. */
export default function SuperAdminKonflik({
    today,
    conflict,
    akun,
    reviews,
    option,
    technicalReview,
    recommendation,
}: SuperAdminKonflikProps) {
    usePoll(JEDA_POLLING, {}, { background: 'pause' });

    const proyek = [conflict.projectA, conflict.projectB];
    const inti = recommendation?.data;

    return (
        <>
            <Head title={`Konflik ${conflict.ruasJalan}`} />
            <Kepala
                kembali={{ teks: 'Ringkasan', href: '/superadmin' }}
                status={{
                    teks: STATUS_KONFLIK[conflict.status],
                    warna:
                        conflict.status === 'TERSELESAIKAN'
                            ? '#1bab65'
                            : warnaKonflik(conflict.tipe),
                }}
                judul={conflict.ruasJalan}
                keterangan={`${JENIS_KONFLIK[conflict.tipe].teks} antara ${conflict.instansiALabel} dan ${conflict.instansiBLabel}`}
            />

            <section className="pt-bagian is-putih">
                <h2>{judulJarak(conflict)}</h2>
                <DuaJadwal k={conflict} />
            </section>

            <section aria-label="Lokasi konflik">
                <PetaPetugas
                    hariIni={today}
                    proyek={proyek}
                    konflik={[conflict]}
                    terpilih={conflict.projectAId}
                    onPilih={() => undefined}
                />
            </section>

            <section className="pt-bagian is-putih">
                <div className="pt-banding">
                    {proyek.map((p) => {
                        const jawab = reviews.find(
                            (r) => r.instansi === p.instansi,
                        );

                        return (
                            <RincianProyek
                                key={p.id}
                                p={p}
                                akun={akun[p.id] ?? null}
                                jawaban={
                                    option === null || !jawab
                                        ? 'Belum ada usulan'
                                        : [jawab.statusLabel, jawab.alasan]
                                              .filter(Boolean)
                                              .join(': ')
                                }
                            />
                        );
                    })}
                </div>
                {technicalReview && (
                    <p className="pt-catatan mt-6">
                        <b>
                            Tinjauan teknis Dinas PU:{' '}
                            {SIKAP[technicalReview.sikap] ??
                                technicalReview.sikap}
                        </b>
                        {technicalReview.catatan &&
                            `. ${technicalReview.catatan}`}
                    </p>
                )}
            </section>

            <section className="pt-bagian">
                <h2>
                    {option === null ? 'Saran AI' : `Opsi ${option} diusulkan`}
                </h2>
                {recommendation && inti ? (
                    <>
                        <DuaPilihan inti={inti} nilai={option} terkunci />
                        <p className="mt-4">{recommendation.badge}.</p>
                        {recommendation.stale && (
                            <p className="pt-catatan mt-5">
                                Data proyek sudah berubah sejak saran ini
                                dibuat.
                            </p>
                        )}
                        <Dasar dasar={recommendation.dasar} />
                        <details className="mt-6">
                            <summary>Alasan di balik saran</summary>
                            <div className="pt-rinci">
                                <p>{inti.ringkasan}</p>
                                <Butir
                                    judul="Pertimbangan"
                                    isi={inti.pertimbangan.map(
                                        (p) => `${p.aspek}: ${p.catatan}`,
                                    )}
                                />
                            </div>
                        </details>
                    </>
                ) : (
                    <p className="pt-kosong">
                        Belum ada. Saran dibuat saat instansi terkait membuka
                        konflik ini.
                    </p>
                )}
            </section>
        </>
    );
}
