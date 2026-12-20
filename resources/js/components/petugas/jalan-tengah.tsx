import { router } from '@inertiajs/react';
import { useState } from 'react';
import { Butir } from '@/components/petugas/rincian-konflik';
import { labelInstansi } from '@/lib/instansi';
import { ajukan, jalanTengah } from '@/routes/rekomendasi';
import type { JalanTengahPayload } from '@/types/sipakainge';

/** Usulan AI dari pendapat kedua instansi, tampil hanya saat mereka belum sepakat. */
export function JalanTengah({
    idKonflik,
    isi,
    bisaMengajukan,
    sibuk,
}: {
    idKonflik: string;
    isi: JalanTengahPayload;
    bisaMengajukan: boolean;
    sibuk: boolean;
}) {
    const [proses, setProses] = useState<'cari' | 'ajukan' | null>(null);
    const { data, basi, bisaDicari, terbuka, menunggu } = isi;
    const berhenti = sibuk || proses !== null;

    const kirim = (
        jenis: 'cari' | 'ajukan',
        url: string,
        muatan: Record<string, number | boolean> = {},
    ) =>
        router.post(url, muatan, {
            preserveScroll: true,
            onStart: () => setProses(jenis),
            onFinish: () => setProses(null),
        });

    return (
        <section id="jalan-tengah" className="pt-bagian scroll-mt-28">
            <h2>
                {data
                    ? `Jalan tengah: Opsi ${data.opsi}`
                    : 'Kedua instansi belum sepakat'}
            </h2>

            {proses === 'cari' ? (
                <p className="pt-kosong" role="status">
                    AI sedang membaca pendapat kedua instansi. Biasanya selesai
                    dalam 10–20 detik.
                </p>
            ) : (
                data && (
                    <div className="pt-rinci">
                        {basi && (
                            <p className="pt-catatan">
                                Pendapat atau saran sudah berubah. Cari jalan
                                tengah lagi supaya sesuai.
                            </p>
                        )}
                        <p>{data.ringkasan}</p>
                        <p>{data.usulan}</p>
                        <Butir judul="Syaratnya" isi={data.syarat} />
                        <h3>Yang diinginkan</h3>
                        <dl className="pt-data">
                            {data.keinginan.map((k) => (
                                <div key={k.instansi} className="contents">
                                    <dt>{labelInstansi(k.instansi)}</dt>
                                    <dd>{k.isi}</dd>
                                </div>
                            ))}
                        </dl>
                        <Butir judul="Sudah sejalan" isi={data.titikTemu} />
                        <Butir
                            judul="Masih perlu dibicarakan"
                            isi={data.belumTerjawab}
                        />
                        <p>
                            Disusun oleh Gemini - {isi.generatedLabel}. Ini
                            hanya saran, keputusan tetap di tangan Anda.
                        </p>
                    </div>
                )
            )}

            {!data && proses === null && (
                <p>
                    {menunggu.length > 0
                        ? `Menunggu pendapat ${menunggu.join(' dan ')}. Setelah itu AI bisa mencari jalan tengah.`
                        : terbuka
                          ? 'AI bisa mencari jalan tengah dari pendapat kedua instansi.'
                          : 'Masih ada usulan yang menunggu jawaban. Pilih “Minta perubahan” bila tidak setuju, lalu AI bisa mencari jalan tengah.'}
                </p>
            )}

            {terbuka && (
                <div className="pt-aksi mt-6">
                    {data && !basi && bisaMengajukan && (
                        <button
                            type="button"
                            className="pt-tombol is-utama"
                            disabled={berhenti}
                            onClick={() =>
                                kirim('ajukan', ajukan(idKonflik).url, {
                                    option: data.opsi,
                                    jalanTengah: true,
                                })
                            }
                        >
                            Ajukan jalan tengah
                        </button>
                    )}
                    {bisaDicari && (!data || basi) && (
                        <button
                            type="button"
                            className="pt-tombol is-utama"
                            disabled={berhenti}
                            onClick={() =>
                                kirim('cari', jalanTengah(idKonflik).url)
                            }
                        >
                            {proses === 'cari'
                                ? 'Menyusun…'
                                : 'Cari jalan tengah'}
                        </button>
                    )}
                </div>
            )}
        </section>
    );
}
