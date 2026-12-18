import {
    useEffect,
    useId,
    useRef,
    useState,
    type CSSProperties,
    type ReactNode,
} from 'react';
import { LANGKAH } from '@/components/landing/landing-data';

/** Tulisan logo bergaya stiker: isi putih, garis hijau, garis luar gelap. */
export function Wordmark({ className = '' }: { className?: string }) {
    const id = useId();
    return (
        <svg
            viewBox="0 0 620 190"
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
                fontFamily="Righteous"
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
                fontFamily="Righteous"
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

/** Layar pembuka: logo muncul, lingkaran warna melebar, lalu menutup. */
export function Pemuat({ onSelesai }: { onSelesai: () => void }) {
    const [tahap, setTahap] = useState<'muat' | 'buka' | 'selesai'>('muat');

    useEffect(() => {
        let batal = false;
        const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms));
        const kecil = window.matchMedia('(max-width: 768px)').matches;
        const gambar = [
            kecil ? '/landing/dunia-kecil.webp' : '/landing/dunia.webp',
            '/landing/petugas.webp',
        ].map((src) => {
            const i = new Image();
            i.src = src;
            return i.decode().catch(() => undefined);
        });

        // Tunggu gambar utama, tetapi tidak pernah lebih dari 5 detik.
        void Promise.all([
            jeda(1300),
            Promise.race([Promise.all(gambar), jeda(5000)]),
        ])
            .then(() => {
                if (!batal) setTahap('buka');
                return jeda(1750);
            })
            .then(() => {
                if (batal) return;
                setTahap('selesai');
                onSelesai();
            });

        return () => {
            batal = true;
        };
    }, [onSelesai]);

    if (tahap === 'selesai') return null;

    return (
        <div
            className={`ld-muat ${tahap === 'buka' ? 'is-buka' : ''}`}
            role="status"
        >
            <span className="sr-only">Memuat halaman</span>
            <div className="ld-muat__logo">
                <div>
                    <Wordmark />
                </div>
            </div>
            <div className="ld-muat__bulat ld-muat__bulat--hijau" />
            <div className="ld-muat__bulat ld-muat__bulat--lime" />
        </div>
    );
}

/** Tumpukan kartu langkah yang berganti sendiri. */
export function TumpukanKartu() {
    const [depan, setDepan] = useState(0);
    const [jeda, setJeda] = useState(false);
    const jumlah = LANGKAH.length;

    useEffect(() => {
        if (
            jeda ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            return;
        }
        const t = setInterval(() => setDepan((d) => (d + 1) % jumlah), 5000);
        return () => clearInterval(t);
    }, [jeda, jumlah]);

    return (
        <div
            className="ld-tumpuk"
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
                    >
                        <img
                            src={l.gambar}
                            alt=""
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
            <div className="ld-titik">
                {LANGKAH.map((l, i) => (
                    <button
                        key={l.judul}
                        type="button"
                        aria-label={`Langkah ${i + 1}: ${l.judul}`}
                        aria-current={i === depan}
                        onClick={() => setDepan(i)}
                    />
                ))}
            </div>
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
        const gerak = (e: PointerEvent) => {
            x = e.clientX;
            y = e.clientY;
            el.classList.add('is-ada');
            el.classList.toggle(
                'is-tautan',
                e.target instanceof Element &&
                    e.target.closest('a, button') !== null,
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
