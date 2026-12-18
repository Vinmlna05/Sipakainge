import { Link } from '@inertiajs/react';
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { labelInstansi } from '@/lib/instansi';
import type { ConflictItem } from '@/types/sipakainge';

const JUMLAH_BARIS = 3;

const GAYA: Record<ConflictItem['tipe'], { titik: string; label: string }> = {
    LOKASI_JADWAL: { titik: 'bg-red-600', label: 'text-red-700' },
    GALI_TUTUP_GALI: { titik: 'bg-violet-600', label: 'text-violet-700' },
    JADWAL_BERDEKATAN: { titik: 'bg-amber-500', label: 'text-amber-800' },
};

const STATUS: Record<ConflictItem['status'], string> = {
    BARU: 'Belum ditangani',
    DALAM_KOORDINASI: 'Dalam koordinasi',
    DISEPAKATI: 'Disepakati',
    TERSELESAIKAN: 'Terselesaikan',
};

/**
 * Peringatan konflik di bagian teratas dashboard. Urutannya ditentukan server:
 * yang paling mendesak lebih dulu.
 */
export default function PeringatanKonflik({
    conflicts,
}: {
    conflicts: ConflictItem[];
}) {
    if (conflicts.length === 0) {
        return (
            <p className="flex items-center gap-2 rounded-[22px] border border-[#cfe5d5] bg-[#eef8f0] px-4 py-3 text-base font-semibold text-[#0c6639]">
                <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
                Tidak ada konflik aktif.
            </p>
        );
    }

    const perluTindakan = conflicts.some((c) => c.status !== 'DISEPAKATI');
    const sisa = conflicts.length - JUMLAH_BARIS;

    return (
        <section
            aria-labelledby="peringatan-konflik"
            className={`overflow-hidden rounded-[24px] border bg-white shadow-[0_24px_60px_-42px_rgba(16,45,37,0.5)] ${
                perluTindakan ? 'border-red-200' : 'border-[#cfe5d5]'
            }`}
        >
            <div
                className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 sm:px-5 ${
                    perluTindakan
                        ? 'bg-red-50 text-red-800'
                        : 'bg-[#eef8f0] text-[#0c6639]'
                }`}
            >
                <h2
                    id="peringatan-konflik"
                    className="flex items-center gap-2 text-base font-bold"
                >
                    <AlertTriangle
                        aria-hidden="true"
                        className="size-4 shrink-0"
                    />
                    Peringatan dini: {conflicts.length} konflik aktif
                </h2>
                <Link
                    href="/konflik"
                    className="text-sm font-semibold underline-offset-2 hover:underline"
                >
                    {sisa > 0 ? `Lihat ${sisa} lainnya` : 'Semua konflik'}
                </Link>
            </div>

            <ul className="divide-y divide-[#eef2ea]">
                {conflicts.slice(0, JUMLAH_BARIS).map((c) => {
                    const gaya = GAYA[c.tipe];
                    const pasangan = `${labelInstansi(c.instansiA)} × ${labelInstansi(c.instansiB)}`;

                    return (
                        <li
                            key={c.id}
                            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
                        >
                            <div className="min-w-0">
                                <p className="text-base font-bold text-[#12261f]">
                                    {pasangan} · {c.ruasJalan}
                                </p>
                                <p className="mt-0.5 text-sm leading-relaxed text-[#54685d]">
                                    <span
                                        aria-hidden="true"
                                        className={`mr-1.5 inline-block size-2 rounded-full ${gaya.titik}`}
                                    />
                                    <span
                                        className={`font-semibold ${gaya.label}`}
                                    >
                                        {c.tipeLabel}
                                    </span>{' '}
                                    · {c.ringkasanWaktu} · {STATUS[c.status]}
                                </p>
                            </div>
                            <Link
                                href={`/rekomendasi/${c.id}`}
                                aria-label={`Lihat rekomendasi ${pasangan} di ${c.ruasJalan}`}
                                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 self-start rounded-full bg-[#0f7a45] px-4 text-sm font-bold text-white transition-colors hover:bg-[#0c6639] focus-visible:ring-2 focus-visible:ring-[#0f7a45] focus-visible:ring-offset-2 focus-visible:outline-none sm:self-auto"
                            >
                                Lihat rekomendasi
                                <ArrowRight
                                    aria-hidden="true"
                                    className="size-3.5"
                                />
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
