import { Head, Link, usePoll } from '@inertiajs/react';
import { useState } from 'react';
import { Panah } from '@/components/landing/landing-parts';
import { Baris, Kepala, Progres } from '@/components/petugas/bagian';
import {
    JENIS_KONFLIK,
    PELAKSANAAN,
    rentang,
    TUGAS,
} from '@/components/petugas/data-petugas';
import { PetaPetugas } from '@/components/petugas/peta-petugas';
import { tanggalSingkat } from '@/components/publik/publik-data';
import { labelInstansi } from '@/lib/instansi';
import { JEDA_POLLING } from '@/lib/polling';
import type {
    ConflictItem,
    DashboardProps,
    KondisiJalan,
    ProjectItem,
} from '@/types/sipakainge';

type Tugas = {
    kunci: string;
    href: string;
    kecil: string;
    teks: string;
    judul: string;
    isi: string;
    lencana?: { teks: string; nada: string };
};

function tugasKonflik(k: ConflictItem, teks: string): Tugas {
    return {
        kunci: k.id,
        href: `/rekomendasi/${k.id}`,
        kecil: 'Konflik',
        teks,
        judul: k.ruasJalan,
        isi: `${labelInstansi(k.instansiA)} dan ${labelInstansi(k.instansiB)}`,
        lencana: JENIS_KONFLIK[k.tipe],
    };
}

function tugasIzin(p: ProjectItem, teks: string): Tugas {
    return {
        kunci: p.id,
        href: `/proyek/${p.id}#izin`,
        kecil: 'Izin',
        teks,
        judul: p.ruasJalan,
        isi: `${p.nama} · ${labelInstansi(p.instansi)}`,
    };
}

/** Hal yang hanya bisa diselesaikan oleh peran ini. */
function daftarTugas({
    instansi,
    isAdmin,
    projects,
    conflicts,
}: DashboardProps): Tugas[] {
    if (isAdmin) {
        return [
            ...projects
                .filter(
                    (p) =>
                        p.statusIzin === 'DALAM_PENGAJUAN' &&
                        p.izinBlockedReason === null,
                )
                .map((p) => tugasIzin(p, 'Periksa izin')),
            ...conflicts
                .filter((k) => Object.values(k.tugas).includes('USULKAN'))
                .map((k) => tugasKonflik(k, 'Pertemukan')),
        ];
    }

    return [
        ...projects
            .filter((p) => !p.isZoneOnly && p.statusIzin === 'PERLU_REVISI')
            .map((p) => tugasIzin(p, 'Perbaiki')),
        ...projects
            .filter(
                (p) =>
                    !p.isZoneOnly &&
                    p.statusIzin === 'DALAM_PENGAJUAN' &&
                    (p.dokumenKurang ?? []).length > 0,
            )
            .map((p) => tugasIzin(p, 'Lengkapi')),
        ...conflicts.flatMap((k) => {
            const tugas = k.tugas[instansi ?? ''];

            if (tugas) return [tugasKonflik(k, TUGAS[tugas])];

            return instansi === 'DINAS_PU' && !k.pendapat.DINAS_PU
                ? [tugasKonflik(k, 'Beri pendapat')]
                : [];
        }),
    ];
}

