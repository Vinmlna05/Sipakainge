import { Link } from '@inertiajs/react';
import { ArrowUpRight, Pause, Play, RotateCcw } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { BatasGalatPeta } from '@/components/dashboard/batas-galat-peta';
import { PetaIlustrasi } from '@/components/dashboard/peta-ilustrasi';
import { labelInstansi } from '@/lib/instansi';
import type { KeadaanProyek } from '@/lib/keadaan-peta';
import type { ConflictItem, ProjectItem } from '@/types/sipakainge';

// Pustaka peta besar, jadi hanya dimuat di halaman yang memakainya.
const PetaMakassar = lazy(() => import('@/components/dashboard/peta-makassar'));

type Props = {
    today: string;
    projects: ProjectItem[];
    conflicts: ConflictItem[];
    selectedProjectId: string | null;
    focusInstansi?: string | null;
    onSelectProject: (project: ProjectItem) => void;
};

function addDays(isoDate: string, days: number): string {
    const d = new Date(`${isoDate}T12:00:00`);
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function formatDateId(isoDate: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(new Date(`${isoDate}T12:00:00`));
}

function diffDays(a: string, b: string): number {
    const ms =
        new Date(`${a}T12:00:00`).getTime() -
        new Date(`${b}T12:00:00`).getTime();
    return Math.round(ms / 86_400_000);
}

const LEGEND_ITEMS = [
    { color: '#dc2626', label: 'Bentrok jadwal' },
    { color: '#7c3aed', label: 'Gali-tutup-gali' },
    { color: '#eab308', label: 'Jadwal berdekatan' },
    { color: '#ea580c', label: 'Sedang berjalan' },
    { color: '#0f7a45', label: 'Disepakati' },
    { color: '#2563eb', label: 'Aman' },
    { color: '#94a3b8', label: 'Selesai' },
];

function TautanSumber({
    href,
    children,
}: {
    href: string;
    children: ReactNode;
}) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-[#c4d0c8] underline-offset-2 hover:text-[#12261f]"
        >
            {children}
        </a>
    );
}

