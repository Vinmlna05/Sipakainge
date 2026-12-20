import { Head, router, useForm, usePoll } from '@inertiajs/react';
import { useState } from 'react';
import { AiMenyusun } from '@/components/petugas/ai-menyusun';
import { Dialog, Isian, Kepala, Pilihan } from '@/components/petugas/bagian';
import {
    JENIS_KONFLIK,
    STATUS_KONFLIK,
} from '@/components/petugas/data-petugas';
import { JalanTengah } from '@/components/petugas/jalan-tengah';
import { PetaPetugas } from '@/components/petugas/peta-petugas';
import {
    Butir,
    Dasar,
    DuaJadwal,
    DuaPilihan,
    judulJarak,
    SIKAP,
    teksPendapat,
} from '@/components/petugas/rincian-konflik';
import { labelInstansi } from '@/lib/instansi';
import { warnaKonflik } from '@/lib/keadaan-peta';
import { JEDA_POLLING } from '@/lib/polling';
import {
    ajukan,
    buatUlang,
    mintaPenyesuaian,
    pendapat,
    setujui,
    terapkanJadwal,
} from '@/routes/rekomendasi';
import type {
    PendapatInstansi,
    PerspectiveData,
    RekomendasiProps,
} from '@/types/sipakainge';

/** Satu kalimat: apa yang harus terjadi sekarang. */
function langkahSekarang({
    conflict,
    coordination,
    jalanTengah,
    permissions,
}: RekomendasiProps): string {
    const opsi = `Opsi ${coordination.option}${jalanTengah?.data && !jalanTengah.terbuka ? ' dengan syarat jalan tengah' : ''}`;

    if (conflict.status === 'TERSELESAIKAN')
        return 'Konflik ini sudah selesai.';
    if (conflict.status === 'DISEPAKATI') {
        return permissions.canApplySchedule
            ? 'Semua pihak sepakat. Terapkan jadwal baru Anda.'
            : `Semua pihak sepakat memakai ${opsi}.`;
    }
    if (coordination.adjustmentPending) {
        return permissions.canSubmit
            ? 'Ada yang minta perubahan. Pilih lagi lalu ajukan ulang.'
            : 'Menunggu usulan yang diperbarui.';
    }
    if (coordination.active) {
        return permissions.canApprove
            ? `${coordination.submittedByLabel} mengusulkan ${opsi}. Setuju?`
            : `${opsi} sudah diusulkan. Menunggu jawaban pihak lain.`;
    }

    return 'Pilih satu cara, lalu ajukan ke instansi lain.';
}

function SudutPandang({ data }: { data: PerspectiveData }) {
    return (
        <>
            <p>{data.ringkasan}</p>
            <Butir judul="Utamakan" isi={data.prioritas} />
            <Butir judul="Waspadai" isi={data.risiko} />
            <Butir judul="Langkah Anda" isi={data.langkahUntukPeran} />
            <Butir
                judul="Tanyakan ke pihak lain"
                isi={data.pertanyaanUntukPihakLain}
            />
        </>
    );
}

function FormPendapat({
    idKonflik,
    instansi,
    tersimpan,
    adaJalanTengah,
}: {
    idKonflik: string;
    instansi: string;
    tersimpan: PendapatInstansi | undefined;
    adaJalanTengah: boolean;
}) {
    const form = useForm({
        sikap: tersimpan?.sikap ?? '',
        catatan: tersimpan?.catatan ?? '',
    });

    return (
        <form
            className="pt-form"
            onSubmit={(e) => {
                e.preventDefault();
                form.post(pendapat(idKonflik).url, {
                    preserveScroll: true,
                    onSuccess: () => form.setDefaults(),
                });
            }}
        >
            <Pilihan
                judul={`Pendapat ${instansi}`}
                nilai={form.data.sikap}
                onUbah={(sikap) => form.setData('sikap', sikap)}
                pilihan={Object.entries(SIKAP).map(([nilai, teks]) => ({
                    nilai,
                    teks,
                }))}
            />
            {form.errors.sikap && (
                <p className="pt-salah">{form.errors.sikap}</p>
            )}
            <Isian
                label="Catatan"
                bantuan="Dibaca AI bila kedua instansi belum sepakat. Jangan menulis nama atau nomor telepon."
                galat={form.errors.catatan}
            >
                {(a) => (
                    <textarea
                        {...a}
                        maxLength={500}
                        value={form.data.catatan}
                        onChange={(e) =>
                            form.setData('catatan', e.target.value)
                        }
                    />
                )}
            </Isian>
            <div className="pt-aksi">
                <button
                    className="pt-tombol is-utama"
                    disabled={
                        form.processing || !form.data.sikap || !form.isDirty
                    }
                >
                    Simpan pendapat
                </button>
                {form.recentlySuccessful && <p role="status">Tersimpan.</p>}
                {adaJalanTengah && (
                    <a className="pt-tautan" href="#jalan-tengah">
                        Lihat jalan tengah
                    </a>
                )}
            </div>
        </form>
    );
}

