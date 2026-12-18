import { Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    CheckSquare,
    Droplets,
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

const DEFAULT_CHECKLIST = [
    {
        id: 'notify',
        label: 'Pemberitahuan gangguan tekanan air ke pelanggan terdampak',
    },
    {
        id: 'bypass',
        label: 'Rencana pengalihan pasokan jaringan sementara',
    },
    {
        id: 'restore',
        label: 'Standar pemadatan & pemulihan permukaan jalan bersama Dinas PU',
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

export default function PdamDashboard({
    today,
    roleLabel,
    metrics,
    projects,
    conflicts,
    roleInsights,
}: DashboardProps) {
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
        'S1',
    );
    const [progressPreview, setProgressPreview] = useSessionState<number>(
        'sipakainge.dashboard.pdam.progress',
        projects.find((p) => p.id === 'S1')?.progres ?? 35,
    );
    const [checkedItems, setCheckedItems] = useSessionState<string[]>(
        'sipakainge.dashboard.pdam.checklist',
        ['notify'],
    );
    const [activeTableTab, setActiveTableTab] = useState<'PDAM' | 'ZONA'>(
        'PDAM',
    );

    const ownProjects = projects.filter((p) => !p.isZoneOnly);
    const occupiedZones = projects.filter((p) => p.isZoneOnly);
    const activePipe = ownProjects.find(
        (p) => p.statusPelaksanaan === 'SEDANG_BERJALAN',
    );

    const toggleCheck = (id: string) => {
        setCheckedItems((prev: string[]) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );
    };

    return (
        <div className="dashboard-canvas relative isolate flex flex-1 flex-col overflow-hidden">
            <div className="relative mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-7 px-4 py-5 pb-16 sm:px-8 sm:py-7">
                <DashboardHero
                    eyebrow="Jaringan pipa air · PDAM Makassar"
                    title="Operasional pipa & koordinasi galian"
                    subtitle="Pantau pekerjaan pipa aktif, aktivitas pihak lain di radius 50 m, dan kesiapan layanan air selama penggalian."
                    roleLabel={roleLabel}
                    today={today}
                    accent="#38bdf8"
                    actionLabel="Rencana proyek"
                />

                <MetricStrip
                    items={[
                        {
                            label: 'Proyek PDAM',
                            value: metrics.totalProyek ?? 0,
                            hint: 'Pemasangan & peremajaan pipa',
                        },
                        {
                            label: 'Sedang berjalan',
                            value: metrics.sedangBerjalan ?? 0,
                            dotColor: '#0284c7',
                            hint: 'Aroepala aktif di lapangan',
                        },
                        {
                            label: 'Konflik aktif',
                            value: metrics.potensiKonflik ?? 0,
                            dotColor: '#dc2626',
                            hint: 'Irisan 7 hari dengan Dinas PU',
                        },
                        {
                            label: 'Menunggu izin',
                            value: metrics.menungguIzin ?? 0,
                            dotColor: '#1bab65',
                            hint: 'Seluruh proyek PDAM berizin',
                        },
                    ]}
                />

                {activePipe && (
                    <section className="dashboard-surface grid items-center gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(260px,0.8fr)]">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[11px] font-semibold text-sky-700">
                                <Droplets className="size-3.5" />
                                Pekerjaan aktif lapangan
                            </div>
                            <p className="mt-1 text-base font-bold tracking-[-0.01em] text-[#12261f]">
                                {activePipe.id} • {activePipe.nama} —{' '}
                                {activePipe.ruasJalan}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[#6d7f75]">
                                {activePipe.kelurahan.join(', ')} •{' '}
                                {activePipe.dampakLabel} • target selesai{' '}
                                {formatShortDate(activePipe.tanggalSelesai)}
                            </p>
                            <Link
                                href={`/proyek/${activePipe.id}`}
                                className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f7a45] hover:underline"
                            >
                                Buka detail proyek
                                <ArrowUpRight className="size-3" />
                            </Link>
                        </div>

                        <div className="w-full space-y-2">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-[#6d7f75]">
                                    Pratinjau progres fisik
                                </span>
                                <span className="font-extrabold text-[#0f7a45] tabular-nums">
                                    {progressPreview}%
                                </span>
                            </div>
                            <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={progressPreview}
                                onChange={(e) =>
                                    setProgressPreview(Number(e.target.value))
                                }
                                aria-label="Pratinjau progres fisik proyek PDAM"
                                className="dash-range h-2 w-full cursor-pointer appearance-none rounded-full bg-[#e2ebe5] accent-[#0284c7]"
                            />
                            <div className="flex justify-between text-[10px] font-medium text-[#8b9b92]">
                                <span>0%</span>
                                <span>100%</span>
                            </div>
                        </div>
                    </section>
                )}

                <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.95fr)]">
                    <div className="min-w-0">
                        <CorridorMap
                            today={today}
                            projects={projects}
                            conflicts={conflicts}
                            selectedProjectId={selectedProjectId}
                            focusInstansi="PDAM"
                            onSelectProject={(project) =>
                                setSelectedProjectId(project.id)
                            }
                        />
                    </div>

                    <aside id="fokus-peran" className="min-w-0 space-y-6">
                        <div>
                            <div className="flex items-end justify-between gap-2">
                                <div>
                                    <p className="dashboard-kicker">
                                        Radius sekitar
                                    </p>
                                    <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                        Aktivitas pihak lain ≤ 50 m
                                    </h2>
                                </div>
                                <span className="text-[11px] text-[#7d8e84]">
                                    Zona terpakai
                                </span>
                            </div>

                            {roleInsights.nearbyZones.length === 0 ? (
                                <div className="dashboard-inset mt-3">
                                    <DashboardEmpty
                                        title="Tidak ada aktivitas berdekatan"
                                        description="Belum ada proyek pihak lain dalam radius 50 m dari rencana PDAM."
                                    />
                                </div>
                            ) : (
                                <div className="dashboard-surface mt-3 divide-y divide-[#eef2ea]">
                                    {roleInsights.nearbyZones.map((zone) => (
                                        <div
                                            key={zone.id}
                                            className="p-4 text-xs"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <Link
                                                    href={`/proyek/${zone.id}`}
                                                    className="group inline-flex items-start gap-1 font-bold text-[#12261f] hover:text-[#0f7a45]"
                                                >
                                                    <span>
                                                        {zone.instansi} •{' '}
                                                        {zone.jenisLabel}
                                                    </span>
                                                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#a4b3aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f7a45]" />
                                                </Link>
                                                <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-1 text-[10.5px] font-semibold text-red-700">
                                                    {zone.jarakM} m
                                                </span>
                                            </div>
                                            <p className="mt-1 text-[11px] leading-relaxed text-[#6d7f75]">
                                                {zone.ruasJalan} •{' '}
                                                {formatShortDate(
                                                    zone.tanggalMulai,
                                                )}{' '}
                                                –{' '}
                                                {formatShortDate(
                                                    zone.tanggalSelesai,
                                                )}
                                            </p>
                                            <p className="mt-1.5 text-[11px] font-semibold text-[#0f7a45]">
                                                {zone.relasi}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div>
                            <div className="flex items-end justify-between gap-2">
                                <div>
                                    <p className="dashboard-kicker">
                                        Kontinuitas layanan
                                    </p>
                                    <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                        Kesiapan layanan air
                                    </h2>
                                </div>
                                <span className="text-[11px] font-bold text-[#0f7a45] tabular-nums">
                                    {checkedItems.length}/
                                    {DEFAULT_CHECKLIST.length}
                                </span>
                            </div>

                            <div className="dashboard-surface mt-3 divide-y divide-[#eef2ea] p-1.5">
                                {DEFAULT_CHECKLIST.map((item) => {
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
                                                <CheckSquare className="mt-0.5 size-4 shrink-0 text-sky-700" />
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
                                Pipa & zona sekitar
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
                            onClick={() => setActiveTableTab('PDAM')}
                            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-all ${
                                activeTableTab === 'PDAM'
                                    ? 'bg-white text-[#12261f] shadow-sm'
                                    : 'text-[#6d7f75] hover:text-[#12261f]'
                            }`}
                        >
                            Proyek pipa PDAM ({ownProjects.length})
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
                            Zona terpakai instansi lain ({occupiedZones.length})
                        </button>
                    </div>

                    <div className="mt-3 overflow-x-auto">
                        {activeTableTab === 'PDAM' ? (
                            ownProjects.length === 0 ? (
                                <DashboardEmpty
                                    title="Belum ada rencana pipa PDAM"
                                    description="Rencana pemasangan dan peremajaan pipa akan muncul di sini."
                                />
                            ) : (
                                <table className="w-full min-w-[680px] text-left text-xs">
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
                                            <th className="py-3 pr-2 pl-4 text-right font-medium">
                                                Progres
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
                                                <td className="py-3.5 pr-2 pl-4 text-right font-bold text-[#12261f] tabular-nums">
                                                    {project.id === 'S1'
                                                        ? progressPreview
                                                        : (project.progres ??
                                                          0)}
                                                    %
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )
                        ) : occupiedZones.length === 0 ? (
                            <DashboardEmpty
                                title="Tidak ada zona terpakai"
                                description="Belum ada proyek utilitas lain yang menempati ruas sekitar."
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
