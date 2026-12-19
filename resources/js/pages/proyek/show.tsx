import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import {
    Baris,
    Isian,
    Kepala,
    Pilihan,
    Progres,
} from '@/components/petugas/bagian';
import {
    IZIN,
    JENIS_KONFLIK,
    PELAKSANAAN,
    rentang,
    STATUS_KONFLIK,
} from '@/components/petugas/data-petugas';
import { PetaPetugas } from '@/components/petugas/peta-petugas';
import { tanggalSingkat } from '@/components/publik/publik-data';
import { labelInstansi } from '@/lib/instansi';
import { izin, pelaksanaan } from '@/routes/proyek';
import type {
    ProjectDetailItem,
    ProjectDetailProps,
    ProjectItem,
} from '@/types/sipakainge';

type StatusIzin = NonNullable<ProjectItem['statusIzin']>;
type StatusKerja = ProjectItem['statusPelaksanaan'];

const URUTAN: StatusKerja[] = ['DIRENCANAKAN', 'SEDANG_BERJALAN', 'SELESAI'];

/** Simpan lewat PATCH. Hasilnya tampil sebagai toast; di sini hanya galat isian. */
function useSimpan() {
    const [menyimpan, setMenyimpan] = useState(false);
    const [pesan, setPesan] = useState<string | null>(null);

    const simpan = (url: string, data: Record<string, string | number>) => {
        setPesan(null);
        router.patch(url, data, {
            preserveScroll: true,
            preserveState: true,
            onStart: () => setMenyimpan(true),
            onFinish: () => setMenyimpan(false),
            onError: (galat) => setPesan(Object.values(galat)[0]),
        });
    };

    return { menyimpan, pesan, setPesan, simpan };
}

function Pesan({ pesan }: { pesan: string | null }) {
    return (
        <p aria-live="polite" className="pt-salah">
            {pesan}
        </p>
    );
}

function FormIzin({ p }: { p: ProjectDetailItem }) {
    const [status, setStatus] = useState<StatusIzin>(
        p.statusIzin ?? 'DALAM_PENGAJUAN',
    );
    const [catatan, setCatatan] = useState(p.catatanAdmin ?? '');
    const { menyimpan, pesan, setPesan, simpan } = useSimpan();

    const kirim = (e: FormEvent) => {
        e.preventDefault();
        if (status === 'PERLU_REVISI' && catatan.trim() === '') {
            setPesan('Tulis dulu apa yang harus diperbaiki.');

            return;
        }
        simpan(izin(p.id).url, { statusIzin: status, catatan: catatan.trim() });
    };

    return (
        <form id="izin" className="pt-form" onSubmit={kirim}>
            <h2>Periksa izin</h2>
            {p.izinBlockedReason && (
                <p className="pt-catatan is-salah">
                    Belum bisa diizinkan. {p.izinBlockedReason}
                </p>
            )}
            {p.terlaluDangkal && (
                <p className="pt-catatan is-salah">
                    Kedalaman galian kurang dari 1,5 m, batas di Permen PU
                    20/2010 Pasal 12.
                </p>
            )}
            <Pilihan
                judul="Keputusan"
                nilai={status}
                onUbah={setStatus}
                pilihan={[
                    {
                        nilai: 'BERIZIN',
                        teks: 'Izinkan',
                        mati: p.izinBlockedReason !== null,
                    },
                    { nilai: 'PERLU_REVISI', teks: 'Minta diperbaiki' },
                    { nilai: 'DALAM_PENGAJUAN', teks: 'Tunda' },
                ]}
            />
            <Isian label="Catatan untuk instansi">
                {(a) => (
                    <textarea
                        {...a}
                        maxLength={500}
                        value={catatan}
                        onChange={(e) => setCatatan(e.target.value)}
                    />
                )}
            </Isian>
            <div className="pt-aksi">
                <button className="pt-tombol is-utama" disabled={menyimpan}>
                    Simpan keputusan
                </button>
                <Pesan pesan={pesan} />
            </div>
        </form>
    );
}