export default function CorridorMap({
    today,
    projects,
    conflicts,
    selectedProjectId,
    focusInstansi = null,
    onSelectProject,
}: Props) {
    const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
    const [petaSiap, setPetaSiap] = useState(false);
    const [petaGagal, setPetaGagal] = useState(false);
    const [pesan, setPesan] = useState<string | null>(null);
    const pakaiCadangan = () => {
        setPetaSiap(false);
        setPetaGagal(true);
        setPesan('Peta Makassar belum bisa dimuat. Menampilkan ilustrasi.');
    };
    const [dayOffset, setDayOffset] = useState<number>(0);
    const [isPlaying, setIsPlaying] = useState<boolean>(false);

    const label = Object.fromEntries(
        projects.map((project) => [
            project.id,
            project.isZoneOnly
                ? labelInstansi(project.instansi)
                : `${project.id} · ${labelInstansi(project.instansi)}`,
        ]),
    );
    const pilihDariPeta = (id: string) => {
        const project = projects.find((p) => p.id === id);
        if (project) {
            onSelectProject(project);
        }
    };

    const simDate = useMemo(
        () => addDays(today, dayOffset),
        [today, dayOffset],
    );

    useEffect(() => {
        if (!isPlaying) {
            return;
        }
        const prefersReduced =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) {
            setIsPlaying(false);
            return;
        }

        const timer = window.setInterval(() => {
            setDayOffset((prev) => (prev >= 45 ? -10 : prev + 1));
        }, 420);

        return () => window.clearInterval(timer);
    }, [isPlaying]);

    const getProjectState = (project: ProjectItem): KeadaanProyek => {
        const isOtherZone =
            Boolean(focusInstansi) &&
            focusInstansi !== 'PEMKOT' &&
            project.instansi !== focusInstansi &&
            project.isZoneOnly;

        const isSimulating = dayOffset !== 0;
        const related = conflicts.filter(
            (c) =>
                (c.projectAId === project.id || c.projectBId === project.id) &&
                c.status !== 'TERSELESAIKAN',
        );

        if (!isSimulating) {
            if (related.some((c) => c.tipe === 'LOKASI_JADWAL')) {
                return {
                    color: '#dc2626',
                    label: isOtherZone
                        ? 'Zona terpakai · bentrok'
                        : 'Konflik lokasi & jadwal',
                };
            }
            if (related.some((c) => c.tipe === 'GALI_TUTUP_GALI')) {
                return {
                    color: '#7c3aed',
                    label: isOtherZone
                        ? 'Zona terpakai · gali-tutup-gali'
                        : 'Potensi gali-tutup-gali',
                };
            }
            if (related.some((c) => c.tipe === 'JADWAL_BERDEKATAN')) {
                return {
                    color: '#eab308',
                    label: isOtherZone
                        ? 'Zona terpakai · berdekatan'
                        : 'Jadwal berdekatan',
                };
            }
            if (project.statusPelaksanaan === 'SELESAI') {
                return {
                    color: '#94a3b8',
                    label: isOtherZone ? 'Zona terpakai' : 'Selesai',
                    muted: isOtherZone,
                };
            }
            return {
                color: isOtherZone ? '#94a3b8' : '#2563eb',
                label: isOtherZone ? 'Zona terpakai' : 'Aman',
                muted: isOtherZone,
            };
        }

        if (simDate < project.tanggalMulai) {
            return {
                color: '#60a5fa',
                label: isOtherZone
                    ? 'Zona terpakai · belum mulai'
                    : 'Belum mulai',
                muted: true,
            };
        }
        if (simDate > project.tanggalSelesai) {
            return {
                color: '#94a3b8',
                label: isOtherZone ? 'Zona terpakai · selesai' : 'Selesai',
                muted: isOtherZone,
            };
        }

        const redConflict = related.find((c) => {
            if (c.tipe !== 'LOKASI_JADWAL') {
                return false;
            }
            const otherId =
                c.projectAId === project.id ? c.projectBId : c.projectAId;
            const other = projects.find((p) => p.id === otherId);
            if (!other) {
                return false;
            }
            return (
                simDate >= other.tanggalMulai && simDate <= other.tanggalSelesai
            );
        });

        if (redConflict) {
            return {
                color:
                    redConflict.status === 'DISEPAKATI' ? '#0f7a45' : '#dc2626',
                label:
                    redConflict.status === 'DISEPAKATI'
                        ? 'Disepakati · gali bersama'
                        : 'Bentrok berjalan bersamaan',
            };
        }

        return {
            color: isOtherZone ? '#fb923c' : '#ea580c',
            label: isOtherZone ? 'Zona terpakai aktif' : 'Sedang berjalan',
            muted: isOtherZone,
        };
    };

    const simStats = useMemo(() => {
        let running = 0;
        let activeConflictCount = 0;

        for (const p of projects) {
            if (simDate >= p.tanggalMulai && simDate <= p.tanggalSelesai) {
                running += 1;
            }
        }

        for (const c of conflicts) {
            if (c.status === 'TERSELESAIKAN') {
                continue;
            }
            if (dayOffset === 0) {
                activeConflictCount += 1;
                continue;
            }
            const a = projects.find((p) => p.id === c.projectAId);
            const b = projects.find((p) => p.id === c.projectBId);
            if (
                a &&
                b &&
                simDate >= a.tanggalMulai &&
                simDate <= a.tanggalSelesai &&
                simDate >= b.tanggalMulai &&
                simDate <= b.tanggalSelesai
            ) {
                activeConflictCount += 1;
            }
        }

        return { running, activeConflictCount };
    }, [projects, conflicts, simDate, dayOffset]);

    const selectedProject = useMemo(
        () => projects.find((p) => p.id === selectedProjectId) ?? null,
        [projects, selectedProjectId],
    );
    const keadaan = Object.fromEntries(
        projects.map((project) => [project.id, getProjectState(project)]),
    );
    const selectedState = selectedProject ? keadaan[selectedProject.id] : null;

    const remainingDays = selectedProject
        ? diffDays(selectedProject.tanggalSelesai, simDate)
        : null;

    return (
        <div
            id="peta-infrastruktur"
            className="overflow-hidden rounded-[30px] border border-white/80 bg-white shadow-[0_36px_90px_-46px_rgba(16,45,37,0.42)]"
        >
            <div className="relative aspect-[5/4] w-full overflow-hidden bg-[#e9f1e4] sm:aspect-auto sm:h-[420px] xl:h-[460px]">
                {!petaSiap && (
                    <div className="absolute inset-0">
                        <PetaIlustrasi
                            projects={projects}
                            conflicts={conflicts}
                            keadaan={keadaan}
                            mode={viewMode}
                            selectedProjectId={selectedProjectId}
                            focusInstansi={focusInstansi}
                            onSelectProject={onSelectProject}
                        />
                    </div>
                )}
                {!petaGagal && (
                    <BatasGalatPeta onGalat={pakaiCadangan}>
                        <Suspense fallback={null}>
                            <div
                                className={`absolute inset-0 transition-opacity duration-500 ${petaSiap ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
                            >
                                <PetaMakassar
                                    projects={projects}
                                    conflicts={conflicts}
                                    keadaan={keadaan}
                                    label={label}
                                    mode={viewMode}
                                    selectedProjectId={selectedProjectId}
                                    onSelectProject={pilihDariPeta}
                                    onPetaSiap={() => setPetaSiap(true)}
                                    onPetaGagal={pakaiCadangan}
                                    onBangunanGagal={() => {
                                        setViewMode('2d');
                                        setPesan(
                                            'Bangunan 3D belum bisa dimuat. Peta memakai tampilan 2D.',
                                        );
                                    }}
                                />
                            </div>
                        </Suspense>
                    </BatasGalatPeta>
                )}
                {pesan && (
                    <p
                        role="status"
                        className="absolute inset-x-4 top-16 mx-auto w-fit rounded-full bg-[#12261f]/90 px-3.5 py-1.5 text-center text-xs font-semibold text-white"
                    >
                        {pesan}
                    </p>
                )}

                <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-full border border-white/80 bg-white/85 px-3.5 py-1.5 text-sm font-semibold text-[#12261f] shadow-[0_12px_30px_-18px_rgba(16,45,37,0.55)] backdrop-blur-md">
                    <span className="relative flex size-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1bab65] opacity-50 motion-reduce:animate-none" />
                        <span className="relative inline-flex size-2 rounded-full bg-[#0f7a45]" />
                    </span>
                    <span>{simStats.running} berjalan</span>
                    <span className="text-[#c4d0c8]">/</span>
                    <span
                        className={
                            simStats.activeConflictCount > 0
                                ? 'text-red-600'
                                : 'text-[#4f6459]'
                        }
                    >
                        {simStats.activeConflictCount}{' '}
                        {dayOffset === 0 ? 'konflik' : 'bentrok'}
                    </span>
                </div>

                <div
                    role="group"
                    aria-label="Mode tampilan peta"
                    className="absolute top-4 right-4 inline-flex rounded-full border border-white/80 bg-white/85 p-0.5 shadow-[0_12px_30px_-18px_rgba(16,45,37,0.55)] backdrop-blur-md"
                >
                    <button
                        type="button"
                        onClick={() => {
                            setPesan(null);
                            setViewMode('3d');
                        }}
                        aria-pressed={viewMode === '3d'}
                        className={`cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-bold transition-all ${
                            viewMode === '3d'
                                ? 'bg-[#12261f] text-white shadow-sm'
                                : 'text-[#54685d] hover:text-[#12261f]'
                        }`}
                    >
                        3D
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('2d')}
                        aria-pressed={viewMode === '2d'}
                        className={`cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-bold transition-all ${
                            viewMode === '2d'
                                ? 'bg-[#12261f] text-white shadow-sm'
                                : 'text-[#54685d] hover:text-[#12261f]'
                        }`}
                    >
                        2D
                    </button>
                </div>

                {selectedProject && selectedState && (
                    <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-3 rounded-[20px] border border-white/80 bg-white/90 px-3.5 py-2.5 shadow-[0_16px_44px_-24px_rgba(16,45,37,0.6)] backdrop-blur-xl sm:left-auto sm:w-[340px]">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span
                                    className="size-2 shrink-0 rounded-full"
                                    style={{
                                        backgroundColor: selectedState.color,
                                    }}
                                />
                                <p className="text-sm font-bold text-[#12261f]">
                                    {selectedProject.isZoneOnly
                                        ? `${labelInstansi(selectedProject.instansi)} · zona terpakai`
                                        : `${selectedProject.id} · ${selectedProject.nama}`}
                                </p>
                            </div>
                            <p className="mt-1 text-sm text-[#54685d]">
                                {selectedProject.ruasJalan}
                                {remainingDays !== null &&
                                    (remainingDays >= 0
                                        ? ` · selesai dalam ${remainingDays} hari`
                                        : ' · sudah selesai')}
                            </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                            <span className="rounded-full bg-[#f0f4ea] px-2 py-0.5 text-xs font-semibold text-[#42574c]">
                                {selectedState.label}
                            </span>
                            {!selectedProject.isZoneOnly && (
                                <Link
                                    href={`/proyek/${selectedProject.id}`}
                                    className="inline-flex items-center gap-1 text-sm font-bold text-[#0f7a45] hover:underline"
                                >
                                    Detail
                                    <ArrowUpRight className="size-3" />
                                </Link>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <div className="space-y-3.5 px-4 py-4 sm:px-6 sm:py-5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                    <button
                        type="button"
                        onClick={() => setIsPlaying((prev) => !prev)}
                        aria-label={
                            isPlaying
                                ? 'Jeda simulasi jadwal'
                                : 'Putar simulasi jadwal'
                        }
                        className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-[#159a5a] to-[#0c6639] text-white shadow-[0_12px_24px_-10px_rgba(15,122,69,0.65)] transition-transform hover:scale-105 active:scale-95"
                    >
                        {isPlaying ? (
                            <Pause className="size-4 fill-current" />
                        ) : (
                            <Play className="ml-0.5 size-4 fill-current" />
                        )}
                    </button>
                    <div className="min-w-0">
                        <p className="dashboard-kicker">Simulasi jadwal</p>
                        <p className="text-base font-bold text-[#12261f]">
                            {formatDateId(simDate)}{' '}
                            <span className="text-sm font-medium text-[#54685d]">
                                {dayOffset === 0
                                    ? '· hari ini'
                                    : `· ${dayOffset > 0 ? `+${dayOffset}` : dayOffset} hari`}
                            </span>
                        </p>
                    </div>
                    {dayOffset !== 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                setIsPlaying(false);
                                setDayOffset(0);
                            }}
                            className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#f0f4ea] px-3 py-1.5 text-sm font-semibold text-[#0f7a45] transition-colors hover:bg-[#e6eedd]"
                        >
                            <RotateCcw className="size-3" />
                            Kembali ke hari ini
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-[#54685d] tabular-nums">
                        H-10
                    </span>
                    <input
                        type="range"
                        min={-10}
                        max={45}
                        value={dayOffset}
                        onChange={(e) => {
                            setIsPlaying(false);
                            setDayOffset(Number(e.target.value));
                        }}
                        aria-label="Penggeser tanggal simulasi jadwal"
                        className="dash-range h-5 w-full flex-1 cursor-pointer"
                    />
                    <span className="text-xs font-semibold text-[#54685d] tabular-nums">
                        H+45
                    </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                        {LEGEND_ITEMS.map((item) => (
                            <span
                                key={item.label}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#54685d]"
                            >
                                <span
                                    className="size-1.5 rounded-full"
                                    style={{ backgroundColor: item.color }}
                                />
                                {item.label}
                            </span>
                        ))}
                    </div>
                    <p className="text-xs text-[#54685d]">
                        {petaGagal ? (
                            <>Ilustrasi · garis jalan </>
                        ) : (
                            <>
                                Bangunan{' '}
                                <TautanSumber href="https://tanahair.indonesia.go.id">
                                    Badan Informasi Geospasial
                                </TautanSumber>{' '}
                                · Peta{' '}
                                <TautanSumber href="https://openfreemap.org">
                                    OpenFreeMap
                                </TautanSumber>{' '}
                                <TautanSumber href="https://www.openmaptiles.org">
                                    © OpenMapTiles
                                </TautanSumber>{' '}
                            </>
                        )}
                        <TautanSumber href="https://www.openstreetmap.org/copyright">
                            © OpenStreetMap
                        </TautanSumber>{' '}
                        · Proyek simulasi
                    </p>
                </div>
            </div>
        </div>
    );
}
