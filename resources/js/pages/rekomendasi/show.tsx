import { Head, router, useForm, usePoll } from '@inertiajs/react';
import { useState } from 'react';
import { AiMenyusun } from '@/components/petugas/ai-menyusun';
import { Dialog, Isian, Kepala, Pilihan } from '@/components/petugas/bagian';
import {
    JENIS_KONFLIK,
    rentang,
    selisihHari,
    STATUS_KONFLIK,
} from '@/components/petugas/data-petugas';
import { PetaPetugas } from '@/components/petugas/peta-petugas';
import { labelInstansi } from '@/lib/instansi';
import { warnaKonflik } from '@/lib/keadaan-peta';
import { JEDA_POLLING } from '@/lib/polling';
import {
    ajukan,
    buatUlang,
    mintaPenyesuaian,
    setujui,
    terapkanJadwal,
    tinjauanTeknis,
} from '@/routes/rekomendasi';
import type {
    ConflictDetailItem,
    PerspectiveData,
    RecommendationCoreData,
    RecommendationPayload,
    RekomendasiProps,
} from '@/types/sipakainge';

const SIKAP: Record<string, string> = {
    MENDUKUNG: 'Setuju',
    MENDUKUNG_DENGAN_SYARAT: 'Setuju dengan syarat',
    KEBERATAN: 'Keberatan',
};

/** Satu kalimat: apa yang harus terjadi sekarang. */
function langkahSekarang({
    conflict,
    coordination,
    permissions,
}: RekomendasiProps): string {
    if (conflict.status === 'TERSELESAIKAN')
        return 'Konflik ini sudah selesai.';
    if (conflict.status === 'DISEPAKATI') {
        return permissions.canApplySchedule
            ? 'Semua pihak sepakat. Terapkan jadwal baru Anda.'
            : `Semua pihak sepakat memakai Opsi ${coordination.option}.`;
    }
    if (coordination.adjustmentPending) {
        return permissions.canSubmit
            ? 'Ada yang minta perubahan. Pilih lagi lalu ajukan ulang.'
            : 'Menunggu usulan yang diperbarui.';
    }
    if (coordination.active) {
        return permissions.canApprove
            ? `${coordination.submittedByLabel} mengusulkan Opsi ${coordination.option}. Setuju?`
            : `Opsi ${coordination.option} sudah diusulkan. Menunggu jawaban pihak lain.`;
    }

    return 'Pilih satu cara, lalu ajukan ke instansi lain.';
}

function DuaJadwal({ k }: { k: ConflictDetailItem }) {
    const { projectA, projectB, interval } = k;
    const awal = [projectA.tanggalMulai, projectB.tanggalMulai].sort()[0];
    const akhir = [projectA.tanggalSelesai, projectB.tanggalSelesai].sort()[1];
    const lebar = selisihHari(awal, akhir) + 1;
    const letak = (mulai: string, selesai: string) => ({
        left: `${(selisihHari(awal, mulai) / lebar) * 100}%`,
        width: `${((selisihHari(mulai, selesai) + 1) / lebar) * 100}%`,
    });

    return (
        <div className="pt-garis">
            {[projectA, projectB].map((p) => (
                <div key={p.id}>
                    <p>
                        {p.instansiLabel}
                        <small>
                            {rentang(p.tanggalMulai, p.tanggalSelesai)}
                        </small>
                    </p>
                    <span className="pt-garis__jalur" aria-hidden="true">
                        <b style={letak(p.tanggalMulai, p.tanggalSelesai)} />
                        {interval && (
                            <i style={letak(interval.start, interval.end)} />
                        )}
                    </span>
                </div>
            ))}
        </div>
    );
}