function FormKemajuan({
    p,
    bisaMundur,
}: {
    p: ProjectDetailItem;
    bisaMundur: boolean;
}) {
    const sekarang = p.statusPelaksanaan ?? 'DIRENCANAKAN';
    const [status, setStatus] = useState<StatusKerja>(sekarang);
    const [progres, setProgres] = useState(Math.min(99, p.progres ?? 0));
    const { menyimpan, pesan, simpan } = useSimpan();

    return (
        <form
            id="kemajuan"
            className="pt-form"
            onSubmit={(e) => {
                e.preventDefault();
                simpan(pelaksanaan(p.id).url, {
                    statusPelaksanaan: status,
                    progres: status === 'SELESAI' ? 100 : progres,
                });
            }}
        >
            <h2>Perbarui kemajuan</h2>
            <Pilihan
                judul="Keadaan di lapangan"
                nilai={status}
                onUbah={setStatus}
                pilihan={URUTAN.map((nilai, i) => ({
                    nilai,
                    teks: PELAKSANAAN[nilai].teks,
                    mati: !bisaMundur && i < URUTAN.indexOf(sekarang),
                }))}
            />
            {status === 'SEDANG_BERJALAN' && (
                <Isian label={`Sudah ${progres}%`}>
                    {(a) => (
                        <input
                            {...a}
                            type="range"
                            min={0}
                            max={99}
                            value={progres}
                            onChange={(e) => setProgres(Number(e.target.value))}
                        />
                    )}
                </Isian>
            )}
            <div className="pt-aksi">
                <button className="pt-tombol is-utama" disabled={menyimpan}>
                    Simpan kemajuan
                </button>
                <Pesan pesan={pesan} />
            </div>
        </form>
    );
}

