import { Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    CheckSquare,
    MapPin,
    ShieldCheck,
    Square,
    Zap,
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

const SAFETY_CHECKLIST = [
    {
        id: 'clearance',
        label: 'Verifikasi jarak aman galian terhadap kabel tegangan menengah',
    },
    {
        id: 'outage',
        label: 'Pemberitahuan pemeliharaan terencana kepada pelanggan',
    },
    {
        id: 'surface',
        label: 'Koordinasi penutupan lajur sebagian & pengaspalan ulang',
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

export default function PlnDashboard({
    today,
    roleLabel,
    metrics,
    projects,
    conflicts,
    roleInsights,
}: DashboardProps) {
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
        'S8',
    );
    const [checkedItems, setCheckedItems] = useSessionState<string[]>(
        'sipakainge.dashboard.pln.checklist',
        ['clearance', 'outage'],
    );
    const [activeTableTab, setActiveTableTab] = useState<'PLN' | 'ZONA'>('PLN');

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
                    eyebrow="Jaringan kabel listrik · PLN Makassar"
                    title="Jaringan kelistrikan & keselamatan galian"
                    subtitle="Ikuti pelaksanaan kabel aktif, pantau galian sekitar, dan pastikan daftar periksa K3 selesai sebelum pekerjaan dimulai."
                    roleLabel={roleLabel}
                    today={today}
                    accent="#facc15"
                    actionLabel="Rencana proyek"
                />

                <MetricStrip
                    items={[
                        {
                            label: 'Proyek PLN',
                            value: metrics.totalProyek ?? 0,
                            hint: 'Pengayoman & Daya',
                        },
                        {
                            label: 'Sedang berjalan',
                            value: metrics.sedangBerjalan ?? 0,
                            dotColor: '#eab308',
                            hint: 'Progres lapangan 70%',
                        },
                        {
                            label: 'Jadwal berdekatan',
                            value: metrics.potensiKonflik ?? 0,
                            dotColor: '#eab308',
                            hint: 'Jeda 8 hari dengan ISP',
                        },
                        {
                            label: 'Galian berisiko aktif',
                            value: metrics.galianBerdekatan ?? 0,
                            dotColor: '#1bab65',
                            hint: 'Tidak ada irisan langsung hari ini',
                        },
                    ]}
                />

                {ownProjects.length === 0 ? (
                    <div className="dashboard-surface">
                        <DashboardEmpty
                            title="Belum ada rencana kabel PLN"
                            description="Rencana pengayoman dan penambahan daya akan tampil di sini."
                        />
                    </div>
                ) : (
                    <section className="dashboard-surface grid divide-y divide-[#eef2ea] md:grid-cols-2 md:divide-x md:divide-y-0">
                        {ownProjects.map((project) => (
                            <div key={project.id} className="p-5 sm:p-6">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                                        <Zap className="size-3.5" />
                                        {project.statusPelaksanaan ===
                                        'SEDANG_BERJALAN'
                                            ? 'Pelaksanaan aktif'
                                            : 'Segera dimulai'}
                                    </span>
                                    <span className="text-xs font-bold text-[#12261f] tabular-nums">
                                        {project.progres ?? 0}%
                                    </span>
                                </div>

                                <Link
                                    href={`/proyek/${project.id}`}
                                    className="group mt-2.5 inline-flex items-start gap-1 text-sm font-bold text-[#12261f] hover:text-[#0f7a45]"
                                >
                                    <span>
                                        {project.id} • {project.nama} —{' '}
                                        {project.ruasJalan}
                                    </span>
                                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#a4b3aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f7a45]" />
                                </Link>
                                <p className="mt-1 text-xs leading-relaxed text-[#6d7f75]">
                                    {formatShortDate(project.tanggalMulai)} –{' '}
                                    {formatShortDate(project.tanggalSelesai)} •{' '}
                                    {project.dampakLabel}
                                </p>
                                <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[#eef3e9]">
                                    <div
                                        className="h-full rounded-full bg-gradient-to-r from-[#facc15] via-[#84cc16] to-[#1bab65]"
                                        style={{
                                            width: `${project.progres ?? 0}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </section>
                )}

                <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.95fr)]">
                    <div className="min-w-0">
                        <CorridorMap
                            today={today}
                            projects={projects}
                            conflicts={conflicts}
                            selectedProjectId={selectedProjectId}
                            focusInstansi="PLN"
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
                                        Radius aman
                                    </p>
                                    <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                        Pantauan galian sekitar
                                    </h2>
                                </div>
                                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-amber-700">
                                    <ShieldCheck className="size-3.5" />
                                    Buffer keselamatan
                                </span>
                            </div>

                            {roleInsights.nearbyZones.length === 0 ? (
                                <div className="dashboard-inset mt-3">
                                    <DashboardEmpty
                                        title="Tidak ada galian berdekatan"
                                        description="Belum ada aktivitas galian pihak lain di sekitar rencana kabel PLN."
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
                                                <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[10.5px] font-semibold text-amber-700">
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
                                        Sebelum mulai
                                    </p>
                                    <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                        Daftar periksa keselamatan K3
                                    </h2>
                                </div>
                                <span className="text-[11px] font-bold text-[#0f7a45] tabular-nums">
                                    {checkedItems.length}/
                                    {SAFETY_CHECKLIST.length}
                                </span>
                            </div>

                            <div className="dashboard-surface mt-3 divide-y divide-[#eef2ea] p-1.5">
                                {SAFETY_CHECKLIST.map((item) => {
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
                                                <CheckSquare className="mt-0.5 size-4 shrink-0 text-amber-600" />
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
                                Kabel & zona sekitar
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
                            onClick={() => setActiveTableTab('PLN')}
                            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-all ${
                                activeTableTab === 'PLN'
                                    ? 'bg-white text-[#12261f] shadow-sm'
                                    : 'text-[#6d7f75] hover:text-[#12261f]'
                            }`}
                        >
                            Proyek kabel PLN ({ownProjects.length})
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
                        {activeTableTab === 'PLN' ? (
                            ownProjects.length === 0 ? (
                                <DashboardEmpty
                                    title="Belum ada rencana kabel PLN"
                                    description="Rencana kabel dan penambahan daya akan muncul di sini."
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
                                                    {project.progres ?? 0}%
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
