import { Link } from '@inertiajs/react';
import { ArrowUpRight, Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { labelInstansi } from '@/lib/instansi';
import { tataLabel } from '@/lib/tata-label';
import type { ConflictItem, ProjectItem } from '@/types/sipakainge';

type Props = {
    today: string;
    projects: ProjectItem[];
    conflicts: ConflictItem[];
    selectedProjectId: string | null;
    focusInstansi?: string | null;
    onSelectProject: (project: ProjectItem) => void;
};

type SimState = {
    color: string;
    label: string;
    muted?: boolean;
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

const LNG_MIN = 119.398;
const LNG_MAX = 119.524;
const LAT_MIN = -5.196;
const LAT_MAX = -5.104;

function projectToSvg([lng, lat]: [number, number]): [number, number] {
    const x = 48 + ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 624;
    const y = 352 - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 296;
    return [x, y];
}

const CITY_BLOCKS: {
    x: number;
    y: number;
    w: number;
    h: number;
    depth: number;
}[] = [
    { x: 78, y: 148, w: 30, h: 22, depth: 12 },
    { x: 120, y: 166, w: 20, h: 16, depth: 9 },
    { x: 154, y: 114, w: 34, h: 22, depth: 16 },
    { x: 247, y: 138, w: 36, h: 24, depth: 18 },
    { x: 298, y: 182, w: 26, h: 18, depth: 10 },
    { x: 356, y: 208, w: 32, h: 22, depth: 14 },
    { x: 404, y: 118, w: 34, h: 24, depth: 20 },
    { x: 454, y: 242, w: 26, h: 20, depth: 11 },
    { x: 516, y: 94, w: 36, h: 24, depth: 17 },
    { x: 574, y: 144, w: 30, h: 20, depth: 13 },
];

const LEBAR_PETA = 720;

const NAMA_JALAN = [
    { x: 96, y: 134, teks: 'Jl. Penghibur' },
    { x: 276, y: 192, teks: 'Jl. Pengayoman' },
    { x: 256, y: 342, teks: 'Jl. Aroepala' },
    { x: 472, y: 86, teks: 'Jl. Perintis Kemerdekaan' },
];

const LEGEND_ITEMS = [
    { color: '#dc2626', label: 'Bentrok jadwal' },
    { color: '#7c3aed', label: 'Gali-tutup-gali' },
    { color: '#eab308', label: 'Jadwal berdekatan' },
    { color: '#ea580c', label: 'Sedang berjalan' },
    { color: '#0f7a45', label: 'Disepakati' },
    { color: '#2563eb', label: 'Aman' },
    { color: '#94a3b8', label: 'Selesai' },
];

export default function CorridorMap({
    today,
    projects,
    conflicts,
    selectedProjectId,
    focusInstansi = null,
    onSelectProject,
}: Props) {
    const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
    const [dayOffset, setDayOffset] = useState<number>(0);
    const [isPlaying, setIsPlaying] = useState<boolean>(false);

    const wadahRef = useRef<HTMLDivElement>(null);
    const [lebarWadah, setLebarWadah] = useState(LEBAR_PETA);

    useEffect(() => {
        const wadah = wadahRef.current;

        if (!wadah) {
            return;
        }

        const pengamat = new ResizeObserver(([entri]) =>
            setLebarWadah(entri.contentRect.width),
        );
        pengamat.observe(wadah);

        return () => pengamat.disconnect();
    }, []);

    // SVG mengecil bersama layar, jadi huruf diperbesar agar tetap terbaca.
    const ringkas = lebarWadah < 520;
    const ukuranHuruf = Math.min(
        22,
        Math.max(12, (12 * LEBAR_PETA) / Math.max(lebarWadah, 1)),
    );
    const tinggiLabel = ukuranHuruf * 1.8;

    const labelProyek = (project: ProjectItem): string => {
        if (project.isZoneOnly) {
            return labelInstansi(project.instansi);
        }

        return ringkas
            ? project.id
            : `${project.id} · ${labelInstansi(project.instansi)}`;
    };

    const posisiLabel = tataLabel(
        [...projects]
            .sort((a, b) => Number(a.isZoneOnly) - Number(b.isZoneOnly))
            .map((project) => ({
                id: project.id,
                titik: projectToSvg(
                    project.koridor[Math.floor(project.koridor.length / 2)],
                ),
                w:
                    labelProyek(project).length * ukuranHuruf * 0.58 +
                    ukuranHuruf * 2,
                h: tinggiLabel,
            })),
        // Tepi peta terpotong saat miring, dan bagian atasnya dipakai tombol 3D/2D.
        { x: 40, y: 64, w: LEBAR_PETA - 80, h: 312 },
        ringkas
            ? []
            : NAMA_JALAN.map(({ x, y, teks }) => ({
                  x,
                  y: y - 11,
                  w: teks.length * 6.6,
                  h: 14,
              })),
    );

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

    const getProjectState = (project: ProjectItem): SimState => {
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
    const selectedState = selectedProject
        ? getProjectState(selectedProject)
        : null;

    const remainingDays = selectedProject
        ? diffDays(selectedProject.tanggalSelesai, simDate)
        : null;

    return (
        <div
            id="peta-infrastruktur"
            className="overflow-hidden rounded-[30px] border border-white/80 bg-white shadow-[0_36px_90px_-46px_rgba(16,45,37,0.42)]"
        >
            <div
                ref={wadahRef}
                className="relative aspect-[5/4] w-full overflow-hidden bg-[#e9f1e4] sm:aspect-auto sm:h-[420px] xl:h-[460px]"
            >
                <div
                    className="h-full w-full transition-transform duration-700 ease-out"
                    style={{
                        transform:
                            viewMode === '3d'
                                ? 'perspective(1400px) rotateX(17deg) rotateZ(-1.2deg) scale(1.07)'
                                : 'none',
                        transformOrigin: 'center 64%',
                    }}
                >
                    <svg
                        viewBox="0 0 720 400"
                        className="h-full w-full"
                        preserveAspectRatio="xMidYMid meet"
                        role="img"
                        aria-label="Peta koridor proyek dan zona konflik"
                    >
                        <defs>
                            <linearGradient
                                id="mapSea"
                                x1="0"
                                y1="0"
                                x2="1"
                                y2="1"
                            >
                                <stop offset="0%" stopColor="#c7e2e8" />
                                <stop offset="100%" stopColor="#a7ccd6" />
                            </linearGradient>
                            <pattern
                                id="mapGrid"
                                width="38"
                                height="38"
                                patternUnits="userSpaceOnUse"
                            >
                                <rect width="38" height="38" fill="#edf4e8" />
                                <path
                                    d="M 38 0 L 0 0 0 38"
                                    fill="none"
                                    stroke="#dce8d6"
                                    strokeWidth="1"
                                />
                            </pattern>
                            <radialGradient
                                id="mapPark"
                                cx="50%"
                                cy="50%"
                                r="50%"
                            >
                                <stop
                                    offset="0%"
                                    stopColor="#cfe3c6"
                                    stopOpacity="0.9"
                                />
                                <stop
                                    offset="100%"
                                    stopColor="#d9e9d1"
                                    stopOpacity="0.2"
                                />
                            </radialGradient>
                            <filter
                                id="routeGlow"
                                x="-40%"
                                y="-40%"
                                width="180%"
                                height="180%"
                            >
                                <feGaussianBlur stdDeviation="6" />
                            </filter>
                        </defs>

                        <rect width="720" height="400" fill="url(#mapGrid)" />

                        <path
                            d="M 0 0 L 62 0 Q 84 150 60 400 L 0 400 Z"
                            fill="url(#mapSea)"
                        />
                        <path
                            d="M 62 0 Q 84 150 60 400"
                            fill="none"
                            stroke="#ffffff"
                            strokeOpacity="0.45"
                            strokeWidth="3"
                        />

                        <ellipse
                            cx="298"
                            cy="286"
                            rx="74"
                            ry="44"
                            fill="url(#mapPark)"
                        />
                        <ellipse
                            cx="482"
                            cy="172"
                            rx="58"
                            ry="36"
                            fill="url(#mapPark)"
                        />
                        <ellipse
                            cx="186"
                            cy="94"
                            rx="54"
                            ry="30"
                            fill="url(#mapPark)"
                        />

                        <g stroke="#ffffff" strokeLinecap="round" opacity="0.9">
                            <path
                                d="M 74 220 C 200 172, 360 160, 650 66"
                                fill="none"
                                strokeWidth="15"
                            />
                            <path
                                d="M 96 232 C 224 194, 402 180, 654 78"
                                fill="none"
                                stroke="#e8f0e4"
                                strokeWidth="2"
                                strokeDasharray="10 12"
                            />
                            <path
                                d="M 96 224 L 128 356"
                                fill="none"
                                strokeWidth="12"
                            />
                            <path
                                d="M 104 270 C 210 252, 360 284, 552 332"
                                fill="none"
                                strokeWidth="12"
                            />
                            <path
                                d="M 280 154 C 302 220, 316 280, 352 366"
                                fill="none"
                                strokeWidth="11"
                            />
                            <path
                                d="M 452 126 C 470 192, 492 246, 528 352"
                                fill="none"
                                strokeWidth="10"
                            />
                        </g>

                        {viewMode === '3d' &&
                            CITY_BLOCKS.map((b, idx) => (
                                <g key={idx}>
                                    <ellipse
                                        cx={b.x + b.w / 2 + 8}
                                        cy={b.y + b.h / 2 + 8}
                                        rx={b.w * 0.62}
                                        ry={b.h * 0.55}
                                        fill="#b7cbb1"
                                        opacity="0.32"
                                    />
                                    <rect
                                        x={b.x}
                                        y={b.y - b.depth + 5}
                                        width={b.w}
                                        height={b.h}
                                        rx="4"
                                        fill="#c5d7bf"
                                    />
                                    <rect
                                        x={b.x + 3}
                                        y={b.y - b.depth}
                                        width={b.w}
                                        height={b.h}
                                        rx="4"
                                        fill="#fafcf7"
                                        stroke="#d7e3d2"
                                        strokeWidth="1"
                                    />
                                    <path
                                        d={`M ${b.x + 7} ${b.y - b.depth + 5} h ${b.w - 12}`}
                                        stroke="#dbe6d5"
                                        strokeWidth="1.5"
                                        strokeLinecap="round"
                                    />
                                </g>
                            ))}

                        {viewMode === '2d' &&
                            CITY_BLOCKS.map((b, idx) => (
                                <rect
                                    key={idx}
                                    x={b.x}
                                    y={b.y}
                                    width={b.w + 8}
                                    height={b.h + 2}
                                    rx="6"
                                    fill="#d7e5d0"
                                    opacity="0.7"
                                />
                            ))}

                        {conflicts
                            .filter((c) => c.status !== 'TERSELESAIKAN')
                            .map((conflict) => {
                                const [cx, cy] = projectToSvg(conflict.center);
                                const zoneColor =
                                    conflict.tipe === 'LOKASI_JADWAL'
                                        ? '#dc2626'
                                        : conflict.tipe === 'GALI_TUTUP_GALI'
                                          ? '#7c3aed'
                                          : '#eab308';
                                return (
                                    <g key={conflict.id}>
                                        <circle
                                            className="map-pulse"
                                            cx={cx}
                                            cy={cy}
                                            r={34}
                                            fill={zoneColor}
                                            fillOpacity={0.14}
                                            stroke={zoneColor}
                                            strokeOpacity={0.55}
                                            strokeWidth="1.5"
                                            strokeDasharray="4 4"
                                        />
                                        <circle
                                            cx={cx}
                                            cy={cy}
                                            r={16}
                                            fill={zoneColor}
                                            fillOpacity={0.16}
                                        />
                                        <circle
                                            cx={cx}
                                            cy={cy}
                                            r={2.5}
                                            fill={zoneColor}
                                        />
                                    </g>
                                );
                            })}

                        {projects.map((project) => {
                            const pts = project.koridor.map(projectToSvg);
                            const pointsAttr = pts
                                .map(([x, y]) => `${x},${y}`)
                                .join(' ');
                            const mid = pts[Math.floor(pts.length / 2)];
                            const state = getProjectState(project);
                            const isSelected = selectedProjectId === project.id;
                            const isOwn =
                                !focusInstansi ||
                                focusInstansi === 'PEMKOT' ||
                                project.instansi === focusInstansi;
                            const label = labelProyek(project);
                            const {
                                x: pillX,
                                y: pillY,
                                w: pillWidth,
                            } = posisiLabel[project.id];

                            return (
                                <g
                                    key={project.id}
                                    role="button"
                                    tabIndex={0}
                                    aria-label={`Pilih ${project.id} ${project.nama}`}
                                    onClick={() => onSelectProject(project)}
                                    onKeyDown={(e) => {
                                        if (
                                            e.key === 'Enter' ||
                                            e.key === ' '
                                        ) {
                                            e.preventDefault();
                                            onSelectProject(project);
                                        }
                                    }}
                                    className="cursor-pointer focus:outline-none"
                                >
                                    {isSelected && (
                                        <polyline
                                            points={pointsAttr}
                                            fill="none"
                                            stroke={state.color}
                                            strokeWidth="20"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            opacity="0.28"
                                            filter="url(#routeGlow)"
                                        />
                                    )}
                                    <polyline
                                        points={pointsAttr}
                                        fill="none"
                                        stroke="#ffffff"
                                        strokeWidth={isSelected ? 13 : 9}
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                    <polyline
                                        points={pointsAttr}
                                        fill="none"
                                        stroke={state.color}
                                        strokeWidth={
                                            isSelected ? 8.5 : isOwn ? 6 : 4.2
                                        }
                                        strokeDasharray={
                                            isOwn ? undefined : '5 4'
                                        }
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        opacity={state.muted ? 0.55 : 1}
                                    />
                                    {project.koridor.length > 1 && (
                                        <>
                                            <circle
                                                cx={pts[0][0]}
                                                cy={pts[0][1]}
                                                r={isSelected ? 4.5 : 3.5}
                                                fill="#ffffff"
                                                stroke={state.color}
                                                strokeWidth="2.5"
                                            />
                                            <circle
                                                cx={pts[pts.length - 1][0]}
                                                cy={pts[pts.length - 1][1]}
                                                r={isSelected ? 4.5 : 3.5}
                                                fill="#ffffff"
                                                stroke={state.color}
                                                strokeWidth="2.5"
                                            />
                                        </>
                                    )}
                                    <line
                                        x1={mid[0]}
                                        y1={mid[1]}
                                        x2={Math.min(
                                            Math.max(mid[0], pillX + 8),
                                            pillX + pillWidth - 8,
                                        )}
                                        y2={
                                            pillY > mid[1]
                                                ? pillY
                                                : pillY + tinggiLabel
                                        }
                                        stroke={state.color}
                                        strokeWidth="1.2"
                                        opacity="0.7"
                                    />
                                    <rect
                                        x={pillX}
                                        y={pillY}
                                        width={pillWidth}
                                        height={tinggiLabel}
                                        rx={tinggiLabel / 2}
                                        fill="#ffffff"
                                        fillOpacity={
                                            isSelected || isOwn ? 1 : 0.92
                                        }
                                        stroke={
                                            isSelected ? state.color : '#dce6d8'
                                        }
                                        strokeWidth={isSelected ? 1.4 : 1}
                                    />
                                    <circle
                                        cx={pillX + ukuranHuruf * 0.85}
                                        cy={pillY + tinggiLabel / 2}
                                        r="3"
                                        fill={state.color}
                                    />
                                    <text
                                        x={pillX + ukuranHuruf * 1.4}
                                        y={pillY + tinggiLabel / 2}
                                        dominantBaseline="central"
                                        fontSize={ukuranHuruf}
                                        fontWeight="700"
                                        fill={isOwn ? '#12261f' : '#35483e'}
                                    >
                                        {label}
                                    </text>
                                </g>
                            );
                        })}

                        {!ringkas && (
                            <g fontSize="12" fontWeight="600" fill="#35483e">
                                {NAMA_JALAN.map(({ x, y, teks }) => (
                                    <text key={teks} x={x} y={y}>
                                        {teks}
                                    </text>
                                ))}
                            </g>
                        )}
                    </svg>
                </div>

                <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-full border border-white/80 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#12261f] shadow-[0_12px_30px_-18px_rgba(16,45,37,0.55)] backdrop-blur-md">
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
                        onClick={() => setViewMode('3d')}
                        aria-pressed={viewMode === '3d'}
                        className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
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
                        className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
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
                                <p className="truncate text-xs font-bold text-[#12261f]">
                                    {selectedProject.isZoneOnly
                                        ? `${labelInstansi(selectedProject.instansi)} · zona terpakai`
                                        : `${selectedProject.id} · ${selectedProject.nama}`}
                                </p>
                            </div>
                            <p className="mt-1 truncate text-xs text-[#54685d]">
                                {selectedProject.ruasJalan}
                                {remainingDays !== null &&
                                    (remainingDays >= 0
                                        ? ` · selesai dalam ${remainingDays} hari`
                                        : ' · sudah selesai')}
                            </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                            <span className="rounded-full bg-[#f0f4ea] px-2 py-0.5 text-[11px] font-semibold text-[#42574c]">
                                {selectedState.label}
                            </span>
                            {!selectedProject.isZoneOnly && (
                                <Link
                                    href={`/proyek/${selectedProject.id}`}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0f7a45] hover:underline"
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
                        <p className="text-sm font-bold text-[#12261f]">
                            {formatDateId(simDate)}{' '}
                            <span className="text-xs font-medium text-[#54685d]">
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
                            className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#f0f4ea] px-3 py-1.5 text-xs font-semibold text-[#0f7a45] transition-colors hover:bg-[#e6eedd]"
                        >
                            <RotateCcw className="size-3" />
                            Kembali ke hari ini
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    <span className="text-[11px] font-semibold text-[#54685d] tabular-nums">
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
                    <span className="text-[11px] font-semibold text-[#54685d] tabular-nums">
                        H+45
                    </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                        {LEGEND_ITEMS.map((item) => (
                            <span
                                key={item.label}
                                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#54685d]"
                            >
                                <span
                                    className="size-1.5 rounded-full"
                                    style={{ backgroundColor: item.color }}
                                />
                                {item.label}
                            </span>
                        ))}
                    </div>
                    <p className="text-[11px] text-[#54685d]">
                        Atribusi: BIG & OpenStreetMap (simulasi)
                    </p>
                </div>
            </div>
        </div>
    );
}