function DialogPerubahan({
    idKonflik,
    onTutup,
}: {
    idKonflik: string;
    onTutup: () => void;
}) {
    const form = useForm({ alasan: '' });

    return (
        <Dialog judul="Minta perubahan" onTutup={onTutup}>
            <form
                className="pt-form"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.post(mintaPenyesuaian(idKonflik).url, {
                        preserveScroll: true,
                        onSuccess: onTutup,
                    });
                }}
            >
                <Isian
                    label="Apa yang perlu diubah?"
                    bantuan="Dibaca AI bila kedua instansi belum sepakat. Jangan menulis nama atau nomor telepon."
                    galat={form.errors.alasan}
                >
                    {(a) => (
                        <textarea
                            {...a}
                            required
                            minLength={3}
                            maxLength={500}
                            value={form.data.alasan}
                            onChange={(e) =>
                                form.setData('alasan', e.target.value)
                            }
                        />
                    )}
                </Isian>
                <div className="pt-aksi">
                    <button
                        className="pt-tombol is-utama"
                        disabled={form.processing}
                    >
                        Kirim
                    </button>
                    <button
                        type="button"
                        className="pt-tombol"
                        onClick={onTutup}
                    >
                        Batal
                    </button>
                </div>
            </form>
        </Dialog>
    );
}

