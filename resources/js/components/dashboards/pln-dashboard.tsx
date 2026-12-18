import { Link } from '@inertiajs/react';
import { ArrowUpRight, MapPin, ShieldCheck } from 'lucide-react';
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

export default function PlnDashboard({
    today,
    metrics,
    projects,
    conflicts,
    roleInsights,
}: DashboardProps) {
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
        projects.find((p) => !p.isZoneOnly)?.id ?? null,
    );
    const [activeTableTab, setActiveTableTab] = useState<'PLN' | 'ZONA'>('PLN');

    const ownProjects = projects.filter((p) => !p.isZoneOnly);
    const occupiedZones = projects.filter((p) => p.isZoneOnly);

    return (
        <div className="dashboard-canvas relative isolate flex flex-1 flex-col overflow-hidden">
            <div className="relative mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 px-4 py-4 pb-16 sm:px-8 sm:py-5">
                <PeringatanKonflik conflicts={conflicts} />

                <DashboardHero
                    eyebrow="Jaringan kabel listrik · PLN Makassar"
                    title="Jaringan kelistrikan & keselamatan galian"
                    subtitle="Ikuti pelaksanaan kabel aktif dan pantau galian pihak lain di sekitarnya."
                    today={today}
                    accent="#facc15"
                />

                <MetricStrip
                    items={[
                        {
                            label: 'Proyek PLN',
                            value: metrics.totalProyek ?? 0,
                            hint: 'Kabel & jaringan listrik',
                        },
                        {
                            label: 'Sedang berjalan',
                            value: metrics.sedangBerjalan ?? 0,
                            dotColor: '#eab308',
                            hint: 'Aktif di lapangan hari ini',
                        },
                        {
                            label: 'Konflik aktif',
                            value: metrics.potensiKonflik ?? 0,
                            dotColor: '#eab308',
                            hint: 'Melibatkan proyek PLN',
                        },
                        {
                            label: 'Galian berisiko',
                            value: metrics.galianBerdekatan ?? 0,
                            dotColor: '#1bab65',
                            hint: 'Konflik pada proyek yang berjalan',
                        },
                    ]}
                />

                <ProgresLapangan projects={projects} />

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
                                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-amber-700">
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
                                                        {labelInstansi(
                                                            zone.instansi,
                                                        )}{' '}
                                                        • {zone.jenisLabel}
                                                    </span>
                                                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#a4b3aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f7a45]" />
                                                </Link>
                                                <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                                                    {zone.jarakM} m
                                                </span>
                                            </div>
                                            <p className="mt-1 text-xs leading-relaxed text-[#54685d]">
                                                {zone.ruasJalan} •{' '}
                                                {formatShortDate(
                                                    zone.tanggalMulai,
                                                )}{' '}
                                                –{' '}
                                                {formatShortDate(
                                                    zone.tanggalSelesai,
                                                )}
                                            </p>
                                            <p className="mt-1.5 text-xs font-semibold text-[#0f7a45]">
                                                {zone.relasi}
                                            </p>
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
                            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                activeTableTab === 'PLN'
                                    ? 'bg-white text-[#12261f] shadow-sm'
                                    : 'text-[#54685d] hover:text-[#12261f]'
                            }`}
                        >
                            Proyek kabel PLN ({ownProjects.length})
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
