import { Link } from '@inertiajs/react';
import { ArrowUpRight, MapPin, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import CorridorMap from '@/components/dashboard/corridor-map';
import DashboardHero from '@/components/dashboard/dashboard-hero';
import { DashboardEmpty } from '@/components/dashboard/dashboard-state';
import MetricStrip from '@/components/dashboard/metric-strip';
import PeringatanKonflik from '@/components/dashboard/peringatan-konflik';
import ProgresLapangan from '@/components/dashboard/progres-lapangan';
import TinjauanTeknisForm from '@/components/konflik/tinjauan-teknis-form';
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

export default function DinasPuDashboard({
    today,
    metrics,
    projects,
    conflicts,
    roleInsights,
}: DashboardProps) {
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
        projects.find((p) => !p.isZoneOnly)?.id ?? null,
    );
    const [activeTableTab, setActiveTableTab] = useState<'MILIK_PU' | 'ZONA'>(
        'MILIK_PU',
    );
    const ownProjects = projects.filter((p) => !p.isZoneOnly);
    const occupiedZones = projects.filter((p) => p.isZoneOnly);
    const reviewedCount = conflicts.filter((c) => c.tinjauanTeknis).length;

    return (
        <div className="dashboard-canvas relative isolate flex flex-1 flex-col overflow-hidden">
            <div className="relative mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 px-4 py-4 pb-16 sm:px-8 sm:py-5">
                <PeringatanKonflik conflicts={conflicts} />

                <DashboardHero
                    eyebrow="Jalan & drainase · Dinas PU Makassar"
                    title="Kendali aset jalan & tinjauan teknis"
                    subtitle="Jaga jendela proteksi pengaspalan, beri tinjauan teknis atas konflik, dan lihat rencana ruas dalam satu pandangan."
                    today={today}
                    accent="#f4b740"
                />

                <MetricStrip
                    items={[
                        {
                            label: 'Proyek Dinas PU',
                            value: metrics.totalProyek ?? 0,
                            hint: 'Drainase & pengaspalan',
                        },
                        {
                            label: 'Konflik aktif',
                            value: metrics.potensiKonflik ?? 0,
                            dotColor: '#dc2626',
                            hint: 'Melibatkan proyek Dinas PU',
                        },
                        {
                            label: 'Gali-tutup-gali',
                            value: metrics.galiTutupGali ?? 0,
                            dotColor: '#7c3aed',
                            hint: 'Masa tunggu aspal 90 hari',
                        },
                        {
                            label: 'Perlu tinjauan',
                            value: metrics.menungguTinjauan ?? 0,
                            dotColor: '#e28a24',
                            hint: `${reviewedCount} sudah ditanggapi`,
                        },
                    ]}
                />

                <ProgresLapangan projects={projects} />

                {roleInsights.pavingWindows.length > 0 && (
                    <section
                        id="fokus-peran"
                        className="dashboard-surface p-5 sm:p-6"
                    >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <p className="dashboard-kicker">
                                    Proteksi pengaspalan
                                </p>
                                <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                    Jendela proteksi 90 hari
                                </h2>
                                <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#54685d]">
                                    Pengawasan galian baru di sekitar ruas aspal
                                    yang baru dipulihkan (≤ 50 m).
                                </p>
                            </div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                                <ShieldAlert className="size-3.5" />
                                Pertimbangkan menunda atau menyinkronkan
                            </span>
                        </div>

                        <div className="mt-5 space-y-6">
                            {roleInsights.pavingWindows.map((win, index) => {
                                const elapsedPct = Math.min(
                                    100,
                                    Math.max(
                                        0,
                                        Math.round(
                                            (win.daysElapsed / 90) * 100,
                                        ),
                                    ),
                                );

                                return (
                                    <div
                                        key={win.pavingId}
                                        className={
                                            index > 0
                                                ? 'border-t border-[#eef2ea] pt-5'
                                                : ''
                                        }
                                    >
                                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                                            <p className="text-xs font-bold text-[#12261f]">
                                                {win.pavingId} •{' '}
                                                {win.pavingName} ·{' '}
                                                {win.ruasJalan}
                                            </p>
                                            <span className="text-xs text-[#54685d]">
                                                Aspal selesai{' '}
                                                {formatShortDate(win.pavingEnd)}{' '}
                                                • proteksi s.d.{' '}
                                                {formatShortDate(
                                                    win.protectionEndsAt,
                                                )}
                                            </span>
                                        </div>

                                        <div className="relative mt-5 mb-2 h-3">
                                            <div className="h-3 w-full overflow-hidden rounded-full bg-[#eef3e9]">
                                                <div
                                                    className="h-full rounded-full bg-gradient-to-r from-[#1bab65] to-[#f4b740]"
                                                    style={{
                                                        width: `${elapsedPct}%`,
                                                    }}
                                                />
                                            </div>
                                            {win.excavations.map((ex) => {
                                                const pos = Math.min(
                                                    94,
                                                    Math.max(
                                                        6,
                                                        Math.round(
                                                            (ex.daysAfterPaving /
                                                                90) *
                                                                100,
                                                        ),
                                                    ),
                                                );
                                                return (
                                                    <span
                                                        key={ex.id}
                                                        title={`${labelInstansi(ex.instansi)}: H+${ex.daysAfterPaving}`}
                                                        className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-violet-600 shadow-[0_4px_10px_rgba(124,58,237,0.35)]"
                                                        style={{
                                                            left: `${pos}%`,
                                                        }}
                                                    />
                                                );
                                            })}
                                        </div>
                                        <div className="flex justify-between text-[11px] font-medium text-[#54685d]">
                                            <span>H+0 pengaspalan</span>
                                            <span>H+90 batas proteksi</span>
                                        </div>

                                        <div className="mt-3 space-y-2">
                                            {win.excavations.map((ex) => {
                                                const pos = Math.min(
                                                    94,
                                                    Math.max(
                                                        6,
                                                        Math.round(
                                                            (ex.daysAfterPaving /
                                                                90) *
                                                                100,
                                                        ),
                                                    ),
                                                );
                                                return (
                                                    <div
                                                        key={ex.id}
                                                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f7f9f3] px-3.5 py-2.5 text-xs"
                                                    >
                                                        <div className="flex items-start gap-2.5">
                                                            <span className="mt-1 size-2 shrink-0 rounded-full bg-violet-600" />
                                                            <div>
                                                                <p className="font-bold text-[#12261f]">
                                                                    {labelInstansi(
                                                                        ex.instansi,
                                                                    )}{' '}
                                                                    ·{' '}
                                                                    {
                                                                        ex.jenisLabel
                                                                    }
                                                                </p>
                                                                <p className="mt-0.5 text-xs text-[#54685d]">
                                                                    Galian{' '}
                                                                    {formatShortDate(
                                                                        ex.tanggalMulai,
                                                                    )}{' '}
                                                                    –{' '}
                                                                    {formatShortDate(
                                                                        ex.tanggalSelesai,
                                                                    )}{' '}
                                                                    • jarak{' '}
                                                                    {ex.jarakM}{' '}
                                                                    m
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-violet-700">
                                                            H+
                                                            {
                                                                ex.daysAfterPaving
                                                            }{' '}
                                                            · {pos}% jendela
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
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
                            focusInstansi="DINAS_PU"
                            onSelectProject={(project) =>
                                setSelectedProjectId(project.id)
                            }
                        />
                    </div>

                    <aside className="min-w-0">
                        <div className="flex items-end justify-between gap-2">
                            <div>
                                <p className="dashboard-kicker">
                                    Tinjauan teknis
                                </p>
                                <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                    Dinas PU
                                </h2>
                            </div>
                            <span className="text-xs text-[#54685d]">
                                Khusus pemilik ruas jalan
                            </span>
                        </div>

                        {conflicts.length === 0 ? (
                            <div className="dashboard-inset mt-3">
                                <DashboardEmpty
                                    title="Tidak ada konflik untuk ditinjau"
                                    description="Semua irisan dan jadwal berdekatan sudah selesai dikoordinasikan."
                                />
                            </div>
                        ) : (
                            <div className="dashboard-surface mt-3 divide-y divide-[#eef2ea]">
                                {conflicts.map((conflict) => {
                                    return (
                                        <div key={conflict.id} className="p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <Link
                                                    href={`/konflik/${conflict.id}`}
                                                    className="group inline-flex items-start gap-1 text-xs font-bold text-[#12261f] hover:text-[#0f7a45]"
                                                >
                                                    <span>
                                                        {labelInstansi(
                                                            conflict.instansiA,
                                                        )}{' '}
                                                        ×{' '}
                                                        {labelInstansi(
                                                            conflict.instansiB,
                                                        )}{' '}
                                                        · {conflict.ruasJalan}
                                                    </span>
                                                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#a4b3aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f7a45]" />
                                                </Link>
                                                <span
                                                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                                        conflict.tipe ===
                                                        'LOKASI_JADWAL'
                                                            ? 'bg-red-50 text-red-700'
                                                            : conflict.tipe ===
                                                                'GALI_TUTUP_GALI'
                                                              ? 'bg-violet-50 text-violet-700'
                                                              : 'bg-amber-50 text-amber-700'
                                                    }`}
                                                >
                                                    {conflict.tipeLabel}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-xs leading-relaxed text-[#54685d]">
                                                Jarak {conflict.jarakM} m •{' '}
                                                {conflict.ringkasanWaktu}
                                            </p>

                                            <TinjauanTeknisForm
                                                conflict={conflict}
                                            />

                                            <Link
                                                href={`/rekomendasi/${conflict.id}`}
                                                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0f7a45] hover:underline"
                                            >
                                                Lihat rekomendasi penanganan
                                                <ArrowUpRight className="size-3" />
                                            </Link>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </aside>
                </div>

                <section
                    id="rencana-proyek"
                    className="dashboard-surface overflow-hidden p-4 sm:p-6"
                >
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="dashboard-kicker">
                                Rencana milik dinas
                            </p>
                            <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                Ruas jalan & drainase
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
                            onClick={() => setActiveTableTab('MILIK_PU')}
                            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                activeTableTab === 'MILIK_PU'
                                    ? 'bg-white text-[#12261f] shadow-sm'
                                    : 'text-[#54685d] hover:text-[#12261f]'
                            }`}
                        >
                            Proyek Dinas PU ({ownProjects.length})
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
                            Zona terpakai utilitas lain ({occupiedZones.length})
                        </button>
                    </div>

                    <div className="mt-3 overflow-x-auto">
                        {activeTableTab === 'MILIK_PU' ? (
                            ownProjects.length === 0 ? (
                                <DashboardEmpty
                                    title="Belum ada rencana Dinas PU"
                                    description="Rencana jalan dan drainase milik dinas akan muncul di sini."
                                />
                            ) : (
                                <table className="w-full min-w-[760px] text-left text-xs">
                                    <thead>
                                        <tr className="text-xs font-medium text-[#54685d]">
                                            <th className="py-3 pr-4 pl-2 font-medium">
                                                Proyek
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Jenis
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
                                                <td className="px-4 py-3.5 text-[#54685d]">
                                                    {project.jenisLabel}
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