export default function RekomendasiShow(props: RekomendasiProps) {
    // Tanpa `recommendation` dan `perspective`: keduanya bisa memanggil Gemini.
    usePoll(
        JEDA_POLLING,
        {
            only: [
                'conflict',
                'coordination',
                'reviews',
                'jalanTengah',
                'permissions',
                'applyPreview',
                'reviewsNotifications',
                'notifications',
            ],
        },
        { background: 'pause' },
    );

    const {
        today,
        conflict,
        recommendation,
        perspective,
        reviews,
        jalanTengah,
        coordination,
        permissions,
        applyPreview,
        reviewsNotifications,
    } = props;
    const [pilihan, setPilihan] = useState<1 | 2>(1);
    const [mengirim, setMengirim] = useState(false);
    const [menyusun, setMenyusun] = useState(false);
    const [dialog, setDialog] = useState<'ubah' | 'terapkan' | null>(null);

    const inti = recommendation?.data ?? null;
    const validasi = recommendation?.validasiAlgoritma;
    // Usulan yang sedang berjalan menentukan pilihan yang disorot.
    const opsi = permissions.canSubmit
        ? pilihan
        : (coordination.option ?? pilihan);

    const kirim = (url: string, data: Record<string, number> = {}) =>
        router.post(url, data, {
            preserveScroll: true,
            onStart: () => setMengirim(true),
            onFinish: () => setMengirim(false),
            onSuccess: () => setDialog(null),
        });

    const susunUlang = () =>
        router.post(
            buatUlang(conflict.id).url,
            {},
            {
                preserveScroll: true,
                onStart: () => setMenyusun(true),
                onFinish: () => setMenyusun(false),
            },
        );
    // Dua proyek bisa milik instansi yang sama.
    const pihak = [conflict.projectA, conflict.projectB].filter(
        (p, i, semua) =>
            semua.findIndex((q) => q.instansi === p.instansi) === i,
    );
    const aiBekerja = menyusun || !recommendation;

    return (
        <>
            <Head title={`Konflik ${conflict.ruasJalan}`} />
            <Kepala
                kembali={{ teks: 'Semua konflik', href: '/konflik' }}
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
                <h2>{langkahSekarang(props)}</h2>
                {aiBekerja ? (
                    <AiMenyusun idKonflik={conflict.id} />
                ) : inti ? (
                    <DuaPilihan
                        inti={inti}
                        nilai={opsi}
                        onUbah={setPilihan}
                        terkunci={!permissions.canSubmit}
                    />
                ) : (
                    <p className="pt-kosong" role="status">
                        {recommendation?.error ??
                            'Saran belum bisa dibuat. Coba lagi.'}
                    </p>
                )}
                {!aiBekerja && validasi?.konflikBaru && (
                    <p className="pt-catatan is-salah mt-5">
                        Opsi 2 belum sepenuhnya aman.{' '}
                        {validasi.rincian.join(' ')}
                    </p>
                )}
                {!aiBekerja && recommendation?.stale && (
                    <p className="pt-catatan mt-5">
                        Data proyek sudah berubah. Buat saran baru supaya
                        sesuai.
                    </p>
                )}

                <div className="pt-aksi mt-6">
                    {permissions.canSubmit && (
                        <button
                            type="button"
                            className="pt-tombol is-utama"
                            disabled={mengirim || aiBekerja || !inti}
                            onClick={() =>
                                kirim(ajukan(conflict.id).url, { option: opsi })
                            }
                        >
                            Ajukan Opsi {opsi}
                        </button>
                    )}
                    {permissions.canApprove && (
                        <button
                            type="button"
                            className="pt-tombol is-utama"
                            disabled={mengirim}
                            onClick={() => kirim(setujui(conflict.id).url)}
                        >
                            Setuju
                        </button>
                    )}
                    {permissions.canRequestAdjustment && (
                        <button
                            type="button"
                            className="pt-tombol"
                            disabled={mengirim}
                            onClick={() => setDialog('ubah')}
                        >
                            Minta perubahan
                        </button>
                    )}
                    {permissions.canApplySchedule && (
                        <button
                            type="button"
                            className="pt-tombol is-utama"
                            disabled={mengirim}
                            onClick={() => setDialog('terapkan')}
                        >
                            Terapkan jadwal baru
                        </button>
                    )}
                    {recommendation && permissions.canRegenerate && (
                        <button
                            type="button"
                            className="pt-tombol"
                            disabled={mengirim || menyusun}
                            onClick={susunUlang}
                        >
                            {menyusun ? 'Menyusun…' : 'Buat saran baru'}
                        </button>
                    )}
                </div>
                {recommendation && !aiBekerja && (
                    <p className="mt-4">
                        {recommendation.badge}. Ini hanya saran, keputusan tetap
                        di tangan Anda.
                    </p>
                )}
                {recommendation && !aiBekerja && (
                    <Dasar dasar={recommendation.dasar} />
                )}
            </section>

            {jalanTengah && (
                <JalanTengah
                    idKonflik={conflict.id}
                    isi={jalanTengah}
                    bisaMengajukan={permissions.canSubmit}
                    sibuk={mengirim || aiBekerja}
                />
            )}

            <section className="pt-bagian">
                <h2>{judulJarak(conflict)}</h2>
                <DuaJadwal k={conflict} />
            </section>

            <section aria-label="Lokasi konflik">
                <PetaPetugas
                    hariIni={today}
                    proyek={[conflict.projectA, conflict.projectB]}
                    konflik={[conflict]}
                    terpilih={conflict.projectAId}
                    onPilih={() => undefined}
                />
            </section>

            <section className="pt-bagian">
                <details open={coordination.active}>
                    <summary>Jawaban instansi</summary>
                    <div className="pt-rinci">
                        <dl className="pt-data">
                            {[
                                [conflict.projectA, conflict.contactA] as const,
                                [conflict.projectB, conflict.contactB] as const,
                            ].map(([p, kontak]) => {
                                const jawab = reviews.find(
                                    (r) => r.instansi === p.instansi,
                                );

                                return (
                                    <div key={p.id} className="contents">
                                        <dt>{p.instansiLabel}</dt>
                                        <dd>
                                            {jawab?.statusLabel ??
                                                'Belum ada usulan'}
                                            {jawab?.alasan &&
                                                `: ${jawab.alasan}`}
                                            {kontak.nama && (
                                                <p className="font-normal">
                                                    {kontak.nama},{' '}
                                                    {kontak.kontak}
                                                </p>
                                            )}
                                        </dd>
                                    </div>
                                );
                            })}
                        </dl>
                        <Butir
                            judul="Riwayat"
                            isi={reviewsNotifications.map(
                                (n) => `${n.waktuLabel}: ${n.pesan}`,
                            )}
                        />
                    </div>
                </details>

                <details open={permissions.canGiveOpinion}>
                    <summary>Pendapat instansi</summary>
                    <div className="pt-rinci">
                        <dl className="pt-data">
                            {pihak
                                .filter(
                                    (p) =>
                                        !permissions.canGiveOpinion ||
                                        p.instansi !==
                                            permissions.actorInstansi,
                                )
                                .map((p) => (
                                    <div key={p.id} className="contents">
                                        <dt>{p.instansiLabel}</dt>
                                        <dd>
                                            {teksPendapat(conflict, p.instansi)}
                                        </dd>
                                    </div>
                                ))}
                        </dl>
                        {permissions.canGiveOpinion && (
                            <FormPendapat
                                idKonflik={conflict.id}
                                instansi={permissions.actorRoleLabel}
                                tersimpan={
                                    conflict.pendapat[permissions.actorInstansi]
                                }
                                adaJalanTengah={jalanTengah !== null}
                            />
                        )}
                    </div>
                </details>

                {inti && (
                    <details>
                        <summary>Alasan di balik saran</summary>
                        <div className="pt-rinci">
                            <p>{inti.ringkasan}</p>
                            <Butir
                                judul="Langkah Opsi 1"
                                isi={inti.opsi1.langkah}
                            />
                            <Butir
                                judul="Syarat Opsi 1"
                                isi={inti.opsi1.syarat}
                            />
                            <Butir
                                judul="Urutan Opsi 2"
                                isi={inti.opsi2.urutanKerja.map(
                                    (u) =>
                                        `${labelInstansi(u.instansi)}: ${u.catatan}`,
                                )}
                            />
                            <Butir
                                judul="Pertimbangan"
                                isi={inti.pertimbangan.map(
                                    (p) => `${p.aspek}: ${p.catatan}`,
                                )}
                            />
                        </div>
                    </details>
                )}

                {perspective?.data && (
                    <details>
                        <summary>
                            Catatan untuk {permissions.actorRoleLabel}
                        </summary>
                        <div className="pt-rinci">
                            <SudutPandang data={perspective.data} />
                            <p>{perspective.badge}</p>
                        </div>
                    </details>
                )}
            </section>

            {dialog === 'ubah' && (
                <DialogPerubahan
                    idKonflik={conflict.id}
                    onTutup={() => setDialog(null)}
                />
            )}
            {dialog === 'terapkan' && applyPreview && (
                <Dialog
                    judul="Terapkan jadwal baru?"
                    onTutup={() => setDialog(null)}
                >
                    <dl className="pt-data">
                        <dt>Proyek</dt>
                        <dd>{applyPreview.projectNama}</dd>
                        <dt>Jadwal lama</dt>
                        <dd>{applyPreview.oldLabel}</dd>
                        <dt>Jadwal baru</dt>
                        <dd>{applyPreview.newLabel}</dd>
                    </dl>
                    <div className="pt-aksi mt-6">
                        <button
                            type="button"
                            className="pt-tombol is-utama"
                            disabled={mengirim}
                            onClick={() =>
                                kirim(terapkanJadwal(conflict.id).url)
                            }
                        >
                            Ya, terapkan
                        </button>
                        <button
                            type="button"
                            className="pt-tombol"
                            onClick={() => setDialog(null)}
                        >
                            Batal
                        </button>
                    </div>
                </Dialog>
            )}
        </>
    );
}