export default function ProyekShow({
    today,
    isAdmin,
    access,
    canValidatePermit,
    canUpdateProgress,
    project: p,
    conflicts,
    aspalDilindungiSampai,
    qrDataUri,
    publicDetailAvailable,
    publicUrl,
}: ProjectDetailProps) {
    const penuh = access === 'full';
    const status = p.statusPelaksanaan && PELAKSANAAN[p.statusPelaksanaan];
    const tampilPublik = p.statusIzin === 'BERIZIN' && publicDetailAvailable;

    return (
        <>
            <Head title={`${p.nama}, ${p.ruasJalan}`} />
            <Kepala
                kembali={{ teks: 'Semua proyek', href: '/proyek' }}
                status={status ?? undefined}
                judul={p.ruasJalan}
                keterangan={`${p.nama} oleh ${labelInstansi(p.instansi)}`}
            >
                {penuh && (
                    <Link href={`/proyek/${p.id}/edit`} className="pt-tombol">
                        Ubah proyek
                    </Link>
                )}
            </Kepala>

            {p.statusIzin === 'PERLU_REVISI' && p.catatanAdmin && (
                <section className="pt-bagian is-putih">
                    <p className="pt-catatan is-salah">
                        <b>Perbaiki pengajuan ini.</b> {p.catatanAdmin}
                    </p>
                </section>
            )}

            {penuh &&
                !canValidatePermit &&
                p.statusIzin !== 'BERIZIN' &&
                p.dokumenKurang.length > 0 && (
                    <section className="pt-bagian is-putih">
                        <p className="pt-catatan">
                            <b>Lengkapi dokumen izin.</b> Belum ada:{' '}
                            {p.dokumenKurang.join(', ')}.{' '}
                            <Link
                                href={`/proyek/${p.id}/edit`}
                                className="pt-tautan"
                            >
                                Lengkapi
                            </Link>
                        </p>
                    </section>
                )}

            <dl className="pb-fakta">
                <div>
                    <dt>Jadwal</dt>
                    <dd>{rentang(p.tanggalMulai, p.tanggalSelesai)}</dd>
                </div>
                {penuh && (
                    <div>
                        <dt>Kemajuan</dt>
                        <dd>
                            {p.progres ?? 0}%
                            <Progres nilai={p.progres ?? 0} />
                        </dd>
                    </div>
                )}
                {p.statusIzin && (
                    <div>
                        <dt>Izin</dt>
                        <dd>
                            {IZIN[p.statusIzin].teks}
                            {p.izinBlockedReason && <small>Tertahan</small>}
                        </dd>
                    </div>
                )}
                <div>
                    <dt>Akses jalan</dt>
                    <dd>{p.dampakLabel ?? 'Belum diisi'}</dd>
                </div>
            </dl>

            <section aria-label="Lokasi pekerjaan">
                <PetaPetugas
                    hariIni={today}
                    proyek={[p]}
                    konflik={conflicts}
                    terpilih={p.id}
                    onPilih={() => undefined}
                />
            </section>

            {conflicts.length > 0 && (
                <section className="pt-bagian">
                    <h2>Konflik dengan instansi lain</h2>
                    <ul>
                        {conflicts.map((k) => (
                            <Baris
                                key={k.id}
                                href={`/rekomendasi/${k.id}`}
                                kiri={{
                                    kecil: STATUS_KONFLIK[k.status],
                                    teks: labelInstansi(
                                        k.projectAId === p.id
                                            ? k.instansiB
                                            : k.instansiA,
                                    ),
                                }}
                                judul={JENIS_KONFLIK[k.tipe].teks}
                                isi={`${k.ringkasanWaktu}, jarak ${k.jarakM} m`}
                            />
                        ))}
                    </ul>
                </section>
            )}

            {(canValidatePermit || canUpdateProgress) && (
                <section className="pt-bagian is-putih pt-dua">
                    {canValidatePermit && <FormIzin key={p.statusIzin} p={p} />}
                    {canUpdateProgress && (
                        <FormKemajuan
                            key={`${p.statusPelaksanaan}-${p.progres}`}
                            p={p}
                            bisaMundur={isAdmin}
                        />
                    )}
                </section>
            )}

            <section className="pt-bagian">
                <details>
                    <summary>Rincian proyek</summary>
                    <div className="pt-rinci">
                        <dl className="pt-data">
                            <dt>Jenis pekerjaan</dt>
                            <dd>{p.jenisLabel}</dd>
                            <dt>Kelurahan</dt>
                            <dd>{p.kelurahan.join(', ')}</dd>
                            {p.caraKerja.map(({ label, nilai }) => (
                                <div key={label} className="contents">
                                    <dt>{label}</dt>
                                    <dd>{nilai}</dd>
                                </div>
                            ))}
                            {p.picNama && (
                                <>
                                    <dt>Penanggung jawab</dt>
                                    <dd>
                                        {p.picNama}
                                        {p.picKontak && `, ${p.picKontak}`}
                                    </dd>
                                </>
                            )}
                            {aspalDilindungiSampai && (
                                <>
                                    <dt>Aspal dilindungi sampai</dt>
                                    <dd>
                                        {tanggalSingkat(aspalDilindungiSampai)}
                                    </dd>
                                </>
                            )}
                        </dl>
                    </div>
                </details>
                {penuh && (
                    <details>
                        <summary>Halaman untuk warga</summary>
                        <div className="pt-rinci">
                            {tampilPublik && qrDataUri ? (
                                <>
                                    <p>
                                        Pasang kode ini di lokasi supaya warga
                                        bisa membaca kabarnya.
                                    </p>
                                    <img
                                        src={qrDataUri}
                                        alt={`Kode QR ${p.nama}`}
                                        className="size-48"
                                    />
                                    <div className="pt-aksi">
                                        <a
                                            href={publicUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="pt-tombol"
                                        >
                                            Lihat halaman
                                        </a>
                                        <a
                                            href={qrDataUri}
                                            download={`qr-${p.id}.svg`}
                                            className="pt-tombol"
                                        >
                                            Unduh kode QR
                                        </a>
                                    </div>
                                </>
                            ) : (
                                <p>
                                    {p.statusIzin === 'BERIZIN'
                                        ? 'Pekerjaan ini sudah lama selesai, jadi tidak lagi tampil untuk warga.'
                                        : 'Tampil untuk warga setelah izin keluar.'}
                                </p>
                            )}
                        </div>
                    </details>
                )}
            </section>
        </>
    );
}
