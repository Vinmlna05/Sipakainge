import { Box, CalendarClock, Layers, MapPin } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
    ConflictDetailItem,
    ConflictProjectDetail,
} from '@/types/sipakainge';

type Props = {
    conflict: ConflictDetailItem;
    simDate: string;
};

type Point = [number, number];

type ProjectState = {
    color: string;
    label: string;
    soft: string;
};

function parseIso(iso: string): Date {
    return new Date(`${iso}T12:00:00`);
}

function formatDateId(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(parseIso(iso));
}

function diffDays(later: string, earlier: string): number {
    return Math.round(
        (parseIso(later).getTime() - parseIso(earlier).getTime()) / 86_400_000,
    );
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

const WIDTH = 720;
const HEIGHT = 390;
const PADDING = 78;
const METERS_PER_DEGREE = 110_574;

const TYPE_TONE: Record<
    ConflictDetailItem['tipe'],
    { color: string; soft: string; zoneLabel: string }
> = {
    LOKASI_JADWAL: {
        color: '#dc2626',
        soft: 'bg-red-50 text-red-700',
        zoneLabel: 'Zona merah 50 m',
    },
    GALI_TUTUP_GALI: {
        color: '#7c3aed',
        soft: 'bg-violet-50 text-violet-700',
        zoneLabel: 'Zona ungu 50 m',
    },
    JADWAL_BERDEKATAN: {
        color: '#ca8a04',
        soft: 'bg-amber-50 text-amber-700',
        zoneLabel: 'Zona kuning 50 m',
    },
};

function isActive(project: ConflictProjectDetail, date: string): boolean {
    return date >= project.tanggalMulai && date <= project.tanggalSelesai;
}

function projectState(
    project: ConflictProjectDetail,
    other: ConflictProjectDetail,
    conflict: ConflictDetailItem,
    simDate: string,
): ProjectState {
    if (simDate < project.tanggalMulai) {
        return {
            color: '#2563eb',
            label: 'Belum mulai',
            soft: 'bg-blue-50 text-blue-700',
        };
    }

    if (simDate > project.tanggalSelesai) {
        return {
            color: '#94a3b8',
            label: 'Selesai',
            soft: 'bg-slate-100 text-slate-600',
        };
    }

    if (isActive(other, simDate)) {
        if (
            conflict.status === 'DISEPAKATI' ||
            conflict.status === 'TERSELESAIKAN'
        ) {
            return {
                color: '#0f7a45',
                label: 'Disepakati — gali bersama',
                soft: 'bg-[#e8f5ec] text-[#0f7a45]',
            };
        }

        if (conflict.tipe === 'GALI_TUTUP_GALI') {
            return {
                color: '#7c3aed',
                label: 'Potensi gali-tutup-gali',
                soft: 'bg-violet-50 text-violet-700',
            };
        }

        if (conflict.tipe === 'JADWAL_BERDEKATAN') {
            return {
                color: '#ca8a04',
                label: 'Jadwal berdekatan',
                soft: 'bg-amber-50 text-amber-700',
            };
        }

        return {
            color: '#dc2626',
            label: 'Bentrok berjalan bersamaan',
            soft: 'bg-red-50 text-red-700',
        };
    }

    return {
        color: '#ea580c',
        label: 'Sedang berjalan',
        soft: 'bg-orange-50 text-orange-700',
    };
}

function zoneColor(conflict: ConflictDetailItem): string {
    if (
        conflict.status === 'DISEPAKATI' ||
        conflict.status === 'TERSELESAIKAN'
    ) {
        return '#0f7a45';
    }

    return TYPE_TONE[conflict.tipe].color;
}

export default function ConflictOverlapMap({ conflict, simDate }: Props) {
    const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
    const [focusedProjectId, setFocusedProjectId] = useState(
        conflict.projectA.id,
    );

    const geometry = useMemo(() => {
        const points = [
            ...conflict.projectA.koridor,
            ...conflict.projectB.koridor,
        ].filter(
            (point): point is Point =>
                Array.isArray(point) &&
                point.length >= 2 &&
                Number.isFinite(point[0]) &&
                Number.isFinite(point[1]),
        );
        const fallback: Point = conflict.center;
        const raw = points.length > 0 ? points : [fallback];
        const lngs = raw.map((point) => point[0]);
        const lats = raw.map((point) => point[1]);
        const minLng = Math.min(...lngs);
        const maxLng = Math.max(...lngs);
        const minLat = Math.min(...lats);
        const maxLat = Math.max(...lats);
        const centerLng = (minLng + maxLng) / 2;
        const centerLat = (minLat + maxLat) / 2;
        const spanLng = Math.max(maxLng - minLng, 0.008);
        const spanLat = Math.max(maxLat - minLat, 0.006);
        const scale = Math.min(
            (WIDTH - PADDING * 2) / spanLng,
            (HEIGHT - PADDING * 2) / spanLat,
        );
        const metersPerDegree =
            METERS_PER_DEGREE * Math.cos((centerLat * Math.PI) / 180);
        const radius = clamp(
            (50 / (metersPerDegree / scale)) * (WIDTH / 720),
            22,
            86,
        );

        const toSvg = (point: Point): Point => [
            WIDTH / 2 + (point[0] - centerLng) * scale,
            HEIGHT / 2 - (point[1] - centerLat) * scale,
        ];

        const projectPoints = (project: ConflictProjectDetail): Point[] => {
            const source = project.koridor.filter(
                (point): point is Point =>
                    Array.isArray(point) &&
                    point.length >= 2 &&
                    Number.isFinite(point[0]) &&
                    Number.isFinite(point[1]),
            );

            return (source.length > 0 ? source : [fallback]).map(toSvg);
        };

        const a = projectPoints(conflict.projectA);
        const b = projectPoints(conflict.projectB);

        let closestA = a[0];
        let closestB = b[0];
        let closestDistance = Number.POSITIVE_INFINITY;

        for (const pointA of a) {
            for (const pointB of b) {
                const distance = Math.hypot(
                    pointA[0] - pointB[0],
                    pointA[1] - pointB[1],
                );
                if (distance < closestDistance) {
                    closestDistance = distance;
                    closestA = pointA;
                    closestB = pointB;
                }
            }
        }

        const zoneCenter: Point = [
            (closestA[0] + closestB[0]) / 2,
            (closestA[1] + closestB[1]) / 2,
        ];

        return {
            a,
            b,
            zoneCenter,
            radius,
            toSvg,
        };
    }, [conflict]);

    const stateA = projectState(
        conflict.projectA,
        conflict.projectB,
        conflict,
        simDate,
    );
    const stateB = projectState(
        conflict.projectB,
        conflict.projectA,
        conflict,
        simDate,
    );
    const zone = zoneColor(conflict);
    const typeTone = TYPE_TONE[conflict.tipe];

    const runningCount =
        (isActive(conflict.projectA, simDate) ? 1 : 0) +
        (isActive(conflict.projectB, simDate) ? 1 : 0);
    const overlapActive =
        runningCount === 2 &&
        conflict.status !== 'TERSELESAIKAN' &&
        conflict.status !== 'DISEPAKATI';
    const focusedProject =
        focusedProjectId === conflict.projectA.id
            ? conflict.projectA
            : conflict.projectB;
    const remainingDays = diffDays(focusedProject.tanggalSelesai, simDate);

    const renderProject = (
        project: ConflictProjectDetail,
        points: Point[],
        state: ProjectState,
        accentColor: string,
        side: 'A' | 'B',
    ) => {
        const isFocused = focusedProjectId === project.id;
        const line = points.map((point) => point.join(',')).join(' ');
        const first = points[0];
        const last = points[points.length - 1];
        // Label A di atas koridor dan B di bawahnya agar tidak saling menutupi.
        const ketinggian = points.map((point) => point[1]);
        const labelY =
            side === 'A'
                ? Math.min(...ketinggian) - 34
                : Math.max(...ketinggian) + 40;
        const labelPoint = points[Math.floor(points.length / 2)];
        const mid = line.length > 0 ? line : `${first[0]},${first[1]}`;
        const segments =
            points.length > 1
                ? points.slice(1).map((point, index) => {
                      const prev = points[index];
                      return (
                          <line
                              key={`${side}-${index}`}
                              x1={prev[0]}
                              y1={prev[1]}
                              x2={point[0]}
                              y2={point[1]}
                              stroke={state.color}
                              strokeWidth={isFocused ? 11 : 8}
                              strokeLinecap="round"
                              opacity={isFocused ? 1 : 0.82}
                          />
                      );
                  })
                : null;

        return (
            <g
                key={project.id}
                onClick={() => setFocusedProjectId(project.id)}
                className="cursor-pointer"
            >
                <polyline
                    points={mid}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={isFocused ? 17 : 14}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.92}
                />
                {segments}
                {points.length === 1 && (
                    <circle
                        cx={first[0]}
                        cy={first[1]}
                        r={11}
                        fill={state.color}
                        stroke="#ffffff"
                        strokeWidth={3}
                    />
                )}
                <circle
                    cx={first[0]}
                    cy={first[1]}
                    r={6}
                    fill={accentColor}
                    stroke="#ffffff"
                    strokeWidth={2.5}
                />
                <circle
                    cx={last[0]}
                    cy={last[1]}
                    r={5}
                    fill="#ffffff"
                    stroke={accentColor}
                    strokeWidth={2.5}
                />
                <g
                    transform={`translate(${clamp(labelPoint[0], 90, WIDTH - 90)}, ${clamp(labelY, 28, HEIGHT - 28)})`}
                >
                    <rect
                        x={-84}
                        y={-20}
                        width={168}
                        height={32}
                        rx={16}
                        fill="#ffffff"
                        stroke={isFocused ? accentColor : '#e4ece0'}
                        strokeWidth={isFocused ? 2 : 1}
                    />
                    <text
                        textAnchor="middle"
                        y={2}
                        fontSize={14}
                        fontWeight={800}
                        fill="#12261f"
                    >
                        {side} · {project.instansiLabel}
                    </text>
                </g>
            </g>
        );
    };

    const projectAState = stateA;
    const projectBState = stateB;

    return (
        <section className="overflow-hidden rounded-[28px] border border-[#e5ebdf] bg-white shadow-[0_24px_60px_-42px_rgba(16,45,37,0.45)]">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#edf2e8] px-5 py-4">
                <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#e8f5ec] text-[#0f7a45]">
                        <Layers className="size-5" />
                    </span>
                    <div>
                        <h3 className="text-base font-extrabold tracking-[-0.02em] text-[#12261f]">
                            Peta potensi tumpang tindih
                        </h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#54685d]">
                            Kedua koridor dan zona 50 m di titik terdekat —
                            simulasi {formatDateId(simDate)}
                        </p>
                    </div>
                </div>
                <div
                    role="group"
                    aria-label="Mode tampilan peta"
                    className="inline-flex rounded-full bg-[#f1f5ec] p-1"
                >
                    <button
                        type="button"
                        onClick={() => setViewMode('3d')}
                        aria-pressed={viewMode === '3d'}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                            viewMode === '3d'
                                ? 'bg-white text-[#0f7a45] shadow-sm'
                                : 'text-[#54685d] hover:text-[#12261f]'
                        }`}
                    >
                        <Box className="size-3.5" />
                        3D
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('2d')}
                        aria-pressed={viewMode === '2d'}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                            viewMode === '2d'
                                ? 'bg-white text-[#0f7a45] shadow-sm'
                                : 'text-[#54685d] hover:text-[#12261f]'
                        }`}
                    >
                        <MapPin className="size-3.5" />
                        2D
                    </button>
                </div>
            </div>

            <div className="grid gap-0 2xl:grid-cols-[minmax(0,1fr)_230px]">
                <div className="relative min-h-[320px] overflow-hidden bg-[#e8f1e5] sm:min-h-[390px]">
                    <div
                        className="h-full w-full transition-transform duration-700 ease-out"
                        style={{
                            transform:
                                viewMode === '3d'
                                    ? 'perspective(1500px) rotateX(16deg) rotateZ(-1.2deg) scale(1.07)'
                                    : 'none',
                            transformOrigin: 'center 62%',
                        }}
                    >
                        <svg
                            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                            className="h-full min-h-[320px] w-full sm:min-h-[390px]"
                            preserveAspectRatio="xMidYMid meet"
                            role="img"
                            aria-label={`Peta koridor ${conflict.projectA.nama} dan ${conflict.projectB.nama} dengan zona ${typeTone.zoneLabel}`}
                        >
                            <defs>
                                <linearGradient
                                    id="conflictMapBg"
                                    x1="0"
                                    y1="0"
                                    x2="1"
                                    y2="1"
                                >
                                    <stop offset="0%" stopColor="#f0f6e9" />
                                    <stop offset="55%" stopColor="#e8f1e4" />
                                    <stop offset="100%" stopColor="#dbe8e3" />
                                </linearGradient>
                                <pattern
                                    id="conflictMapGrid"
                                    width="30"
                                    height="30"
                                    patternUnits="userSpaceOnUse"
                                >
                                    <path
                                        d="M 30 0 L 0 0 0 30"
                                        fill="none"
                                        stroke="#d5e2d0"
                                        strokeWidth="0.8"
                                    />
                                </pattern>
                                <filter id="conflictGlow">
                                    <feGaussianBlur stdDeviation="6" />
                                </filter>
                            </defs>

                            <rect
                                width={WIDTH}
                                height={HEIGHT}
                                fill="url(#conflictMapBg)"
                            />
                            <rect
                                width={WIDTH}
                                height={HEIGHT}
                                fill="url(#conflictMapGrid)"
                                opacity="0.7"
                            />
                            <path
                                d="M -20 300 C 120 250, 190 330, 330 320 S 610 280, 760 340 L 760 420 L -20 420 Z"
                                fill="#c6dfe4"
                                opacity="0.55"
                            />
                            <path
                                d="M 40 90 C 190 45, 320 70, 470 30 S 650 35, 730 70"
                                fill="none"
                                stroke="#ffffff"
                                strokeWidth="16"
                                strokeLinecap="round"
                                opacity="0.7"
                            />
                            <path
                                d="M 54 50 C 270 210, 380 250, 684 300"
                                fill="none"
                                stroke="#ffffff"
                                strokeWidth="10"
                                strokeLinecap="round"
                                opacity="0.6"
                            />
                            {[
                                [94, 122, 38, 26],
                                [160, 184, 28, 22],
                                [270, 82, 42, 26],
                                [360, 154, 32, 22],
                                [460, 96, 44, 28],
                                [556, 180, 34, 24],
                                [618, 104, 38, 26],
                                [112, 246, 30, 22],
                                [540, 250, 32, 24],
                            ].map(([x, y, w, h], index) => (
                                <g key={index}>
                                    <rect
                                        x={x}
                                        y={y}
                                        width={w}
                                        height={h}
                                        rx={5}
                                        fill="#d7e5d1"
                                        stroke="#c8dac2"
                                    />
                                    <rect
                                        x={x + 4}
                                        y={y + 4}
                                        width={Math.max(6, w - 8)}
                                        height={Math.max(5, h - 8)}
                                        rx={3}
                                        fill="#eff5e9"
                                    />
                                </g>
                            ))}

                            <circle
                                cx={geometry.zoneCenter[0]}
                                cy={geometry.zoneCenter[1]}
                                r={geometry.radius + 8}
                                fill={zone}
                                opacity={0.12}
                                filter="url(#conflictGlow)"
                            />
                            <circle
                                cx={geometry.zoneCenter[0]}
                                cy={geometry.zoneCenter[1]}
                                r={geometry.radius}
                                fill={zone}
                                fillOpacity={0.17}
                                stroke={zone}
                                strokeWidth={1.8}
                                strokeDasharray="7 5"
                            />
                            <circle
                                cx={geometry.zoneCenter[0]}
                                cy={geometry.zoneCenter[1]}
                                r={4}
                                fill={zone}
                                stroke="#ffffff"
                                strokeWidth={2}
                            />

                            {renderProject(
                                conflict.projectA,
                                geometry.a,
                                projectAState,
                                '#0f7a45',
                                'A',
                            )}
                            {renderProject(
                                conflict.projectB,
                                geometry.b,
                                projectBState,
                                '#7c3aed',
                                'B',
                            )}
                        </svg>
                    </div>

                    <div
                        className="pointer-events-none absolute right-4 bottom-4 left-4 flex flex-wrap items-center gap-1.5"
                        aria-hidden="true"
                    >
                        {[
                            {
                                color: stateA.color,
                                label: `A · ${stateA.label}`,
                            },
                            {
                                color: stateB.color,
                                label: `B · ${stateB.label}`,
                            },
                        ].map((item) => (
                            <span
                                key={item.label}
                                className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/90 px-3 py-1.5 text-[13px] font-bold text-[#12261f] shadow-sm backdrop-blur"
                            >
                                <span
                                    className="size-2 rounded-full"
                                    style={{ backgroundColor: item.color }}
                                />
                                {item.label}
                            </span>
                        ))}
                    </div>
                </div>

                <aside className="grid content-start gap-2 border-t border-[#edf2e8] bg-[#f8faf4] p-4 2xl:border-t-0 2xl:border-l">
                    <div className="rounded-2xl bg-white p-3.5">
                        <p className="text-[13px] font-bold tracking-[0.08em] text-[#5f7468] uppercase">
                            Keterangan simulasi
                        </p>
                        <div className="mt-2.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-[#566b61]">
                                    Pekerjaan berjalan
                                </span>
                                <span className="text-base font-extrabold text-[#12261f] tabular-nums">
                                    {runningCount}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-[#566b61]">
                                    Bentrok berjalan
                                </span>
                                <span
                                    className={`text-base font-extrabold tabular-nums ${
                                        overlapActive
                                            ? 'text-red-600'
                                            : 'text-[#12261f]'
                                    }`}
                                >
                                    {overlapActive ? 1 : 0}
                                </span>
                            </div>
                            <div className="h-px bg-[#edf2e8]" />
                            <div>
                                <p className="text-[13px] font-semibold text-[#5f7468]">
                                    Koridor dipilih ·{' '}
                                    {focusedProject.instansiLabel}
                                </p>
                                <p className="mt-1 text-xs leading-relaxed font-bold text-[#12261f]">
                                    {remainingDays >= 0
                                        ? `Selesai dalam ${remainingDays} hari`
                                        : `Selesai ${Math.abs(remainingDays)} hari lalu`}
                                </p>
                                <p className="mt-0.5 truncate text-[13px] text-[#5f7468]">
                                    {focusedProject.nama}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl bg-white p-3.5">
                        <p className="flex items-center gap-1.5 text-[13px] font-bold tracking-[0.08em] text-[#5f7468] uppercase">
                            <CalendarClock className="size-3.5" />
                            Fokus koridor
                        </p>
                        <div className="mt-2 grid gap-1.5">
                            {[
                                {
                                    project: conflict.projectA,
                                    state: projectAState,
                                    side: 'A',
                                },
                                {
                                    project: conflict.projectB,
                                    state: projectBState,
                                    side: 'B',
                                },
                            ].map((item) => {
                                const active =
                                    focusedProjectId === item.project.id;
                                return (
                                    <button
                                        key={item.project.id}
                                        type="button"
                                        onClick={() =>
                                            setFocusedProjectId(item.project.id)
                                        }
                                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                                            active
                                                ? 'border-[#1bab65] bg-[#f0f8f2]'
                                                : 'border-transparent bg-[#f6f8f1] hover:border-[#d7e6d2]'
                                        }`}
                                    >
                                        <span className="min-w-0">
                                            <span className="flex items-center gap-1.5 text-[13px] font-bold text-[#12261f]">
                                                <span
                                                    className="size-2 shrink-0 rounded-full"
                                                    style={{
                                                        backgroundColor:
                                                            item.state.color,
                                                    }}
                                                />
                                                {item.side} ·{' '}
                                                {item.project.instansiLabel}
                                            </span>
                                            <span className="mt-0.5 block truncate text-[13px] text-[#5f7468]">
                                                {item.state.label}
                                            </span>
                                        </span>
                                        <span
                                            className={`shrink-0 rounded-full px-2 py-0.5 text-[13px] font-bold ${item.state.soft}`}
                                        >
                                            {active ? 'Aktif' : 'Pilih'}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <p className="text-[13px] leading-relaxed text-[#5f7468]">
                        {typeTone.zoneLabel} berpusat di titik terdekat kedua
                        koridor. Warna mengikuti jenis konflik dan status
                        kesepakatan.
                    </p>
                </aside>
            </div>
        </section>
    );
}
