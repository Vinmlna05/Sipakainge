import { Head, Link } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import type { Kelurahan } from '@/components/landing/landing-data';
import { Panah } from '@/components/landing/landing-parts';
import { KerangkaPublik } from '@/components/publik/kerangka-publik';
import { PetaPublik } from '@/components/publik/peta-publik';
import {
    cocokCari,
    STATUS,
    tanggalPenting,
    tanggalSingkat,
    TAUTAN_ADUAN,
} from '@/components/publik/publik-data';
import type {
    PekerjaanPublik,
    StatusPublik,
} from '@/components/publik/publik-data';
import { proyek } from '@/routes/publik';

const TANYA_JAWAB = [
    {
        tanya: 'Kenapa jalan digali berulang?',
        jawab: 'Karena jadwal tiap instansi sering tidak disamakan. Sipakainge membantu mereka menggali sekali saja.',
    },
    {
        tanya: 'Kenapa pekerjaan di dekat saya tidak ada?',
        jawab: 'Hanya pekerjaan yang sudah berizin yang tampil di sini.',
    },
    {
        tanya: 'Ke mana melapor kalau ada masalah?',
        jawab: (
            <>
                Lewat{' '}
                <a href={TAUTAN_ADUAN} target="_blank" rel="noreferrer">
                    halaman aduan Lontara+
                </a>
                . Sebutkan nama jalan dan kelurahannya.
            </>
        ),
    },
];

const PILIHAN_STATUS: { nilai: StatusPublik | ''; teks: string }[] = [
    { nilai: '', teks: 'Semua' },
    { nilai: 'berjalan', teks: 'Dikerjakan' },
    { nilai: 'segera', teks: 'Segera' },
    { nilai: 'selesai', teks: 'Selesai' },
];

function kelurahanAwal(daftar: Kelurahan[]): string {
    const id = new URLSearchParams(window.location.search).get('kel') ?? '';

    return daftar.some((k) => k.id === id) ? id : '';
}

function BarisPekerjaan({ p }: { p: PekerjaanPublik }) {
    const { label, tanggal } = tanggalPenting(p);

    return (
        <li>
            <Link href={proyek(p.id)} className="pb-baris">
                <span className="pb-baris__tgl" data-status={p.status}>
                    <small>{label}</small>
                    {tanggalSingkat(tanggal)}
                </span>
                <span className="pb-baris__isi">
                    <b>{p.ruas}</b>
                    <span>
                        {p.nama} · {p.instansi}
                    </span>
                </span>
                {p.dampak !== 'TIDAK_ADA' && p.status !== 'selesai' && (
                    <span className="pb-dampak">{p.dampakLabel}</span>
                )}
                <Panah />
            </Link>
        </li>
    );
}

/** Satu jawaban terbuka; yang lain menutup dengan gerakan yang sama. */
function TanyaJawab() {
    const [terbuka, setTerbuka] = useState<number | null>(null);

    return TANYA_JAWAB.map(({ tanya, jawab }, i) => {
        const buka = terbuka === i;

        return (
            <div key={tanya} className="pb-tanya__butir">
                <h3>
                    <button
                        type="button"
                        id={`tanya-${i}`}
                        aria-expanded={buka}
                        aria-controls={`jawab-${i}`}
                        onClick={() => setTerbuka(buka ? null : i)}
                    >
                        {tanya}
                        <i aria-hidden="true" />
                    </button>
                </h3>
                <div
                    id={`jawab-${i}`}
                    role="region"
                    aria-labelledby={`tanya-${i}`}
                    className="pb-tanya__jawab"
                    inert={!buka}
                >
                    <p>{jawab}</p>
                </div>
            </div>
        );
    });
}

