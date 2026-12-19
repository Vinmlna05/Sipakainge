import { Head } from '@inertiajs/react';
import { toast } from 'sonner';
import { tanggalPanjang } from '@/components/landing/landing-data';
import { KerangkaPublik } from '@/components/publik/kerangka-publik';
import { PetaPublik } from '@/components/publik/peta-publik';
import {
    STATUS,
    TAUTAN_ADUAN,
    tanggalPenting,
} from '@/components/publik/publik-data';
import type { PekerjaanPublik } from '@/components/publik/publik-data';
import { salinTeks } from '@/lib/salin';

async function bagikan(judul: string): Promise<void> {
    const url = window.location.href;

    try {
        if (navigator.share) {
            await navigator.share({ title: judul, url });
        } else {
            await salinTeks(url);
            toast.success('Tautan disalin.');
        }
    } catch (galat) {
        // Menutup panel berbagi bukan kegagalan.
        if (!(galat instanceof DOMException && galat.name === 'AbortError')) {
            toast.error('Tautan belum bisa disalin.');
        }
    }
}

export default function PekerjaanDetail({
    pekerjaan: p,
}: {
    pekerjaan: PekerjaanPublik & { ringkasan: string | null };
}) {
    const { label, tanggal } = tanggalPenting(p);

    return (
        <KerangkaPublik
            menu={[
                { teks: 'Beranda', href: '/' },
                { teks: 'Semua pekerjaan', href: '/publik' },
            ]}
            judul={
                <>
                    <p className="pb-status">
                        <i
                            style={{ backgroundColor: STATUS[p.status].warna }}
                        />
                        {STATUS[p.status].teks}
                    </p>
                    <h1>{p.ruas}</h1>
                    <p className="pb-judul__pekerjaan">
                        {p.nama} oleh {p.instansi}
                    </p>
                    <p className="pb-simulasi">
                        Data simulasi bukan informasi aktual
                    </p>
                </>
            }
        >
            <Head title={`${p.nama}, ${p.ruas}`} />

            <dl className="pb-fakta">
                <div>
                    <dt>{label}</dt>
                    <dd>{tanggalPanjang(tanggal)}</dd>
                </div>
                <div>
                    <dt>Kemajuan</dt>
                    <dd>
                        {p.progres}%
                        <span
                            className="pb-progres"
                            role="progressbar"
                            aria-label="Kemajuan pekerjaan"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={p.progres}
                        >
                            <i style={{ width: `${p.progres}%` }} />
                        </span>
                    </dd>
                </div>
                <div>
                    <dt>Akses jalan</dt>
                    <dd>
                        {p.dampak === 'TIDAK_ADA'
                            ? 'Tetap lancar'
                            : p.dampakLabel}
                        {p.dampakKeterangan && (
                            <small>{p.dampakKeterangan}</small>
                        )}
                    </dd>
                </div>
            </dl>

            {p.ringkasan && (
                <p className="pb-ringkasan">
                    {p.ringkasan}
                    <small>Disusun oleh Gemini</small>
                </p>
            )}

            <section aria-label="Lokasi pekerjaan">
                <PetaPublik
                    pekerjaan={[p]}
                    terpilih={p.id}
                    onPilih={() => undefined}
                />
            </section>

            <div className="pb-aksi">
                <p>
                    Kel. {p.kelurahan.join(', ')}.
                    {p.status !== 'selesai' && ' Tanggal bisa berubah.'}
                </p>
                <button type="button" onClick={() => void bagikan(p.ruas)}>
                    Bagikan
                </button>
                <a href={TAUTAN_ADUAN} target="_blank" rel="noreferrer">
                    Lapor masalah
                </a>
            </div>
        </KerangkaPublik>
    );
}
