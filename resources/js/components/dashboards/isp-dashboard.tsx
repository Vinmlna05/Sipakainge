import { Link } from '@inertiajs/react';
import { ArrowUpRight, GitMerge, MapPin } from 'lucide-react';
import { useState } from 'react';
import CorridorMap from '@/components/dashboard/corridor-map';
import DashboardHero from '@/components/dashboard/dashboard-hero';
import { DashboardEmpty } from '@/components/dashboard/dashboard-state';
import MetricStrip from '@/components/dashboard/metric-strip';
import PeringatanKonflik from '@/components/dashboard/peringatan-konflik';
import ProgresLapangan from '@/components/dashboard/progres-lapangan';
import { labelInstansi } from '@/lib/instansi';
import type { DashboardProps } from '@/types/sipakainge';

function formatShortDate(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
    }).format(new Date(`${iso}T12:00:00`));
}

const IZIN_STYLE: Record<string, string> = {
    BERIZIN: 'bg-[#e8f5ec] text-[#0f7a45]',
    DALAM_PENGAJUAN: 'bg-[#f0f3ed] text-[#54685d]',
    PERLU_REVISI: 'bg-amber-50 text-amber-700',
};

const IZIN_TEXT: Record<string, string> = {
    BERIZIN: 'Berizin',
    DALAM_PENGAJUAN: 'Dalam pengajuan',
    PERLU_REVISI: 'Perlu revisi',
};