export default function Dashboard(props: DashboardProps) {
    usePoll(JEDA_POLLING, {}, { background: 'pause' });

    const {
        today,
        roleLabel,
        isAdmin,
        projects,
        conflicts,
        kondisiJalan,
        roleInsights,
    } = props;
    const [pilihan, setPilihan] = useState<string | null>(null);

    const tugas = daftarTugas(props);
    const milik = projects.filter((p) => !p.isZoneOnly);
    const berjalan = milik.filter(
        (p) => p.statusPelaksanaan === 'SEDANG_BERJALAN',
    );
    const terpilih = projects.find((p) => p.id === pilihan);

    return (
        <>
            <Head title="Beranda" />
            <Kepala
                angka={{ nilai: tugas.length, teks: 'hal menunggu Anda' }}
                judul={roleLabel}
            >
                <Link href="/proyek/tambah" className="pt-tombol is-utama">
                    Tambah proyek
                </Link>
            </Kepala>

            <section className="pt-bagian is-putih">
                <h2>Perlu dikerjakan</h2>
                {tugas.length > 0 ? (
                    <ul>
                        {tugas.map((t) => (
                            <Baris
                                key={t.kunci}
                                href={t.href}
                                kiri={{
                                    kecil: t.kecil,
                                    teks: t.teks,
                                    status: 'perlu',
                                }}
                                judul={t.judul}
                                isi={t.isi}
                                lencana={t.lencana}
                            />
                        ))}
                    </ul>
                ) : (
                    <p className="pt-kosong">Semua sudah beres.</p>
                )}
            </section>

            <section aria-label="Peta pekerjaan">
                <PetaPetugas
                    hariIni={today}
                    proyek={projects}
                    konflik={conflicts}
                    terpilih={pilihan}
                    onPilih={setPilihan}
                >
                    {terpilih && (
                        <KartuPeta
                            p={terpilih}
                            bisaDibuka={!terpilih.isZoneOnly}
                        />
                    )}
                </PetaPetugas>
            </section>

            <section className="pt-bagian">
                <h2>Sedang dikerjakan</h2>
                {berjalan.length > 0 ? (
                    <ul>
                        {berjalan.map((p) => (
                            <Baris
                                key={p.id}
                                href={`/proyek/${p.id}#kemajuan`}
                                kiri={{
                                    kecil: 'Perkiraan selesai',
                                    teks: tanggalSingkat(p.tanggalSelesai),
                                    status: 'berjalan',
                                }}
                                judul={p.ruasJalan}
                                isi={
                                    <>
                                        {p.nama}
                                        {isAdmin &&
                                            ` · ${labelInstansi(p.instansi)}`}
                                        {' · '}
                                        {p.progres ?? 0}%
                                        <Progres nilai={p.progres ?? 0} />
                                    </>
                                }
                            />
                        ))}
                    </ul>
                ) : (
                    <p className="pt-kosong">
                        Belum ada pekerjaan yang berjalan.
                    </p>
                )}
            </section>

            {roleInsights.digOnceOpportunities.length > 0 && (
                <section className="pt-bagian">
                    <h2>Bisa gali bersama</h2>
                    <ul>
                        {roleInsights.digOnceOpportunities.map((g) => (
                            <Baris
                                key={`${g.ownProjectId}-${g.targetId}`}
                                href={`/proyek/${g.ownProjectId}`}
                                kiri={{
                                    kecil: labelInstansi(g.instansi),
                                    teks: rentang(
                                        g.targetMulai,
                                        g.targetSelesai,
                                    ),
                                }}
                                judul={g.ruasJalan}
                                isi={`${g.jenisLabel}, ${g.jarakM} m dari jalur Anda`}
                            />
                        ))}
                    </ul>
                </section>
            )}

            {roleInsights.pavingWindows.length > 0 && (
                <section className="pt-bagian">
                    <h2>Aspal baru, jangan digali dulu</h2>
                    <ul>
                        {roleInsights.pavingWindows.map((a) => (
                            <Baris
                                key={a.pavingId}
                                href={`/proyek/${a.pavingId}`}
                                kiri={{
                                    kecil: 'Dilindungi sampai',
                                    teks: tanggalSingkat(a.protectionEndsAt),
                                    status: 'selesai',
                                }}
                                judul={a.ruasJalan}
                                isi={
                                    a.excavations.length > 0
                                        ? `${a.excavations.length} galian direncanakan di sini`
                                        : 'Belum ada rencana galian'
                                }
                            />
                        ))}
                    </ul>
                </section>
            )}

            {kondisiJalan && <KondisiJalanKota data={kondisiJalan} />}
        </>
    );
}

function KondisiJalanKota({ data }: { data: KondisiJalan }) {
    const total = data.kondisi.reduce((jumlah, k) => jumlah + k.km, 0);
    const baik = data.kondisi.find((k) => k.kode === 'baik')?.km ?? 0;

    return (
        <section className="pt-bagian pt-kondisi">
            <h2>{Math.round((baik / total) * 100)}% jalan kota masih baik</h2>
            <div className="pt-kondisi__batang" aria-hidden>
                {data.kondisi.map((k) => (
                    <i
                        key={k.kode}
                        className={`is-${k.kode}`}
                        style={{ flexGrow: k.km }}
                    />
                ))}
            </div>
            <dl>
                {data.kondisi.map((k) => (
                    <div key={k.kode}>
                        <dt>
                            <i className={`is-${k.kode}`} />
                            {k.label}
                        </dt>
                        <dd>{k.km.toLocaleString('id-ID')} km</dd>
                    </div>
                ))}
            </dl>
            <p>
                Data {data.tahun} dari{' '}
                <a href={data.url} target="_blank" rel="noreferrer">
                    {data.sumber}
                </a>
            </p>
        </section>
    );
}

function KartuPeta({ p, bisaDibuka }: { p: ProjectItem; bisaDibuka: boolean }) {
    const isi = (
        <span>
            <b>{p.ruasJalan}</b>
            {labelInstansi(p.instansi)},{' '}
            {PELAKSANAAN[p.statusPelaksanaan].teks.toLowerCase()},{' '}
            {rentang(p.tanggalMulai, p.tanggalSelesai)}
        </span>
    );

    return bisaDibuka ? (
        <Link href={`/proyek/${p.id}`} className="pb-peta__kartu">
            {isi}
            <Panah />
        </Link>
    ) : (
        <div className="pb-peta__kartu">{isi}</div>
    );
}