export default function Publik({
    kelurahan,
    pekerjaan,
}: {
    kelurahan: Kelurahan[];
    pekerjaan: PekerjaanPublik[];
}) {
    const [kel, setKel] = useState(() => kelurahanAwal(kelurahan));
    const [status, setStatus] = useState<StatusPublik | ''>('');
    const [cari, setCari] = useState('');
    const [pilihan, setPilihan] = useState<string | null>(null);

    const perKecamatan = useMemo(() => {
        const grup = new Map<string, Kelurahan[]>();
        for (const k of kelurahan) {
            grup.set(k.kecamatan, [...(grup.get(k.kecamatan) ?? []), k]);
        }

        return [...grup].sort(([a], [b]) => a.localeCompare(b, 'id'));
    }, [kelurahan]);

    const tampil = useMemo(
        () =>
            pekerjaan.filter(
                (p) =>
                    (!kel || p.kelurahanIds.includes(kel)) &&
                    (!status || p.status === status) &&
                    cocokCari(p, cari),
            ),
        [pekerjaan, kel, status, cari],
    );
    const berjalan = pekerjaan.filter((p) => p.status === 'berjalan').length;
    // Pekerjaan teratas langsung dibuka agar kota terlihat dalam 3D.
    const terpilih = tampil.find((p) => p.id === pilihan) ?? tampil[0];

    const pilihKelurahan = (id: string) => {
        setKel(id);
        setPilihan(null);
        const url = new URL(window.location.href);
        if (id) {
            url.searchParams.set('kel', id);
        } else {
            url.searchParams.delete('kel');
        }
        // State milik Inertia ikut dibawa agar tombol kembali tetap berfungsi.
        window.history.replaceState(window.history.state, '', url);
    };

    return (
        <KerangkaPublik
            menu={[
                { teks: 'Beranda', href: '/' },
                { teks: 'Peta', href: '/publik', aktif: true },
                { teks: 'Daftar', href: '#daftar' },
                { teks: 'Tanya', href: '#tanya' },
            ]}
            judul={
                <>
                    <p className="pb-judul__angka">
                        <b>{berjalan}</b>
                        <span>jalan sedang dikerjakan</span>
                    </p>
                    <h1>Kabar jalan</h1>
                    <p className="pb-simulasi">
                        Data simulasi bukan informasi aktual
                    </p>
                </>
            }
        >
            <Head title="Kabar jalan Makassar" />

            <div className="pb-saring">
                <div role="group" aria-label="Status pekerjaan">
                    {PILIHAN_STATUS.map(({ nilai, teks }) => (
                        <button
                            key={teks}
                            type="button"
                            aria-pressed={status === nilai}
                            onClick={() => {
                                setStatus(nilai);
                                setPilihan(null);
                            }}
                        >
                            {nilai && (
                                <i
                                    style={{
                                        backgroundColor: STATUS[nilai].warna,
                                    }}
                                />
                            )}
                            {teks}
                        </button>
                    ))}
                </div>
                <select
                    aria-label="Kelurahan"
                    value={kel}
                    onChange={(e) => pilihKelurahan(e.target.value)}
                >
                    <option value="">Semua kelurahan</option>
                    {perKecamatan.map(([kecamatan, daftar]) => (
                        <optgroup key={kecamatan} label={`Kec. ${kecamatan}`}>
                            {daftar.map((k) => (
                                <option key={k.id} value={k.id}>
                                    {k.nama}
                                </option>
                            ))}
                        </optgroup>
                    ))}
                </select>
                <input
                    type="search"
                    aria-label="Cari nama jalan"
                    placeholder="Cari nama jalan"
                    value={cari}
                    onChange={(e) => {
                        setCari(e.target.value);
                        setPilihan(null);
                    }}
                />
            </div>

            <section aria-label="Peta pekerjaan jalan">
                <PetaPublik
                    pekerjaan={tampil}
                    terpilih={terpilih?.id ?? null}
                    onPilih={setPilihan}
                >
                    {terpilih && (
                        <Link
                            href={proyek(terpilih.id)}
                            className="pb-peta__kartu"
                        >
                            <span>
                                <b>{terpilih.ruas}</b>
                                {tanggalPenting(terpilih).label}{' '}
                                {tanggalSingkat(
                                    tanggalPenting(terpilih).tanggal,
                                )}
                            </span>
                            <Panah />
                        </Link>
                    )}
                </PetaPublik>
            </section>

            <section id="daftar" className="pb-daftar" aria-live="polite">
                <h2>Daftar pekerjaan</h2>
                {tampil.length > 0 ? (
                    <ul>
                        {tampil.map((p) => (
                            <BarisPekerjaan key={p.id} p={p} />
                        ))}
                    </ul>
                ) : (
                    <div className="pb-kosong">
                        <img src="/landing/kerucut.webp" alt="" />
                        <p>Tidak ada pekerjaan jalan di sini.</p>
                        <button
                            type="button"
                            onClick={() => {
                                pilihKelurahan('');
                                setStatus('');
                                setCari('');
                            }}
                        >
                            Lihat semua
                        </button>
                    </div>
                )}
            </section>

            <section id="tanya" className="pb-tanya">
                <h2>Tanya jawab</h2>
                <TanyaJawab />
            </section>
        </KerangkaPublik>
    );
}