export default function IspDashboard({
    today,
    metrics,
    projects,
    conflicts,
    roleInsights,
}: DashboardProps) {
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
        projects.find((p) => !p.isZoneOnly)?.id ?? null,
    );
    const [simulasiGabung, setSimulasiGabung] = useState(false);
    const [activeTableTab, setActiveTableTab] = useState<'ISP' | 'ZONA'>('ISP');

    const ownProjects = projects.filter((p) => !p.isZoneOnly);
    const occupiedZones = projects.filter((p) => p.isZoneOnly);

    return (
        <div className="dashboard-canvas relative isolate flex flex-1 flex-col overflow-hidden">
            <div className="relative mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 px-4 py-4 pb-16 sm:px-8 sm:py-5">
                <PeringatanKonflik conflicts={conflicts} />

                <DashboardHero
                    eyebrow="Jaringan fiber optik · Konsorsium ISP"
                    title="Ekspansi fiber & peluang gali bersama"
                    subtitle="Temukan peluang menumpang galian, siapkan penarikan fiber, dan hindari jebakan gali-tutup-gali sebelum mengajukan izin."
                    today={today}
                    accent="#a78bfa"
                />

                <MetricStrip
                    items={[
                        {
                            label: 'Rencana ISP',
                            value: metrics.totalProyek ?? 0,
                            hint: 'Jaringan fiber optik',
                        },
                        {
                            label: 'Konflik aktif',
                            value: metrics.potensiKonflik ?? 0,
                            dotColor: '#7c3aed',
                            hint: 'Melibatkan proyek ISP',
                        },
                        {
                            label: 'Peluang gabung',
                            value: metrics.peluangGaliBersama ?? 0,
                            dotColor: '#1bab65',
                            hint: 'Saluran terbuka ≤ 50 m dalam 30 hari',
                        },
                        {
                            label: 'Gali-tutup-gali',
                            value: metrics.galiTutupGali ?? 0,
                            dotColor: '#7c3aed',
                            hint: 'Dalam masa tunggu aspal 90 hari',
                        },
                    ]}
                />

                <ProgresLapangan projects={projects} />

                <section id="fokus-peran">
                    <div className="dashboard-surface p-5 sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <p className="dashboard-kicker">
                                    Peluang kolaborasi
                                </p>
                                <h2 className="mt-0.5 inline-flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                    <GitMerge className="size-4 text-violet-600" />
                                    Menumpang galian (Dig Once)
                                </h2>
                                <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#54685d]">
                                    Saluran terbuka pihak lain dalam radius 50 m
                                    dan 30 hari ke depan.
                                </p>
                            </div>
                        </div>

                        {roleInsights.digOnceOpportunities.length === 0 ? (
                            <DashboardEmpty
                                title="Belum ada peluang menumpang galian"
                                description="Belum ada galian pihak lain di sekitar rencana ISP yang bisa disinkronkan jadwalnya."
                            />
                        ) : (
                            <div className="mt-4 space-y-3">
                                {roleInsights.digOnceOpportunities.map(
                                    (opp) => (
                                        <div
                                            key={opp.targetId}
                                            className="rounded-[22px] bg-[#f7f9f3] p-4"
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-2">
                                                <p className="text-xs font-bold text-[#12261f]">
                                                    {labelInstansi(
                                                        opp.instansi,
                                                    )}{' '}
                                                    ({opp.jenisLabel}) —{' '}
                                                    {opp.ruasJalan}
                                                </p>
                                                <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#54685d]">
                                                    Jarak {opp.jarakM} m
                                                </span>
                                            </div>

                                            <p className="mt-1.5 text-xs leading-relaxed text-[#54685d]">
                                                Jadwal{' '}
                                                {labelInstansi(opp.instansi)}:{' '}
                                                {formatShortDate(
                                                    opp.targetMulai,
                                                )}{' '}
                                                –{' '}
                                                {formatShortDate(
                                                    opp.targetSelesai,
                                                )}{' '}
                                                • Jadwal ISP saat ini:{' '}
                                                {simulasiGabung ? (
                                                    <strong className="text-[#0f7a45]">
                                                        {formatShortDate(
                                                            opp.targetMulai,
                                                        )}{' '}
                                                        –{' '}
                                                        {formatShortDate(
                                                            opp.targetSelesai,
                                                        )}{' '}
                                                        (Simulasi gali bersama{' '}
                                                        {labelInstansi(
                                                            opp.instansi,
                                                        )}
                                                        )
                                                    </strong>
                                                ) : (
                                                    `${formatShortDate(opp.ownMulai)} – ${formatShortDate(opp.ownSelesai)} (jeda ${opp.gapHari} hari)`
                                                )}
                                            </p>

                                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSimulasiGabung(
                                                            (prev: boolean) =>
                                                                !prev,
                                                        )
                                                    }
                                                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                                        simulasiGabung
                                                            ? 'bg-[#e5f2e8] text-[#0f7a45] hover:bg-[#dcecdf]'
                                                            : 'bg-[#0f7a45] text-white hover:bg-[#0c6639]'
                                                    }`}
                                                >
                                                    {simulasiGabung
                                                        ? 'Kembalikan ke jadwal awal'
                                                        : `Simulasikan gali bersama ${labelInstansi(opp.instansi)}`}
                                                </button>
                                                <Link
                                                    href={`/proyek/${opp.ownProjectId}`}
                                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f7a45] hover:underline"
                                                >
                                                    Detail rencana ISP
                                                    <ArrowUpRight className="size-3" />
                                                </Link>
                                            </div>
                                        </div>
                                    ),
                                )}
                            </div>
                        )}
                    </div>
                </section>

                <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.95fr)]">
                    <div className="min-w-0">
                        <CorridorMap
                            today={today}
                            projects={projects}
                            conflicts={conflicts}
                            selectedProjectId={selectedProjectId}
                            focusInstansi="ISP"
                            onSelectProject={(project) =>
                                setSelectedProjectId(project.id)
                            }
                        />
                    </div>

                    <aside className="min-w-0 space-y-6">
                        <div>
                            <div className="flex items-end justify-between gap-2">
                                <div>
                                    <p className="dashboard-kicker">
                                        Perlu penyesuaian
                                    </p>
                                    <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                        Konflik melibatkan ISP
                                    </h2>
                                </div>
                                <span className="text-xs font-bold text-[#0f7a45]">
                                    {conflicts.length} aktif
                                </span>
                            </div>

                            {conflicts.length === 0 ? (
                                <div className="dashboard-inset mt-3">
                                    <DashboardEmpty
                                        title="Tidak ada konflik aktif"
                                        description="Tidak ada irisan atau jadwal berdekatan yang melibatkan rencana ISP."
                                    />
                                </div>
                            ) : (
                                <div className="dashboard-surface mt-3 divide-y divide-[#eef2ea]">
                                    {conflicts.map((c) => (
                                        <div key={c.id} className="p-4 text-xs">
                                            <div className="flex items-start justify-between gap-2">
                                                <Link
                                                    href={`/konflik/${c.id}`}
                                                    className="group inline-flex items-start gap-1 font-bold text-[#12261f] hover:text-[#0f7a45]"
                                                >
                                                    <span>
                                                        {labelInstansi(
                                                            c.instansiA,
                                                        )}{' '}
                                                        ×{' '}
                                                        {labelInstansi(
                                                            c.instansiB,
                                                        )}{' '}
                                                        • {c.ruasJalan}
                                                    </span>
                                                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#a4b3aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f7a45]" />
                                                </Link>
                                                <span
                                                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                                        c.tipe ===
                                                        'GALI_TUTUP_GALI'
                                                            ? 'bg-violet-50 text-violet-700'
                                                            : c.tipe ===
                                                                'LOKASI_JADWAL'
                                                              ? 'bg-red-50 text-red-700'
                                                              : 'bg-amber-50 text-amber-700'
                                                    }`}
                                                >
                                                    {c.tipeLabel}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-xs leading-relaxed text-[#54685d]">
                                                Jarak {c.jarakM} m •{' '}
                                                {c.ringkasanWaktu}
                                            </p>
                                            <Link
                                                href={`/rekomendasi/${c.id}`}
                                                className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#0f7a45] hover:underline"
                                            >
                                                Lihat rekomendasi penanganan
                                                <ArrowUpRight className="size-3" />
                                            </Link>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </aside>
                </div>

                <section
                    id="rencana-proyek"
                    className="dashboard-surface overflow-hidden p-4 sm:p-6"
                >
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="dashboard-kicker">Rencana jaringan</p>
                            <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                Fiber optik & zona sekitar
                            </h2>
                        </div>
                        <Link
                            href="/proyek"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f7a45] hover:underline"
                        >
                            Semua proyek
                            <ArrowUpRight className="size-3.5" />
                        </Link>
                    </div>

                    <div className="mt-4 inline-flex flex-wrap gap-1 rounded-full bg-[#eef3e8] p-1">
                        <button
                            type="button"
                            onClick={() => setActiveTableTab('ISP')}
                            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                activeTableTab === 'ISP'
                                    ? 'bg-white text-[#12261f] shadow-sm'
                                    : 'text-[#54685d] hover:text-[#12261f]'
                            }`}
                        >
                            Rencana ISP ({ownProjects.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTableTab('ZONA')}
                            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                activeTableTab === 'ZONA'
                                    ? 'bg-white text-[#12261f] shadow-sm'
                                    : 'text-[#54685d] hover:text-[#12261f]'
                            }`}
                        >
                            Zona galian terbuka sekitar ({occupiedZones.length})
                        </button>
                    </div>

                    <div className="mt-3 overflow-x-auto">
                        {activeTableTab === 'ISP' ? (
                            ownProjects.length === 0 ? (
                                <DashboardEmpty
                                    title="Belum ada rencana ISP"
                                    description="Rencana penarikan fiber dan penambahan jaringan akan muncul di sini."
                                />
                            ) : (
                                <table className="w-full min-w-[620px] text-left text-xs">
                                    <thead>
                                        <tr className="text-xs font-medium text-[#54685d]">
                                            <th className="py-3 pr-4 pl-2 font-medium">
                                                Proyek
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Ruas jalan
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Jadwal
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Status izin
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {ownProjects.map((project) => (
                                            <tr
                                                key={project.id}
                                                onClick={() =>
                                                    setSelectedProjectId(
                                                        project.id,
                                                    )
                                                }
                                                className="cursor-pointer border-t border-[#eef2ea] transition-colors hover:bg-[#f6f8f2]"
                                            >
                                                <td className="py-3.5 pr-4 pl-2">
                                                    <Link
                                                        href={`/proyek/${project.id}`}
                                                        onClick={(e) =>
                                                            e.stopPropagation()
                                                        }
                                                        className="font-bold text-[#12261f] hover:text-[#0f7a45] hover:underline"
                                                    >
                                                        {project.id} •{' '}
                                                        {project.nama}
                                                    </Link>
                                                </td>
                                                <td className="px-4 py-3.5 text-[#35483e]">
                                                    <span className="inline-flex items-center gap-1">
                                                        <MapPin className="size-3.5 text-[#54685d]" />
                                                        {project.ruasJalan}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5 whitespace-nowrap text-[#54685d]">
                                                    {formatShortDate(
                                                        project.tanggalMulai,
                                                    )}{' '}
                                                    –{' '}
                                                    {formatShortDate(
                                                        project.tanggalSelesai,
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    {project.statusIzin ? (
                                                        <span
                                                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${IZIN_STYLE[project.statusIzin]}`}
                                                        >
                                                            {
                                                                IZIN_TEXT[
                                                                    project
                                                                        .statusIzin
                                                                ]
                                                            }
                                                        </span>
                                                    ) : (
                                                        <span className="text-[#54685d]">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )
                        ) : occupiedZones.length === 0 ? (
                            <DashboardEmpty
                                title="Tidak ada zona galian terbuka"
                                description="Belum ada galian pihak lain di sekitar rencana ISP saat ini."
                            />
                        ) : (
                            <table className="w-full min-w-[660px] text-left text-xs">
                                <thead>
                                    <tr className="text-xs font-medium text-[#54685d]">
                                        <th className="py-3 pr-4 pl-2 font-medium">
                                            Instansi
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Jenis galian
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Ruas jalan
                                        </th>
                                        <th className="py-3 pr-2 pl-4 text-right font-medium">
                                            Rentang jadwal
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {occupiedZones.map((zone) => (
                                        <tr
                                            key={zone.id}
                                            onClick={() =>
                                                setSelectedProjectId(zone.id)
                                            }
                                            className="cursor-pointer border-t border-[#eef2ea] transition-colors hover:bg-[#f6f8f2]"
                                        >
                                            <td className="py-3.5 pr-4 pl-2 font-bold text-[#12261f]">
                                                {labelInstansi(zone.instansi)}
                                            </td>
                                            <td className="px-4 py-3.5 text-[#54685d]">
                                                {zone.jenisLabel}
                                            </td>
                                            <td className="px-4 py-3.5 text-[#35483e]">
                                                {zone.ruasJalan}
                                            </td>
                                            <td className="py-3.5 pr-2 pl-4 text-right whitespace-nowrap text-[#54685d]">
                                                {formatShortDate(
                                                    zone.tanggalMulai,
                                                )}{' '}
                                                –{' '}
                                                {formatShortDate(
                                                    zone.tanggalSelesai,
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}
