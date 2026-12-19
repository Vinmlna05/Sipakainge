import { Head, Link, useForm } from '@inertiajs/react';
import { lazy, Suspense, useEffect, useId, useRef } from 'react';
import type { FormEvent } from 'react';
import { BatasGalatPeta } from '@/components/peta/batas-galat-peta';
import { Baris, Isian, Kepala } from '@/components/petugas/bagian';
import { JENIS_KONFLIK, rentang } from '@/components/petugas/data-petugas';
import { IsianCaraKerja } from '@/components/petugas/isian-cara-kerja';
import { labelInstansi } from '@/lib/instansi';
import type {
    ProjectConflictReport,
    ProjectFormProps,
} from '@/types/sipakainge';

const PilihKoridor = lazy(() => import('@/components/peta/pilih-koridor'));

/** Contoh isian mengikuti pekerjaan yang biasa dikerjakan tiap instansi. */
const CONTOH: Record<string, { nama: string; dampak: string }> = {
    DINAS_PU: {
        nama: 'Rehabilitasi jalan paket 1',
        dampak: 'Satu lajur ditutup, kendaraan bergantian',
    },
    PDAM: {
        nama: 'Penggantian pipa distribusi',
        dampak: 'Air mati di Gunung Sari pukul 09.00–15.00',
    },
    PLN: {
        nama: 'Pemasangan kabel tanah 20 kV',
        dampak: 'Listrik padam di Masale pukul 10.00–13.00',
    },
    ISP: {
        nama: 'Penarikan kabel fiber optik',
        dampak: 'Trotoar ditutup sebagian',
    },
};

function HasilPeriksa({
    laporan,
    onPakai,
}: {
    laporan: ProjectConflictReport;
    onPakai: (mulai: string, selesai: string) => void;
}) {
    const ref = useRef<HTMLElement>(null);
    const { conflicts, suggestions, savedProjectId, resolvedConflictIds } =
        laporan;

    // Tombol simpan ada di ujung bawah, sedangkan hasilnya di atas.
    useEffect(() => {
        ref.current?.scrollIntoView({ block: 'center' });
        ref.current?.focus({ preventScroll: true });
    }, [laporan]);

    return (
        <section
            ref={ref}
            tabIndex={-1}
            aria-live="polite"
            className="pt-bagian is-putih"
        >
            <h2>
                {conflicts.length > 0
                    ? `Tersimpan, tetapi ada ${conflicts.length} konflik`
                    : 'Tersimpan, tidak ada konflik'}
            </h2>
            {conflicts.length > 0 && (
                <ul>
                    {conflicts.map((k) => (
                        <Baris
                            key={k.id}
                            href={`/rekomendasi/${k.id}`}
                            kiri={{
                                kecil: 'Dengan',
                                teks: labelInstansi(
                                    k.projectAId === savedProjectId
                                        ? k.instansiB
                                        : k.instansiA,
                                ),
                            }}
                            judul={JENIS_KONFLIK[k.tipe].teks}
                            isi={`${k.ringkasanWaktu}, jarak ${k.jarakM} m`}
                        />
                    ))}
                </ul>
            )}
            {resolvedConflictIds.length > 0 && (
                <p>{resolvedConflictIds.length} konflik lama sudah selesai.</p>
            )}
            <div className="pt-aksi mt-5">
                {suggestions.map((s) => (
                    <button
                        key={s.tanggalMulai}
                        type="button"
                        className="pt-tombol is-utama"
                        title={s.catatan}
                        onClick={() =>
                            onPakai(s.tanggalMulai, s.tanggalSelesai)
                        }
                    >
                        Pakai {rentang(s.tanggalMulai, s.tanggalSelesai)}
                    </button>
                ))}
                <Link href={`/proyek/${savedProjectId}`} className="pt-tombol">
                    Lihat proyek
                </Link>
            </div>
            {suggestions.length > 0 && (
                <p className="mt-3">
                    Tanggal di atas bebas dari konflik. Simpan lagi setelah
                    memilihnya.
                </p>
            )}
        </section>
    );
}

