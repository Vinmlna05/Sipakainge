import { Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    CheckSquare,
    GitMerge,
    Lock,
    MapPin,
    Square,
} from 'lucide-react';
import { useState } from 'react';
import CorridorMap from '@/components/dashboard/corridor-map';
import DashboardHero from '@/components/dashboard/dashboard-hero';
import { DashboardEmpty } from '@/components/dashboard/dashboard-state';
import MetricStrip from '@/components/dashboard/metric-strip';
import { useSessionState } from '@/hooks/use-session-state';
import type { DashboardProps } from '@/types/sipakainge';

function formatShortDate(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
    }).format(new Date(`${iso}T12:00:00`));
}

const ISP_CHECKLIST = [
    {
        id: 'permit',
        label: 'Pastikan bebas masa tunggu pengaspalan 90 hari sebelum pengajuan',
    },
    {
        id: 'duct',
        label: 'Siapkan spesifikasi ducting untuk opsi gali bersama (dig once)',
    },
    {
        id: 'restoration',
        label: 'Rencana pemulihan trotoar/bahu jalan setelah penarikan kabel',
    },
];

const IZIN_STYLE: Record<string, string> = {
    BERIZIN: 'bg-[#e8f5ec] text-[#0f7a45]',
    DALAM_PENGAJUAN: 'bg-[#f0f3ed] text-[#5f7468]',
    PERLU_REVISI: 'bg-amber-50 text-amber-700',
};

const IZIN_TEXT: Record<string, string> = {
    BERIZIN: 'Berizin',
    DALAM_PENGAJUAN: 'Dalam pengajuan',
    PERLU_REVISI: 'Perlu revisi',
};

