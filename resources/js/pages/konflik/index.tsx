import { Head, Link, usePoll } from '@inertiajs/react';
import { useState } from 'react';
import { Panah } from '@/components/landing/landing-parts';
import { Baris, Kepala } from '@/components/petugas/bagian';
import {
    JENIS_KONFLIK,
    STATUS_KONFLIK,
    TUGAS,
} from '@/components/petugas/data-petugas';
import { useHalaman } from '@/components/petugas/halaman';
import { PetaPetugas } from '@/components/petugas/peta-petugas';
import { JEDA_POLLING } from '@/lib/polling';
import type {
    ConflictDetailItem,
    KonflikWorkspaceProps,
} from '@/types/sipakainge';

type Saringan = ConflictDetailItem['status'] | '';

const PILIHAN: Saringan[] = [
    '',
    'BARU',
    'DALAM_KOORDINASI',
    'DISEPAKATI',
    'TERSELESAIKAN',
];

export default function KonflikIndex({
    today,
    instansi,
    conflicts,
    selectedConflict,
}: KonflikWorkspaceProps) {
    usePoll(JEDA_POLLING, {}, { background: 'pause' });

    const [status, setStatus] = useState<Saringan>('');
    const [pilihan, setPilihan] = useState<string | null>(
        selectedConflict?.projectAId ?? null,
    );

    const aktif = conflicts.filter((k) => k.status !== 'TERSELESAIKAN');
    const tampil = conflicts.filter((k) => !status || k.status === status);
    const { isi, tombol } = useHalaman(tampil, status);
    const proyek = [
        ...new Map(
            tampil
                .flatMap((k) => [k.projectA, k.projectB])
                .map((p) => [p.id, p]),
        ).values(),
    ];
    const diPeta = tampil.find(
        (k) => k.projectAId === pilihan || k.projectBId === pilihan,
    );

    return (
        <>
            <Head title="Konflik" />
            <Kepala
                angka={{ nilai: aktif.length, teks: 'belum selesai' }}
                judul="Konflik"
            />

            <div className="pb-saring">
                <div role="group" aria-label="Status konflik">
                    {PILIHAN.map((nilai) => (
                        <button
                            key={nilai}
                            type="button"
                            aria-pressed={status === nilai}
                            onClick={() => {
                                setStatus(nilai);
                                setPilihan(null);
                            }}
                        >
                            {nilai ? STATUS_KONFLIK[nilai] : 'Semua'}
                        </button>
                    ))}
                </div>
            </div>

            <section className="pt-bagian" aria-live="polite">
                {isi.length > 0 ? (
                    <ul>
                        {isi.map((k) => {
                            const tugas = k.tugas[instansi ?? ''];

                            return (
                                <Baris
                                    key={k.id}
                                    href={`/rekomendasi/${k.id}`}
                                    kiri={{
                                        kecil: STATUS_KONFLIK[k.status],
                                        teks: tugas
                                            ? TUGAS[tugas]
                                            : k.rangeLabel,
                                        status: tugas ? 'perlu' : undefined,
                                    }}
                                    judul={k.ruasJalan}
                                    isi={`${k.instansiALabel} dan ${k.instansiBLabel}, jarak ${k.jarakM} m`}
                                    lencana={JENIS_KONFLIK[k.tipe]}
                                />
                            );
                        })}
                    </ul>
                ) : (
                    <p className="pt-kosong">Tidak ada konflik di sini.</p>
                )}
                {tombol}
            </section>

            {proyek.length > 0 && (
                <section aria-label="Peta konflik">
                    <PetaPetugas
                        hariIni={today}
                        proyek={proyek}
                        konflik={tampil}
                        terpilih={diPeta ? pilihan : null}
                        onPilih={setPilihan}
                    >
                        {diPeta && (
                            <Link
                                href={`/rekomendasi/${diPeta.id}`}
                                className="pb-peta__kartu"
                            >
                                <span>
                                    <b>{diPeta.ruasJalan}</b>
                                    {diPeta.instansiALabel} dan{' '}
                                    {diPeta.instansiBLabel}
                                </span>
                                <Panah />
                            </Link>
                        )}
                    </PetaPetugas>
                </section>
            )}
        </>
    );
}
