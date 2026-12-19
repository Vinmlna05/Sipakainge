import {
    useEffect,
    useId,
    useRef,
    useState,
    type CSSProperties,
    type PointerEvent,
    type ReactNode,
} from 'react';
import { LANGKAH } from '@/components/landing/landing-data';

/** Tulisan logo bergaya stiker: isi putih, garis hijau, garis luar gelap. */
export function Wordmark({ className = '' }: { className?: string }) {
    const id = useId();
    return (
        <svg
            viewBox="0 0 620 206"
            role="img"
            aria-label="Sipakainge Makassar"
            className={className}
        >
            <defs>
                <linearGradient id={id} x2="1" y2="0.4">
                    <stop stopColor="#ccdc41" />
                    <stop offset="1" stopColor="#1bab65" />
                </linearGradient>
                <path id={`${id}-busur`} d="M 296 60 Q 462 16 612 84" />
            </defs>
            <g
                fontFamily="Satoshi"
                fontWeight="900"
                fontSize="104"
                textAnchor="middle"
                strokeLinejoin="round"
            >
                {[
                    { stroke: '#102d25', strokeWidth: 44 },
                    { stroke: '#ffffff', strokeWidth: 34 },
                    { stroke: `url(#${id})`, strokeWidth: 25 },
                    { stroke: 'none', strokeWidth: 0 },
                ].map((g) => (
                    <text
                        key={g.strokeWidth}
                        x="310"
                        y="150"
                        fill="#ffffff"
                        textLength="548"
                        {...g}
                    >
                        Sipakainge
                    </text>
                ))}
            </g>
            <g
                fontFamily="Satoshi"
                fontWeight="900"
                fontSize="24"
                letterSpacing="1"
                strokeLinejoin="round"
            >
                <text stroke="#102d25" strokeWidth="11" fill="#102d25">
                    <textPath href={`#${id}-busur`}>
                        Makassar Infrastruktur
                    </textPath>
                </text>
                <text fill="#ccdc41">
                    <textPath href={`#${id}-busur`}>
                        Makassar Infrastruktur
                    </textPath>
                </text>
            </g>
        </svg>
    );
}

/** Cap bulat dengan tulisan yang berputar pelan. */
export function Cap({
    teks,
    className = '',
}: {
    teks: string;
    className?: string;
}) {
    const id = useId();
    return (
        <svg
            viewBox="0 0 120 120"
            aria-hidden="true"
            className={`ld-cap ${className}`}
        >
            <path
                id={id}
                fill="none"
                d="M60 60m-42 0a42 42 0 1 1 84 0a42 42 0 1 1-84 0"
            />
            <circle cx="60" cy="60" r="56" className="ld-cap__gerigi" />
            <circle cx="60" cy="60" r="32" className="ld-cap__dalam" />
            <text className="ld-cap__teks" textLength="258">
                <textPath href={`#${id}`}>{teks}</textPath>
            </text>
        </svg>
    );
}

export function Panah() {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="ld-panah">
            <path
                d="M3 12h17m-6-6 6 6-6 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
            />
        </svg>
    );
}

/** Huruf muncul satu per satu dari bawah. */
export function HurufMuncul({ teks }: { teks: string }) {
    return (
        <span className="ld-huruf" key={teks}>
            <span className="sr-only">{teks}</span>
            {teks.split('').map((h, i) => (
                <span
                    aria-hidden="true"
                    key={`${h}-${i}`}
                    style={{ '--i': i } as CSSProperties}
                >
                    {h}
                </span>
            ))}
        </span>
    );
}

/** Memberi kelas `is-lihat` selama elemen berada di tengah layar. */
export function Terlihat({
    children,
    className = '',
}: {
    children: ReactNode;
    className?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const io = new IntersectionObserver(
            ([e]) => el.classList.toggle('is-lihat', e.isIntersecting),
            { rootMargin: '-25% 0px -25% 0px' },
        );
        io.observe(el);
        return () => io.disconnect();
    }, []);
    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    );
}

/** Geseran sejauh ini sudah cukup untuk mengganti kartu. */
const BATAS_GESER = 70;