export default function IspDashboard({
    today,
    roleLabel,
    metrics,
    projects,
    conflicts,
    roleInsights,
}: DashboardProps) {
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
        'S4',
    );
    const [alignedToPln, setAlignedToPln] = useSessionState<boolean>(
        'sipakainge.dashboard.isp.aligned',
        false,
    );
    const [checkedItems, setCheckedItems] = useSessionState<string[]>(
        'sipakainge.dashboard.isp.checklist',
        ['duct'],
    );
    const [activeTableTab, setActiveTableTab] = useState<'ISP' | 'ZONA'>('ISP');

    const ownProjects = projects.filter((p) => !p.isZoneOnly);
    const occupiedZones = projects.filter((p) => p.isZoneOnly);

    const toggleCheck = (id: string) => {
        setCheckedItems((prev: string[]) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );
    };

    return (
        <div className="dashboard-canvas relative isolate flex flex-1 flex-col overflow-hidden">
            <div className="relative mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-7 px-4 py-5 pb-16 sm:px-8 sm:py-7">
                <DashboardHero
                    eyebrow="Jaringan fiber optik · Konsorsium ISP"
                    title="Ekspansi fiber & peluang gali bersama"
                    subtitle="Temukan peluang menumpang galian, siapkan penarikan fiber, dan hindari jebakan gali-tutup-gali sebelum mengajukan izin."
                    roleLabel={roleLabel}
                    today={today}
                    accent="#a78bfa"
                    actionLabel="Rencana proyek"
                />

                <MetricStrip
                    items={[
                        {
                            label: 'Rencana ISP',
                            value: metrics.totalProyek ?? 0,
                            hint: 'Pengayoman & Penghibur',
                        },
                        {
                            label: 'Konflik aktif',
                            value: metrics.potensiKonflik ?? 0,
                            dotColor: '#7c3aed',
                            hint: 'Menunggu penyesuaian jadwal',
                        },
                        {
                            label: 'Peluang menumpang galian',
                            value: metrics.peluangGaliBersama ?? 0,
                            dotColor: '#1bab65',
                            hint: 'Saluran terbuka ≤ 50 m dalam 30 hari',
                        },
                        {
                            label: 'Gali-tutup-gali',
                            value: metrics.galiTutupGali ?? 0,
                            dotColor: '#7c3aed',
                            hint: 'S6 diblokir hingga kesepakatan',
                        },
                    ]}
                />

                <section
                    id="fokus-peran"
                    className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.85fr)]"
                >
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
                                <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#6d7f75]">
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
                                                    {opp.instansi} (
                                                    {opp.jenisLabel}) —{' '}
                                                    {opp.ruasJalan}
                                                </p>
                                                <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#5f7468]">
                                                    Jarak {opp.jarakM} m
                                                </span>
                                            </div>

                                            <p className="mt-1.5 text-[11px] leading-relaxed text-[#6d7f75]">
                                                Jadwal {opp.instansi}:{' '}
                                                {formatShortDate(
                                                    opp.targetMulai,
                                                )}{' '}
                                                –{' '}
                                                {formatShortDate(
                                                    opp.targetSelesai,
                                                )}{' '}
                                                • Jadwal ISP saat ini:{' '}
                                                {alignedToPln ? (
                                                    <strong className="text-[#0f7a45]">
                                                        {formatShortDate(
                                                            opp.targetMulai,
                                                        )}{' '}
                                                        –{' '}
                                                        {formatShortDate(
                                                            opp.targetSelesai,
                                                        )}{' '}
                                                        (Simulasi gali bersama
                                                        PLN)
                                                    </strong>
                                                ) : (
                                                    `${formatShortDate(opp.ownMulai)} – ${formatShortDate(opp.ownSelesai)} (jeda ${opp.gapHari} hari)`
                                                )}
                                            </p>

                                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setAlignedToPln(
                                                            (prev: boolean) =>
                                                                !prev,
                                                        )
                                                    }
                                                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-colors ${
                                                        alignedToPln
                                                            ? 'bg-[#e5f2e8] text-[#0f7a45] hover:bg-[#dcecdf]'
                                                            : 'bg-[#0f7a45] text-white hover:bg-[#0c6639]'
                                                    }`}
                                                >
                                                    {alignedToPln
                                                        ? 'Kembalikan ke jadwal awal'
                                                        : 'Simulasikan gali bersama PLN'}
                                                </button>
                                                <Link
                                                    href={`/proyek/${opp.ownProjectId}`}
                                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f7a45] hover:underline"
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

                    <aside className="rounded-[28px] bg-[#1d1b33] p-5 text-white shadow-[0_28px_60px_-40px_rgba(29,27,51,0.9)] sm:p-6">
                        <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-violet-200">
                                <Lock className="size-3.5" />
                                Izin ditahan (gali-tutup-gali)
                            </span>
                            <span className="shrink-0 text-[10.5px] text-white/55">
                                S6 • Jl. Penghibur
                            </span>
                        </div>
                        <h3 className="mt-3 text-base font-bold tracking-[-0.01em]">
                            Penarikan ducting fiber optik
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-white/70">
                            Jadwal +30 s.d. +40 hari jatuh pada masa tunggu 90
                            hari pasca pengaspalan Dinas PU (40 hari setelah
                            selesai). Perlu geser ke H+91 atau persetujuan
                            tinjauan teknis PU.
                        </p>
                        <Link
                            href="/proyek/S6"
                            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-white/15"
                        >
                            Buka detail proyek
                            <ArrowUpRight className="size-3.5" />
                        </Link>
                    </aside>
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
                                <span className="text-[11px] font-bold text-[#0f7a45]">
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
                                                        {c.instansiA} ×{' '}
                                                        {c.instansiB} •{' '}
                                                        {c.ruasJalan}
                                                    </span>
                                                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#a4b3aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f7a45]" />
                                                </Link>
                                                <span
                                                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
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
                                            <p className="mt-1 text-[11px] leading-relaxed text-[#6d7f75]">
                                                Jarak {c.jarakM} m •{' '}
                                                {c.ringkasanWaktu}
                                            </p>
                                            <Link
                                                href={`/rekomendasi/${c.id}`}
                                                className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f7a45] hover:underline"
                                            >
                                                Lihat rekomendasi penanganan
                                                <ArrowUpRight className="size-3" />
                                            </Link>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div>
                            <div className="flex items-end justify-between gap-2">
                                <div>
                                    <p className="dashboard-kicker">
                                        Kesiapan penarikan
                                    </p>
                                    <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                        Kesiapan penarikan fiber
                                    </h2>
                                </div>
                                <span className="text-[11px] font-bold text-[#0f7a45] tabular-nums">
                                    {checkedItems.length}/{ISP_CHECKLIST.length}
                                </span>
                            </div>

                            <div className="dashboard-surface mt-3 divide-y divide-[#eef2ea] p-1.5">
                                {ISP_CHECKLIST.map((item) => {
                                    const done = checkedItems.includes(item.id);
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => toggleCheck(item.id)}
                                            aria-pressed={done}
                                            className="flex w-full cursor-pointer items-start gap-2.5 rounded-2xl px-3 py-3 text-left text-xs transition-colors hover:bg-[#f6f8f2]"
                                        >
                                            {done ? (
                                                <CheckSquare className="mt-0.5 size-4 shrink-0 text-violet-600" />
                                            ) : (
                                                <Square className="mt-0.5 size-4 shrink-0 text-[#8b9b92]" />
                                            )}
                                            <span
                                                className={
                                                    done
                                                        ? 'text-[#6d7f75] line-through'
                                                        : 'font-medium text-[#12261f]'
                                                }
                                            >
                                                {item.label}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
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
                            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-all ${
                                activeTableTab === 'ISP'
                                    ? 'bg-white text-[#12261f] shadow-sm'
                                    : 'text-[#6d7f75] hover:text-[#12261f]'
                            }`}
                        >
                            Rencana ISP ({ownProjects.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTableTab('ZONA')}
                            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-all ${
                                activeTableTab === 'ZONA'
                                    ? 'bg-white text-[#12261f] shadow-sm'
                                    : 'text-[#6d7f75] hover:text-[#12261f]'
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
                                        <tr className="text-[11px] font-medium text-[#8b9b92]">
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
                                                        <MapPin className="size-3.5 text-[#8b9b92]" />
                                                        {project.ruasJalan}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5 whitespace-nowrap text-[#6d7f75]">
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
                                                            className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${IZIN_STYLE[project.statusIzin]}`}
                                                        >
                                                            {
                                                                IZIN_TEXT[
                                                                    project
                                                                        .statusIzin
                                                                ]
                                                            }
                                                        </span>
                                                    ) : (
                                                        <span className="text-[#8b9b92]">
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
                                    <tr className="text-[11px] font-medium text-[#8b9b92]">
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
                                                {zone.instansi}
                                            </td>
                                            <td className="px-4 py-3.5 text-[#6d7f75]">
                                                {zone.jenisLabel}
                                            </td>
                                            <td className="px-4 py-3.5 text-[#35483e]">
                                                {zone.ruasJalan}
                                            </td>
                                            <td className="py-3.5 pr-2 pl-4 text-right whitespace-nowrap text-[#6d7f75]">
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
