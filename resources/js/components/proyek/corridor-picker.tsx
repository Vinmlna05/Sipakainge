import { MapPin, Redo2, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import { useLebar } from '@/hooks/use-lebar';
import { labelInstansi } from '@/lib/instansi';
import {
    AREA_KOTA,
    LEBAR_PETA,
    NAMA_JALAN,
    TINGGI_PETA,
    projectToSvg,
    svgToProject,
    ukuranHurufPeta,
} from '@/lib/peta-simulasi';
import { tataLabel } from '@/lib/tata-label';
import type { ZonaTerpakai } from '@/types/sipakainge';

type Props = {
    points: [number, number][];
    onChange: (points: [number, number][]) => void;
    roadName?: string;
    /** Koridor proyek lain, supaya jarak ke pekerjaan lain terlihat. */
    zones?: ZonaTerpakai[];
    disabled?: boolean;
};

const MAX_POINTS = 30;

/** Pada pembesaran ini 50 m menjadi belasan piksel, cukup untuk diklik. */
const PEMBESARAN_RUAS = 12;

/** Lebar pita 50 m di kiri dan kanan koridor, dalam satuan peta. */
const PITA_50_M = 2.9;

function haversineMeters(a: [number, number], b: [number, number]): number {
    const toRad = (value: number) => (value * Math.PI) / 180;
    const dLat = toRad(b[1] - a[1]);
    const dLng = toRad(b[0] - a[0]);
    const lat1 = toRad(a[1]);
    const lat2 = toRad(b[1]);
    const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    return 6_371_000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function tanggalPendek(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
    }).format(new Date(`${iso}T12:00:00`));
}

