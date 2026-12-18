import { GARIS_JALAN, projectToSvg } from '@/lib/peta-simulasi';

/** Jalan utama Makassar untuk peta SVG. `tebal` mengecil saat peta didekatkan. */
export function JalanUtama({ tebal = 1 }: { tebal?: number }) {
    return (
        <g
            fill="none"
            stroke="#ffffff"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.9"
        >
            {GARIS_JALAN.map((titik, indeks) => (
                <polyline
                    key={indeks}
                    points={titik
                        .map((t) => projectToSvg(t).join(','))
                        .join(' ')}
                    strokeWidth={12 * tebal}
                />
            ))}
        </g>
    );
}
