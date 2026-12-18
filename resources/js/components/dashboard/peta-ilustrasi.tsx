import { useLebar } from '@/hooks/use-lebar';
import { JalanUtama } from '@/components/dashboard/jalan-utama';
import { labelInstansi } from '@/lib/instansi';
import { warnaKonflik } from '@/lib/keadaan-peta';
import type { KeadaanProyek, ModePeta } from '@/lib/keadaan-peta';
import {
    LEBAR_PETA,
    NAMA_JALAN,
    projectToSvg,
    ukuranHurufPeta,
} from '@/lib/peta-simulasi';
import { tataLabel } from '@/lib/tata-label';
import type { ConflictItem, ProjectItem } from '@/types/sipakainge';

type Props = {
    projects: ProjectItem[];
    conflicts: ConflictItem[];
    keadaan: Record<string, KeadaanProyek>;
    mode: ModePeta;
    selectedProjectId: string | null;
    focusInstansi: string | null;
    onSelectProject: (project: ProjectItem) => void;
};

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

/** Cadangan tanpa internet saat peta Makassar dimuat atau gagal. */
export function PetaIlustrasi({
    projects,
    conflicts,
    keadaan,
    mode,
    selectedProjectId,
    focusInstansi,
    onSelectProject,
}: Props) {
    const [wadahRef, lebarWadah] = useLebar<HTMLDivElement>(LEBAR_PETA);
    const ringkas = lebarWadah < 520;
    const ukuranHuruf = ukuranHurufPeta(lebarWadah);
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

    return (
        <div ref={wadahRef} className="h-full w-full">
            <div
                className="h-full w-full transition-transform duration-700 ease-out"
                style={{
                    transform:
                        mode === '3d'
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
                        <linearGradient id="mapSea" x1="0" y1="0" x2="1" y2="1">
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
                        <radialGradient id="mapPark" cx="50%" cy="50%" r="50%">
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

                    <JalanUtama />

                    {mode === '3d' &&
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

                    {mode === '2d' &&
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
                            const zoneColor = warnaKonflik(conflict.tipe);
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
                        const state = keadaan[project.id];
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
                                    if (e.key === 'Enter' || e.key === ' ') {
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
                                    strokeDasharray={isOwn ? undefined : '5 4'}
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
                                    fillOpacity={isSelected || isOwn ? 1 : 0.92}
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
        </div>
    );
}