export default function ProyekForm({
    mode,
    instansiLocked,
    initial,
    instansiOptions,
    jenisPerInstansi,
    dampakOptions,
    caraKerjaForm,
    kelurahanGroups,
    ruasJalan,
    zonaTerpakai,
    conflictReport,
}: ProjectFormProps) {
    const ubah = mode === 'edit';
    const idRuas = useId();
    const { data, setData, post, put, processing, errors } = useForm({
        nama: initial.nama,
        instansi: initial.instansi,
        jenisPekerjaan: initial.jenisPekerjaan,
        ruasJalan: initial.ruasJalan,
        kelurahan: initial.kelurahan,
        picNama: initial.picNama,
        picKontak: initial.picKontak,
        tanggalMulai: initial.tanggalMulai,
        tanggalSelesai: initial.tanggalSelesai,
        dampakAkses: initial.dampakAkses,
        dampakKeterangan: initial.dampakKeterangan ?? '',
        koridor: initial.koridor,
        caraKerja: initial.caraKerja,
        dokumen: initial.dokumen,
    });
    const jenis = jenisPerInstansi[data.instansi] ?? {};
    const contoh = CONTOH[data.instansi] ?? CONTOH.DINAS_PU;
    const galatKelurahan =
        errors.kelurahan ??
        Object.entries(errors).find(([k]) => k.startsWith('kelurahan.'))?.[1];
    const galatKoridor =
        errors.koridor ??
        Object.entries(errors).find(([k]) => k.startsWith('koridor.'))?.[1];

    const pilihRuas = (ruas: string) => {
        const saran = ruasJalan[ruas]?.kelurahan ?? [];
        setData({
            ...data,
            ruasJalan: ruas,
            kelurahan: [...new Set([...data.kelurahan, ...saran])],
        });
    };

    const kirim = (e: FormEvent) => {
        e.preventDefault();
        if (ubah) {
            put(`/proyek/${initial.id}`, { preserveScroll: true });
        } else {
            post('/proyek', { preserveScroll: true });
        }
    };

    return (
        <>
            <Head title={ubah ? 'Ubah proyek' : 'Tambah proyek'} />
            <Kepala
                kembali={
                    ubah
                        ? {
                              teks: 'Kembali ke proyek',
                              href: `/proyek/${initial.id}`,
                          }
                        : { teks: 'Semua proyek', href: '/proyek' }
                }
                judul={ubah ? 'Ubah proyek' : 'Tambah proyek'}
            />

            {conflictReport && (
                <HasilPeriksa
                    laporan={conflictReport}
                    onPakai={(mulai, selesai) =>
                        setData({
                            ...data,
                            tanggalMulai: mulai,
                            tanggalSelesai: selesai,
                        })
                    }
                />
            )}

            <form className="pt-bagian" onSubmit={kirim}>
                <div className="pt-form is-lebar">
                    <h2>Pekerjaan</h2>
                    {!instansiLocked && (
                        <Isian label="Instansi" galat={errors.instansi}>
                            {(a) => (
                                <select
                                    {...a}
                                    value={data.instansi}
                                    onChange={({ target: { value } }) =>
                                        setData({
                                            ...data,
                                            instansi: value,
                                            jenisPekerjaan: Object.keys(
                                                jenisPerInstansi[value],
                                            )[0],
                                        })
                                    }
                                >
                                    {Object.entries(instansiOptions).map(
                                        ([kode, teks]) => (
                                            <option key={kode} value={kode}>
                                                {teks}
                                            </option>
                                        ),
                                    )}
                                </select>
                            )}
                        </Isian>
                    )}
                    <div className="pt-form__baris">
                        <Isian
                            label="Jenis pekerjaan"
                            galat={errors.jenisPekerjaan}
                        >
                            {(a) => (
                                <select
                                    {...a}
                                    value={data.jenisPekerjaan}
                                    onChange={(e) =>
                                        setData(
                                            'jenisPekerjaan',
                                            e.target.value,
                                        )
                                    }
                                >
                                    {Object.entries(jenis).map(
                                        ([kode, teks]) => (
                                            <option key={kode} value={kode}>
                                                {teks}
                                            </option>
                                        ),
                                    )}
                                </select>
                            )}
                        </Isian>
                        <Isian label="Nama proyek" galat={errors.nama}>
                            {(a) => (
                                <input
                                    {...a}
                                    required
                                    maxLength={120}
                                    placeholder={contoh.nama}
                                    value={data.nama}
                                    onChange={(e) =>
                                        setData('nama', e.target.value)
                                    }
                                />
                            )}
                        </Isian>
                    </div>

                    <h2 className="mt-6">Lokasi</h2>
                    <div className="pt-form__baris">
                        <Isian label="Nama jalan" galat={errors.ruasJalan}>
                            {(a) => (
                                <>
                                    <input
                                        {...a}
                                        required
                                        maxLength={160}
                                        list={idRuas}
                                        placeholder="Jl. Aroepala"
                                        value={data.ruasJalan}
                                        onChange={(e) =>
                                            pilihRuas(e.target.value)
                                        }
                                    />
                                    <datalist id={idRuas}>
                                        {Object.keys(ruasJalan).map((ruas) => (
                                            <option key={ruas} value={ruas} />
                                        ))}
                                    </datalist>
                                </>
                            )}
                        </Isian>
                        <Isian label="Kelurahan" galat={galatKelurahan}>
                            {(a) => (
                                <>
                                    <select
                                        {...a}
                                        value=""
                                        onChange={(e) =>
                                            setData('kelurahan', [
                                                ...data.kelurahan,
                                                e.target.value,
                                            ])
                                        }
                                    >
                                        <option value="" disabled>
                                            Tambah kelurahan
                                        </option>
                                        {kelurahanGroups.map((g) => (
                                            <optgroup
                                                key={g.kecamatan}
                                                label={`Kec. ${g.kecamatan}`}
                                            >
                                                {g.kelurahan
                                                    .filter(
                                                        (k) =>
                                                            !data.kelurahan.includes(
                                                                k,
                                                            ),
                                                    )
                                                    .map((k) => (
                                                        <option
                                                            key={k}
                                                            value={k}
                                                        >
                                                            {k}
                                                        </option>
                                                    ))}
                                            </optgroup>
                                        ))}
                                    </select>
                                    {data.kelurahan.length > 0 && (
                                        <span className="pt-kel">
                                            {data.kelurahan.map((k) => (
                                                <button
                                                    key={k}
                                                    type="button"
                                                    aria-label={`Hapus kelurahan ${k}`}
                                                    onClick={() =>
                                                        setData(
                                                            'kelurahan',
                                                            data.kelurahan.filter(
                                                                (x) => x !== k,
                                                            ),
                                                        )
                                                    }
                                                >
                                                    {k} ×
                                                </button>
                                            ))}
                                        </span>
                                    )}
                                </>
                            )}
                        </Isian>
                    </div>
                    <div className="pt-form__peta">
                        <BatasGalatPeta onGalat={() => undefined}>
                            <Suspense
                                fallback={
                                    <p className="pt-kosong">Memuat peta…</p>
                                }
                            >
                                <PilihKoridor
                                    titik={data.koridor}
                                    onUbah={(koridor) =>
                                        setData('koridor', koridor)
                                    }
                                    zona={zonaTerpakai}
                                    pusat={ruasJalan[data.ruasJalan]?.pusat}
                                />
                            </Suspense>
                        </BatasGalatPeta>
                    </div>
                    {galatKoridor && (
                        <p role="alert" className="pt-salah">
                            {galatKoridor}
                        </p>
                    )}

                    <h2 className="mt-6">Jadwal</h2>
                    <div className="pt-form__baris">
                        <Isian label="Mulai" galat={errors.tanggalMulai}>
                            {(a) => (
                                <input
                                    {...a}
                                    type="date"
                                    required
                                    value={data.tanggalMulai}
                                    onChange={(e) =>
                                        setData('tanggalMulai', e.target.value)
                                    }
                                />
                            )}
                        </Isian>
                        <Isian label="Selesai" galat={errors.tanggalSelesai}>
                            {(a) => (
                                <input
                                    {...a}
                                    type="date"
                                    required
                                    min={data.tanggalMulai}
                                    value={data.tanggalSelesai}
                                    onChange={(e) =>
                                        setData(
                                            'tanggalSelesai',
                                            e.target.value,
                                        )
                                    }
                                />
                            )}
                        </Isian>
                    </div>

                    <IsianCaraKerja
                        instansi={data.instansi}
                        bahan={caraKerjaForm}
                        nilai={data.caraKerja}
                        dokumen={data.dokumen}
                        galat={errors as Record<string, string | undefined>}
                        onUbah={(nilai) => setData('caraKerja', nilai)}
                        onDokumen={(nilai) => setData('dokumen', nilai)}
                    />

                    <h2 className="mt-6">Untuk warga</h2>
                    <div className="pt-form__baris">
                        <Isian label="Akses jalan" galat={errors.dampakAkses}>
                            {(a) => (
                                <select
                                    {...a}
                                    value={data.dampakAkses}
                                    onChange={(e) =>
                                        setData('dampakAkses', e.target.value)
                                    }
                                >
                                    {Object.entries(dampakOptions).map(
                                        ([kode, teks]) => (
                                            <option key={kode} value={kode}>
                                                {teks}
                                            </option>
                                        ),
                                    )}
                                </select>
                            )}
                        </Isian>
                        <Isian
                            label="Keterangan (boleh kosong)"
                            galat={errors.dampakKeterangan}
                            bantuan={`Contoh: ${contoh.dampak}`}
                        >
                            {(a) => (
                                <input
                                    {...a}
                                    maxLength={140}
                                    value={data.dampakKeterangan}
                                    onChange={(e) =>
                                        setData(
                                            'dampakKeterangan',
                                            e.target.value,
                                        )
                                    }
                                />
                            )}
                        </Isian>
                    </div>

                    <h2 className="mt-6">Penanggung jawab</h2>
                    <div className="pt-form__baris">
                        <Isian label="Nama" galat={errors.picNama}>
                            {(a) => (
                                <input
                                    {...a}
                                    required
                                    maxLength={100}
                                    value={data.picNama}
                                    onChange={(e) =>
                                        setData('picNama', e.target.value)
                                    }
                                />
                            )}
                        </Isian>
                        <Isian
                            label="Nomor telepon"
                            galat={errors.picKontak}
                            bantuan="Tidak tampil untuk warga"
                        >
                            {(a) => (
                                <input
                                    {...a}
                                    required
                                    type="tel"
                                    maxLength={30}
                                    value={data.picKontak}
                                    onChange={(e) =>
                                        setData('picKontak', e.target.value)
                                    }
                                />
                            )}
                        </Isian>
                    </div>

                    <div className="pt-aksi mt-4">
                        <button
                            className="pt-tombol is-utama"
                            disabled={processing}
                        >
                            {processing ? 'Menyimpan…' : 'Simpan dan periksa'}
                        </button>
                        {Object.keys(errors).length > 0 && (
                            <p role="alert" className="pt-salah">
                                Ada isian yang perlu diperbaiki.
                            </p>
                        )}
                    </div>
                </div>
            </form>
        </>
    );
}