export default function CorridorPicker({
    points,
    onChange,
    roadName,
    zones = [],
    disabled = false,
}: Props) {
    const [wadahRef, lebarWadah] = useLebar<HTMLDivElement>(LEBAR_PETA);
    const ukuranHuruf = ukuranHurufPeta(lebarWadah);
    const [seluruhKota, setSeluruhKota] = useState(false);

    const zonaRuas = zones.filter((zona) => zona.ruasJalan === roadName);
    const dekat = zonaRuas.length > 0 && !seluruhKota;
    const skala = dekat ? PEMBESARAN_RUAS : 1;
    const titikRuas = zonaRuas.flatMap((zona) =>
        zona.koridor.map(projectToSvg),
    );
    const tengah = (sumbu: 0 | 1) => {
        const nilai = titikRuas.map((titik) => titik[sumbu]);

        return (Math.min(...nilai) + Math.max(...nilai)) / 2;
    };
    const geser = dekat
        ? [
              tengah(0) - LEBAR_PETA / skala / 2,
              tengah(1) - TINGGI_PETA / skala / 2,
          ]
        : [0, 0];
    const keLayar = (titik: [number, number]): [number, number] => {
        const [x, y] = projectToSvg(titik);

        return [(x - geser[0]) * skala, (y - geser[1]) * skala];
    };

    const projected = points.map(keLayar);
    const zonaTampil = (dekat ? zonaRuas : zones).map((zona) => ({
        ...zona,
        titik: zona.koridor.map(keLayar),
        label: `${labelInstansi(zona.instansi)} · ${tanggalPendek(zona.tanggalMulai)}–${tanggalPendek(zona.tanggalSelesai)}`,
    }));
    const posisiLabel = dekat
        ? tataLabel(
              zonaTampil.map((zona) => ({
                  id: zona.id,
                  titik: zona.titik[0],
                  w: zona.label.length * ukuranHuruf * 0.56 + ukuranHuruf,
                  h: ukuranHuruf * 1.7,
              })),
              { x: 12, y: 60, w: LEBAR_PETA - 24, h: TINGGI_PETA - 140 },
          )
        : {};
    const tebalJalan = dekat ? 0.3 : 1;
    const lengthMeters = useMemo(() => {
        let total = 0;
        for (let i = 1; i < points.length; i += 1) {
            total += haversineMeters(points[i - 1], points[i]);
        }
        return Math.round(total);
    }, [points]);

    const polyline = projected.map(([x, y]) => `${x},${y}`).join(' ');

    const handleMapClick = (event: MouseEvent<SVGSVGElement>) => {
        if (disabled || points.length >= MAX_POINTS) {
            return;
        }

        const svg = event.currentTarget;
        const matrix = svg.getScreenCTM();
        if (!matrix) {
            return;
        }

        const cursor = svg.createSVGPoint();
        cursor.x = event.clientX;
        cursor.y = event.clientY;
        const diLayar = cursor.matrixTransform(matrix.inverse());
        const local = {
            x: diLayar.x / skala + geser[0],
            y: diLayar.y / skala + geser[1],
        };

        if (
            local.x < AREA_KOTA.kiri ||
            local.x > AREA_KOTA.kanan ||
            local.y < AREA_KOTA.atas ||
            local.y > AREA_KOTA.bawah
        ) {
            return;
        }

        onChange([...points, svgToProject(local.x, local.y)]);
    };

    const removeAt = (index: number) => {
        onChange(points.filter((_, idx) => idx !== index));
    };

    return (
        <div className="overflow-hidden rounded-[26px] border border-[#e4ece0] bg-[#f7f9f3]">
            <div ref={wadahRef} className="relative">
                <svg
                    viewBox="0 0 720 400"
                    className={`h-auto w-full touch-manipulation select-none ${
                        disabled ? 'cursor-not-allowed' : 'cursor-crosshair'
                    }`}
                    preserveAspectRatio="xMidYMid meet"
                    role="img"
                    aria-label="Peta top-down interaktif untuk menggambar koridor pekerjaan"
                    onClick={handleMapClick}
                >
                    <defs>
                        <pattern
                            id="pickerGrid"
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
                        <linearGradient
                            id="pickerSea"
                            x1="0"
                            y1="0"
                            x2="1"
                            y2="1"
                        >
                            <stop offset="0%" stopColor="#c7e2e8" />
                            <stop offset="100%" stopColor="#a7ccd6" />
                        </linearGradient>
                        <linearGradient
                            id="pickerLine"
                            x1="0"
                            y1="0"
                            x2="1"
                            y2="1"
                        >
                            <stop offset="0%" stopColor="#ccdc41" />
                            <stop offset="100%" stopColor="#1bab65" />
                        </linearGradient>
                    </defs>

                    <rect width="720" height="400" fill="url(#pickerGrid)" />
                    <g
                        transform={`scale(${skala}) translate(${-geser[0]} ${-geser[1]})`}
                    >
                        <path
                            d="M 0 0 L 62 0 Q 84 150 60 400 L 0 400 Z"
                            fill="url(#pickerSea)"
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
                            fill="#d9e9d1"
                            opacity="0.55"
                        />
                        <ellipse
                            cx="482"
                            cy="172"
                            rx="58"
                            ry="36"
                            fill="#d9e9d1"
                            opacity="0.55"
                        />
                        <ellipse
                            cx="186"
                            cy="94"
                            rx="54"
                            ry="30"
                            fill="#d9e9d1"
                            opacity="0.55"
                        />

                        <g
                            stroke="#ffffff"
                            strokeLinecap="round"
                            opacity="0.92"
                            fill="none"
                        >
                            <path
                                d="M 74 220 C 200 172, 360 160, 650 66"
                                strokeWidth={15 * tebalJalan}
                            />
                            <path
                                d="M 96 232 C 224 194, 402 180, 654 78"
                                stroke="#e8f0e4"
                                strokeWidth={2 * tebalJalan}
                                strokeDasharray="10 12"
                            />
                            <path
                                d="M 96 224 L 128 356"
                                strokeWidth={12 * tebalJalan}
                            />
                            <path
                                d="M 104 270 C 210 252, 360 284, 552 332"
                                strokeWidth={12 * tebalJalan}
                            />
                            <path
                                d="M 280 154 C 302 220, 316 280, 352 366"
                                strokeWidth={11 * tebalJalan}
                            />
                            <path
                                d="M 452 126 C 470 192, 492 246, 528 352"
                                strokeWidth={10 * tebalJalan}
                            />
                        </g>

                        <text
                            x="18"
                            y="384"
                            fill="#4c7480"
                            fontSize="11"
                            fontWeight="600"
                        >
                            Selat Makassar
                        </text>
                        <text
                            x="540"
                            y="382"
                            fill="#6d7f75"
                            fontSize="11"
                            fontWeight="700"
                        >
                            KOTA MAKASSAR
                        </text>

                        <rect
                            x={AREA_KOTA.kiri}
                            y={AREA_KOTA.atas}
                            width={AREA_KOTA.kanan - AREA_KOTA.kiri}
                            height={AREA_KOTA.bawah - AREA_KOTA.atas}
                            rx="16"
                            fill="none"
                            stroke="#1bab65"
                            strokeOpacity="0.14"
                            strokeWidth="1.5"
                            strokeDasharray="6 8"
                        />
                    </g>

                    {!dekat && lebarWadah >= 520 && (
                        <g
                            fontSize={ukuranHuruf}
                            fontWeight="600"
                            fill="#35483e"
                        >
                            {NAMA_JALAN.map(({ x, y, teks }) => (
                                <text key={teks} x={x} y={y}>
                                    {teks}
                                </text>
                            ))}
                        </g>
                    )}

                    {zonaTampil.map((zona) => {
                        const garis = {
                            points: zona.titik.join(' '),
                            fill: 'none',
                            strokeLinecap: 'round',
                            strokeLinejoin: 'round',
                        } as const;
                        const kotak = posisiLabel[zona.id];

                        return (
                            <g key={zona.id}>
                                {dekat && (
                                    <polyline
                                        {...garis}
                                        stroke="#e28a24"
                                        strokeOpacity="0.16"
                                        strokeWidth={PITA_50_M * skala}
                                    />
                                )}
                                <polyline
                                    {...garis}
                                    stroke="#b45309"
                                    strokeWidth="4"
                                    strokeDasharray={dekat ? '10 7' : undefined}
                                />
                                {kotak && (
                                    <>
                                        <line
                                            x1={zona.titik[0][0]}
                                            y1={zona.titik[0][1]}
                                            x2={Math.min(
                                                Math.max(
                                                    zona.titik[0][0],
                                                    kotak.x + 12,
                                                ),
                                                kotak.x + kotak.w - 12,
                                            )}
                                            y2={
                                                kotak.y > zona.titik[0][1]
                                                    ? kotak.y
                                                    : kotak.y + kotak.h
                                            }
                                            stroke="#b45309"
                                            strokeWidth="1.2"
                                        />
                                        <rect
                                            x={kotak.x}
                                            y={kotak.y}
                                            width={kotak.w}
                                            height={kotak.h}
                                            rx={kotak.h / 2}
                                            fill="#ffffff"
                                            stroke="#f0d9c0"
                                        />
                                        <text
                                            x={kotak.x + ukuranHuruf * 0.6}
                                            y={kotak.y + kotak.h / 2}
                                            dominantBaseline="central"
                                            fontSize={ukuranHuruf}
                                            fontWeight="600"
                                            fill="#7c3a06"
                                        >
                                            {zona.label}
                                        </text>
                                    </>
                                )}
                            </g>
                        );
                    })}

                    {projected.length > 1 && (
                        <>
                            <polyline
                                points={polyline}
                                fill="none"
                                stroke="#ffffff"
                                strokeWidth="9"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                opacity="0.9"
                            />
                            <polyline
                                points={polyline}
                                fill="none"
                                stroke="url(#pickerLine)"
                                strokeWidth="5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </>
                    )}

                    {projected.map(([x, y], index) => (
                        <g key={`${x}-${y}-${index}`}>
                            <circle cx={x} cy={y} r="13" fill="#0e251e" />
                            <circle
                                cx={x}
                                cy={y}
                                r="10"
                                fill={
                                    index === 0
                                        ? '#1bab65'
                                        : index === projected.length - 1
                                          ? '#ccdc41'
                                          : '#0f7a45'
                                }
                            />
                            <text
                                x={x}
                                y={y + 3.5}
                                textAnchor="middle"
                                fontSize="10"
                                fontWeight="800"
                                fill={
                                    index === projected.length - 1 &&
                                    index !== 0
                                        ? '#12261f'
                                        : '#ffffff'
                                }
                            >
                                {index + 1}
                            </text>
                        </g>
                    ))}

                    {projected.length === 0 && !dekat && zones.length === 0 && (
                        <g pointerEvents="none">
                            <circle
                                cx="360"
                                cy="198"
                                r="26"
                                fill="#ffffff"
                                fillOpacity="0.8"
                                stroke="#1bab65"
                                strokeOpacity="0.35"
                            />
                            <circle cx="360" cy="198" r="5" fill="#1bab65" />
                            <circle
                                cx="360"
                                cy="198"
                                r="13"
                                fill="none"
                                stroke="#ccdc41"
                                strokeWidth="2"
                                strokeDasharray="4 5"
                            />
                        </g>
                    )}
                </svg>

                <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/90 px-3 py-1.5 text-[10.5px] font-bold text-[#12261f] shadow-sm backdrop-blur">
                        <MapPin className="size-3.5 text-[#0f7a45]" />
                        {dekat ? `Sekitar ${roadName}` : 'Peta Makassar'}
                    </span>
                </div>

                {zonaRuas.length > 0 && (
                    <button
                        type="button"
                        onClick={() => setSeluruhKota(!seluruhKota)}
                        className="absolute top-3 right-3 cursor-pointer rounded-full bg-[#12261f] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#1d3a30]"
                    >
                        {dekat
                            ? 'Lihat seluruh kota'
                            : `Dekatkan ke ${roadName}`}
                    </button>
                )}

                <div className="pointer-events-none absolute right-3 bottom-3 rounded-2xl border border-white/80 bg-white/90 px-2.5 py-1 text-right shadow-sm backdrop-blur sm:px-3 sm:py-2">
                    <p className="sr-only text-[9.5px] font-semibold tracking-[0.08em] text-[#6d7f75] uppercase sm:not-sr-only">
                        Panjang koridor
                    </p>
                    <p className="text-sm font-extrabold tracking-[-0.02em] text-[#12261f] tabular-nums">
                        {lengthMeters.toLocaleString('id-ID')} m
                    </p>
                </div>
            </div>

            {zones.length > 0 && (
                <p className="border-t border-[#e4ece0] bg-[#fdfaf7] px-3.5 py-2.5 text-xs leading-relaxed text-[#7c3a06]">
                    {dekat
                        ? 'Garis putus-putus adalah zona terpakai proyek lain. Titik di dalam pita berjarak kurang dari 50 m dan bisa memicu konflik.'
                        : 'Garis cokelat adalah zona terpakai proyek lain. Pilih ruas jalannya untuk memperbesar peta.'}
                </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e4ece0] bg-white px-3.5 py-3">
                <div className="flex flex-wrap items-center gap-2">
                    <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10.5px] font-bold ${
                            points.length >= MAX_POINTS
                                ? 'bg-red-50 text-red-700'
                                : 'bg-[#f1f6ea] text-[#35483e]'
                        }`}
                    >
                        {points.length}/{MAX_POINTS} titik
                    </span>
                    <span className="text-[10.5px] font-medium text-[#6d7f75]">
                        {points.length === 0
                            ? 'Klik peta untuk menambah titik pertama.'
                            : points.length === 1
                              ? 'Proyek titik. Tambah 1 titik lagi untuk garis koridor.'
                              : 'Klik peta untuk melanjutkan garis koridor.'}
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        disabled={disabled || points.length === 0}
                        onClick={() => onChange(points.slice(0, -1))}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#dfe8da] bg-white px-3 text-[10.5px] font-bold text-[#35483e] transition-colors hover:bg-[#f5f8f0] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                        <Redo2 className="size-3.5 rotate-180" />
                        Hapus titik terakhir
                    </button>
                    <button
                        type="button"
                        disabled={disabled || points.length === 0}
                        onClick={() => onChange([])}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-transparent bg-[#f7f9f3] px-3 text-[10.5px] font-bold text-[#6d7f75] transition-colors hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                        <Trash2 className="size-3.5" />
                        Ulangi
                    </button>
                </div>
            </div>

            {points.length > 0 && (
                <div className="flex flex-wrap gap-1.5 border-t border-[#eef3e8] bg-[#fbfcf8] px-3.5 py-2.5">
                    {points.map(([lng, lat], index) => (
                        <button
                            key={`${index}-${lng}-${lat}`}
                            type="button"
                            disabled={disabled}
                            onClick={() => removeAt(index)}
                            title="Klik untuk menghapus titik ini"
                            className="group inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#e1eadb] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#35483e] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed"
                        >
                            <span className="flex size-4 items-center justify-center rounded-full bg-[#e8f5ec] text-[9px] font-extrabold text-[#0f7a45] group-hover:bg-red-100 group-hover:text-red-700">
                                {index + 1}
                            </span>
                            {lat.toFixed(4)}, {lng.toFixed(4)}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