/** Tumpukan kartu langkah: digeser dengan mouse, jari, atau tombol panah. */
export function TumpukanKartu() {
    const [depan, setDepan] = useState(0);
    const [geser, setGeser] = useState<number | null>(null);
    const [jeda, setJeda] = useState(false);
    const awal = useRef(0);
    const jumlah = LANGKAH.length;

    const pindah = (arah: 1 | -1) =>
        setDepan((d) => (d + arah + jumlah) % jumlah);

    useEffect(() => {
        if (
            jeda ||
            geser !== null ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            return;
        }
        const t = setTimeout(() => setDepan((depan + 1) % jumlah), 6000);
        return () => clearTimeout(t);
    }, [jeda, geser, depan, jumlah]);

    const mulai = (e: PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        awal.current = e.clientX;
        setGeser(0);
    };
    const gerak = (e: PointerEvent<HTMLDivElement>) => {
        if (geser !== null) setGeser(e.clientX - awal.current);
    };
    const lepas = () => {
        if (geser === null) return;
        if (geser < -BATAS_GESER) pindah(1);
        else if (geser > BATAS_GESER) pindah(-1);
        setGeser(null);
    };

    return (
        <div
            className={`ld-tumpuk ${geser === null ? '' : 'is-geser'}`}
            role="group"
            aria-roledescription="korsel"
            aria-label="Cara kerja, geser atau pakai tombol panah"
            tabIndex={0}
            onPointerDown={mulai}
            onPointerMove={gerak}
            onPointerUp={lepas}
            onPointerCancel={() => setGeser(null)}
            onKeyDown={(e) => {
                if (e.key === 'ArrowRight') pindah(1);
                if (e.key === 'ArrowLeft') pindah(-1);
            }}
            onMouseEnter={() => setJeda(true)}
            onMouseLeave={() => setJeda(false)}
            onFocus={() => setJeda(true)}
            onBlur={() => setJeda(false)}
        >
            <Cap teks="Cara kerja ★ Cara kerja ★ " />
            {LANGKAH.map((l, i) => {
                const urut = (i - depan + jumlah) % jumlah;
                return (
                    <article
                        key={l.judul}
                        className="ld-kartu"
                        data-urut={urut}
                        aria-hidden={urut !== 0}
                        style={
                            urut === 0 && geser !== null
                                ? {
                                      transform: `translateX(${geser}px) rotate(${geser / 28 - 4}deg)`,
                                  }
                                : undefined
                        }
                    >
                        <img
                            src={l.gambar}
                            alt=""
                            draggable={false}
                            style={{ objectPosition: l.posisi }}
                        />
                        <div className="ld-kartu__isi">
                            <p className="ld-kartu__no">
                                <small>Langkah</small>#{i + 1}
                            </p>
                            <div>
                                <h3>{l.judul}</h3>
                                <p>{l.isi}</p>
                            </div>
                        </div>
                    </article>
                );
            })}
        </div>
    );
}

/** Lingkaran yang mengikuti kursor dengan warna berlawanan. */
export function Kursor() {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (
            !el ||
            !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            return;
        }
        let x = 0;
        let y = 0;
        let cx = 0;
        let cy = 0;
        let id = 0;
        const langkah = () => {
            cx += (x - cx) * 0.18;
            cy += (y - cy) * 0.18;
            el.style.translate = `${cx}px ${cy}px`;
            id =
                Math.abs(x - cx) + Math.abs(y - cy) > 0.2
                    ? requestAnimationFrame(langkah)
                    : 0;
        };
        const gerak = (e: globalThis.PointerEvent) => {
            x = e.clientX;
            y = e.clientY;
            el.classList.add('is-ada');
            el.classList.toggle(
                'is-tautan',
                e.target instanceof Element &&
                    e.target.closest('a, button, [role="option"]') !== null,
            );
            if (!id) id = requestAnimationFrame(langkah);
        };
        window.addEventListener('pointermove', gerak);
        return () => {
            window.removeEventListener('pointermove', gerak);
            cancelAnimationFrame(id);
        };
    }, []);
    return <div ref={ref} className="ld-kursor" aria-hidden="true" />;
}