function DuaPilihan({
    inti,
    nilai,
    onUbah,
    terkunci,
}: {
    inti: RecommendationCoreData;
    nilai: 1 | 2;
    onUbah: (nilai: 1 | 2) => void;
    terkunci: boolean;
}) {
    return (
        <div className="pt-opsi" role="radiogroup" aria-label="Cara kerja">
            {([1, 2] as const).map((n) => {
                const opsi = n === 1 ? inti.opsi1 : inti.opsi2;

                return (
                    <label key={n}>
                        <input
                            type="radio"
                            name="opsi"
                            checked={nilai === n}
                            disabled={terkunci}
                            onChange={() => onUbah(n)}
                        />
                        <small>Opsi {n}</small>
                        <b>{opsi.judul}</b>
                        <span>{opsi.uraian}</span>
                        {'urutanKerja' in opsi && (
                            <dl className="pt-data">
                                {opsi.urutanKerja.map((u) => (
                                    <div key={u.instansi} className="contents">
                                        <dt>{labelInstansi(u.instansi)}</dt>
                                        <dd>{rentang(u.mulai, u.selesai)}</dd>
                                    </div>
                                ))}
                            </dl>
                        )}
                    </label>
                );
            })}
        </div>
    );
}

function Butir({ judul, isi }: { judul: string; isi: string[] }) {
    return isi.length > 0 ? (
        <>
            <h3>{judul}</h3>
            <ul>
                {isi.map((teks) => (
                    <li key={teks}>{teks}</li>
                ))}
            </ul>
        </>
    ) : null;
}

/** Aturan yang dipakai AI, dengan tautan ke sumber resminya. */
function Dasar({ dasar }: { dasar: RecommendationPayload['dasar'] }) {
    if (dasar.length === 0) return null;

    return (
        <div className="pt-dasar">
            <h3>Berdasarkan</h3>
            <ul>
                {dasar.map((d) => (
                    <li key={d.id}>
                        <small>{d.instansi}</small>
                        <a href={d.url} target="_blank" rel="noreferrer">
                            {d.judul}
                            {d.pasal && `, ${d.pasal}`}
                        </a>
                        <p>{d.penerapan}</p>
                    </li>
                ))}
            </ul>
            <p>
                Ditambah jadwal, lokasi, dan cara kerja kedua proyek. SOP galian
                internal PDAM, PLN, dan ISP belum kami temukan di situs
                resminya.
            </p>
        </div>
    );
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

function FormTinjauan({
    idKonflik,
    tersimpan,
}: {
    idKonflik: string;
    tersimpan: RekomendasiProps['technicalReview'];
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
                form.post(tinjauanTeknis(idKonflik).url, {
                    preserveScroll: true,
                    onSuccess: () => form.setDefaults(),
                });
            }}
        >
            <Pilihan
                judul="Pendapat Dinas PU"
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
            <Isian label="Catatan teknis" galat={form.errors.catatan}>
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
                'permissions',
                'applyPreview',
                'technicalReview',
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
        coordination,
        permissions,
        applyPreview,
        technicalReview,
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

            <section className="pt-bagian">
                <h2>
                    {conflict.interval
                        ? `Bertumpuk ${conflict.interval.days} hari`
                        : `Selang ${conflict.gapDays} hari`}
                    , lokasi berjarak {conflict.jarakM} m
                </h2>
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

                {(permissions.canSaveTechnicalReview || technicalReview) && (
                    <details open={permissions.canSaveTechnicalReview}>
                        <summary>Tinjauan teknis jalan</summary>
                        <div className="pt-rinci">
                            {permissions.canSaveTechnicalReview ? (
                                <FormTinjauan
                                    idKonflik={conflict.id}
                                    tersimpan={technicalReview}
                                />
                            ) : (
                                <p>
                                    Dinas PU:{' '}
                                    <b>
                                        {SIKAP[technicalReview?.sikap ?? ''] ??
                                            technicalReview?.sikap}
                                    </b>
                                    {technicalReview?.catatan &&
                                        `. ${technicalReview.catatan}`}
                                </p>
                            )}
                        </div>
                    </details>
                )}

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
