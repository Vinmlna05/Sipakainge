import { Head, Link, usePoll } from '@inertiajs/react';
import { useState } from 'react';
import { Baris, Kepala } from '@/components/petugas/bagian';
import { IZIN, PELAKSANAAN, rentang } from '@/components/petugas/data-petugas';
import { useHalaman } from '@/components/petugas/halaman';
import { tanggalSingkat } from '@/components/publik/publik-data';
import { labelInstansi } from '@/lib/instansi';
import { JEDA_POLLING } from '@/lib/polling';
import type { ProjectListItem, ProjectListProps } from '@/types/sipakainge';

type Saringan = NonNullable<ProjectListItem['statusPelaksanaan']> | '';

const PILIHAN: Saringan[] = ['', 'SEDANG_BERJALAN', 'DIRENCANAKAN', 'SELESAI'];

function lencana(p: ProjectListItem) {
    if (p.izinBlockedReason) {
        return { teks: 'Izin tertahan', nada: 'merah' };
    }

    return p.statusIzin ? IZIN[p.statusIzin] : undefined;
}

function cocok(p: ProjectListItem, ketikan: string): boolean {
    return [p.ruasJalan, p.nama, p.jenisLabel, ...p.kelurahan]
        .join(' ')
        .toLowerCase()
        .includes(ketikan.trim().toLowerCase());
}

function BarisProyek({ p, hariIni }: { p: ProjectListItem; hariIni: string }) {
    const status = p.statusPelaksanaan && PELAKSANAAN[p.statusPelaksanaan];
    const belumMulai = hariIni < p.tanggalMulai;

    return (
        <Baris
            href={`/proyek/${p.id}`}
            kiri={{
                kecil: status?.teks ?? (belumMulai ? 'Mulai' : 'Selesai'),
                teks: tanggalSingkat(
                    belumMulai ? p.tanggalMulai : p.tanggalSelesai,
                ),
                status: status?.kode,
            }}
            judul={p.ruasJalan}
            isi={`${p.nama} · ${labelInstansi(p.instansi)}`}
            lencana={lencana(p)}
        />
    );
}

export default function ProyekIndex({
    today,
    isAdmin,
    projects,
}: ProjectListProps) {
    usePoll(JEDA_POLLING, {}, { background: 'pause' });

    const [status, setStatus] = useState<Saringan>('');
    const [instansi, setInstansi] = useState('');
    const [cari, setCari] = useState('');

    const milik = projects.filter((p) => !p.isZoneOnly);
    const lain = projects.filter((p) => p.isZoneOnly);
    const tampil = milik.filter(
        (p) =>
            (!status || p.statusPelaksanaan === status) &&
            (!instansi || p.instansi === instansi) &&
            cocok(p, cari),
    );
    const utama = useHalaman(tampil, `${status}|${instansi}|${cari}`);
    const zona = useHalaman(lain);

    return (
        <>
            <Head title="Proyek" />
            <Kepala
                angka={{
                    nilai: milik.length,
                    teks: isAdmin ? 'proyek semua instansi' : 'proyek Anda',
                }}
                judul="Proyek"
            >
                <Link href="/proyek/tambah" className="pt-tombol is-utama">
                    Tambah proyek
                </Link>
            </Kepala>

            <div className="pb-saring">
                <div role="group" aria-label="Status pekerjaan">
                    {PILIHAN.map((nilai) => (
                        <button
                            key={nilai}
                            type="button"
                            aria-pressed={status === nilai}
                            onClick={() => setStatus(nilai)}
                        >
                            {nilai && (
                                <i
                                    style={{
                                        backgroundColor:
                                            PELAKSANAAN[nilai].warna,
                                    }}
                                />
                            )}
                            {nilai ? PELAKSANAAN[nilai].teks : 'Semua'}
                        </button>
                    ))}
                </div>
                {isAdmin && (
                    <select
                        aria-label="Instansi"
                        value={instansi}
                        onChange={(e) => setInstansi(e.target.value)}
                    >
                        <option value="">Semua instansi</option>
                        {[...new Set(milik.map((p) => p.instansi))]
                            .sort()
                            .map((kode) => (
                                <option key={kode} value={kode}>
                                    {labelInstansi(kode)}
                                </option>
                            ))}
                    </select>
                )}
                <input
                    type="search"
                    aria-label="Cari nama jalan"
                    placeholder="Cari nama jalan"
                    value={cari}
                    onChange={(e) => setCari(e.target.value)}
                />
            </div>

            <section className="pt-bagian" aria-live="polite">
                {utama.isi.length > 0 ? (
                    <ul>
                        {utama.isi.map((p) => (
                            <BarisProyek key={p.id} p={p} hariIni={today} />
                        ))}
                    </ul>
                ) : (
                    <p className="pt-kosong">Tidak ada proyek yang cocok.</p>
                )}
                {utama.tombol}
            </section>

            {lain.length > 0 && (
                <section className="pt-bagian">
                    <details>
                        <summary>
                            Jalan yang dipakai instansi lain ({lain.length})
                        </summary>
                        <ul>
                            {zona.isi.map((p) => (
                                <li key={p.id} className="pb-baris">
                                    <span className="pb-baris__tgl">
                                        <small>
                                            {labelInstansi(p.instansi)}
                                        </small>
                                        {rentang(
                                            p.tanggalMulai,
                                            p.tanggalSelesai,
                                        )}
                                    </span>
                                    <span className="pb-baris__isi">
                                        <b>{p.ruasJalan}</b>
                                        <span>{p.jenisLabel}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                        {zona.tombol}
                    </details>
                </section>
            )}
        </>
    );
}
