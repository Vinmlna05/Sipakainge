import { Link } from '@inertiajs/react';
import { ArrowUpRight, Check, MapPin, ShieldAlert } from 'lucide-react';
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

type Stance = 'MENDUKUNG' | 'MENDUKUNG_DENGAN_SYARAT' | 'KEBERATAN';

const STANCE_LABEL: Record<Stance, string> = {
    MENDUKUNG: 'Mendukung',
    MENDUKUNG_DENGAN_SYARAT: 'Dengan syarat',
    KEBERATAN: 'Keberatan',
};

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

export default function DinasPuDashboard({
    today,
    roleLabel,
    metrics,
    projects,
    conflicts,
    roleInsights,
}: DashboardProps) {
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
        'S5',
    );
    const [activeTableTab, setActiveTableTab] = useState<'MILIK_PU' | 'ZONA'>(
        'MILIK_PU',
    );
    const [stances, setStances] = useSessionState<Record<string, Stance>>(
        'sipakainge.dashboard.pu.stances',
        {},
    );
    const [notes, setNotes] = useSessionState<Record<string, string>>(
        'sipakainge.dashboard.pu.notes',
        {},
    );
    const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

    const ownProjects = projects.filter((p) => !p.isZoneOnly);
    const occupiedZones = projects.filter((p) => p.isZoneOnly);
    const reviewedCount = Object.keys(stances).length;

    return (
        <div className="dashboard-canvas relative isolate flex flex-1 flex-col overflow-hidden">
            <div className="relative mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-7 px-4 py-5 pb-16 sm:px-8 sm:py-7">
                <DashboardHero
                    eyebrow="Jalan & drainase · Dinas PU Makassar"
                    title="Kendali aset jalan & tinjauan teknis"
                    subtitle="Jaga jendela proteksi pengaspalan, beri tinjauan teknis atas konflik, dan lihat rencana ruas dalam satu pandangan."
                    roleLabel={roleLabel}
                    today={today}
                    accent="#f4b740"
                    actionLabel="Rencana proyek"
                />

                <MetricStrip
                    items={[
                        {
                            label: 'Proyek Dinas PU',
                            value: metrics.totalProyek ?? 0,
                            hint: 'Drainase & pengaspalan',
                        },
                        {
                            label: 'Konflik melibatkan PU',
                            value: metrics.potensiKonflik ?? 0,
                            dotColor: '#dc2626',
                            hint: 'Aroepala & Penghibur',
                        },
                        {
                            label: 'Potensi gali-tutup-gali',
                            value: metrics.galiTutupGali ?? 0,
                            dotColor: '#7c3aed',
                            hint: 'Masa tunggu aspal 90 hari',
                        },
                        {
                            label: 'Menunggu tinjauan PU',
                            value: Math.max(
                                0,
                                (metrics.menungguTinjauan ?? 0) - reviewedCount,
                            ),
                            dotColor: '#e28a24',
                            hint: `${reviewedCount} sudah ditanggapi`,
                        },
                    ]}
                />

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
                                <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#6d7f75]">
                                    Pengawasan galian baru di sekitar ruas aspal
                                    yang baru dipulihkan (≤ 50 m).
                                </p>
                            </div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1.5 text-[11px] font-semibold text-violet-700">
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
                                            <span className="text-[11px] text-[#6d7f75]">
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
                                                        title={`${ex.instansi}: H+${ex.daysAfterPaving}`}
                                                        className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-violet-600 shadow-[0_4px_10px_rgba(124,58,237,0.35)]"
                                                        style={{
                                                            left: `${pos}%`,
                                                        }}
                                                    />
                                                );
                                            })}
                                        </div>
                                        <div className="flex justify-between text-[10px] font-medium text-[#8b9b92]">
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
                                                                    {
                                                                        ex.instansi
                                                                    }{' '}
                                                                    ·{' '}
                                                                    {
                                                                        ex.jenisLabel
                                                                    }
                                                                </p>
                                                                <p className="mt-0.5 text-[11px] text-[#6d7f75]">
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
                                                        <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-violet-700">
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
                            <span className="text-[11px] text-[#7d8e84]">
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
                                    const currentStance = stances[conflict.id];
                                    const currentNote =
                                        notes[conflict.id] ?? '';

                                    return (
                                        <div key={conflict.id} className="p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <Link
                                                    href={`/konflik/${conflict.id}`}
                                                    className="group inline-flex items-start gap-1 text-xs font-bold text-[#12261f] hover:text-[#0f7a45]"
                                                >
                                                    <span>
                                                        {conflict.instansiA} ×{' '}
                                                        {conflict.instansiB} ·{' '}
                                                        {conflict.ruasJalan}
                                                    </span>
                                                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#a4b3aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f7a45]" />
                                                </Link>
                                                <span
                                                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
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
                                            <p className="mt-1 text-[11px] leading-relaxed text-[#6d7f75]">
                                                Jarak {conflict.jarakM} m •{' '}
                                                {conflict.ringkasanWaktu}
                                            </p>

                                            <div className="mt-3 flex flex-wrap gap-1.5">
                                                {(
                                                    Object.keys(
                                                        STANCE_LABEL,
                                                    ) as Stance[]
                                                ).map((stanceKey) => {
                                                    const active =
                                                        currentStance ===
                                                        stanceKey;
                                                    return (
                                                        <button
                                                            key={stanceKey}
                                                            type="button"
                                                            aria-pressed={
                                                                active
                                                            }
                                                            onClick={() => {
                                                                setStances(
                                                                    (
                                                                        prev: Record<
                                                                            string,
                                                                            Stance
                                                                        >,
                                                                    ) => ({
                                                                        ...prev,
                                                                        [conflict.id]:
                                                                            stanceKey,
                                                                    }),
                                                                );
                                                                setSavedFeedback(
                                                                    conflict.id,
                                                                );
                                                            }}
                                                            className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
                                                                active
                                                                    ? 'bg-[#0f7a45] text-white shadow-[0_14px_28px_-16px_rgba(15,122,69,0.9)]'
                                                                    : 'border border-[#dfe8da] bg-white text-[#35483e] hover:bg-[#f4f8f0]'
                                                            }`}
                                                        >
                                                            {
                                                                STANCE_LABEL[
                                                                    stanceKey
                                                                ]
                                                            }
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <div className="mt-2.5 flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    value={currentNote}
                                                    onChange={(e) =>
                                                        setNotes(
                                                            (
                                                                prev: Record<
                                                                    string,
                                                                    string
                                                                >,
                                                            ) => ({
                                                                ...prev,
                                                                [conflict.id]:
                                                                    e.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    aria-label={`Catatan teknis untuk konflik ${conflict.instansiA} dan ${conflict.instansiB}`}
                                                    placeholder="Catatan teknis pemulihan/pengaspalan..."
                                                    className="h-9 min-w-0 flex-1 rounded-full border border-transparent bg-[#f2f5ed] px-3.5 text-xs text-[#12261f] placeholder:text-[#8b9b92] focus:border-[#1bab65] focus:bg-white focus:outline-none"
                                                />
                                                {savedFeedback ===
                                                    conflict.id && (
                                                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#0f7a45]">
                                                        <Check className="size-3" />
                                                        Tercatat
                                                    </span>
                                                )}
                                            </div>

                                            <Link
                                                href={`/rekomendasi/${conflict.id}`}
                                                className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f7a45] hover:underline"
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
                            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-all ${
                                activeTableTab === 'MILIK_PU'
                                    ? 'bg-white text-[#12261f] shadow-sm'
                                    : 'text-[#6d7f75] hover:text-[#12261f]'
                            }`}
                        >
                            Proyek Dinas PU ({ownProjects.length})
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
                                        <tr className="text-[11px] font-medium text-[#8b9b92]">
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
                                                <td className="px-4 py-3.5 text-[#6d7f75]">
                                                    {project.jenisLabel}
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
