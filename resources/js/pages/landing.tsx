import '../../css/landing.css';
import { Head, Link } from '@inertiajs/react';
import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type CSSProperties,
} from 'react';
import { CekKelurahan } from '@/components/landing/cek-kelurahan';
import {
    BAGIAN,
    CERITA,
    INSTANSI,
    tanggalDari,
    type Kelurahan,
    type Pekerjaan,
} from '@/components/landing/landing-data';
import {
    Cap,
    HurufMuncul,
    Kursor,
    Panah,
    Pemuat,
    Terlihat,
    TumpukanKartu,
    Wordmark,
} from '@/components/landing/landing-parts';
import { useDunia } from '@/components/landing/use-dunia';
import { scrollToTarget, setScrollLocked } from '@/lib/motion';
import { login } from '@/routes';

const JUMLAH_BAGIAN = 4;

function Nav({ onPilih }: { onPilih: (id: string) => void }) {
    return (
        <>
            {BAGIAN.slice(1, 1 + JUMLAH_BAGIAN).map((b) => (
                <li key={b.id}>
                    <a
                        href={`#${b.id}`}
                        onClick={(e) => {
                            e.preventDefault();
                            onPilih(b.id);
                        }}
                    >
                        {b.nama}
                    </a>
                </li>
            ))}
            <li>
                <a href="/publik">Peta</a>
            </li>
        </>
    );
}

export default function Landing({
    kelurahan,
    pekerjaan,
}: {
    kelurahan: Kelurahan[];
    pekerjaan: Pekerjaan[];
}) {
    const akar = useRef<HTMLDivElement>(null);
    const tombolMenu = useRef<HTMLButtonElement>(null);
    const aktif = useDunia(akar);
    const [siap, setSiap] = useState(false);
    const [menu, setMenu] = useState(false);
    const [jatuh, setJatuh] = useState(false);

    const selesaiMuat = useCallback(() => setSiap(true), []);

    useEffect(() => {
        setScrollLocked(!siap || menu || jatuh);
        return () => setScrollLocked(false);
    }, [siap, menu, jatuh]);

    useEffect(() => {
        if (!menu) return;
        const tutup = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            setMenu(false);
            tombolMenu.current?.focus();
        };
        window.addEventListener('keydown', tutup);
        return () => window.removeEventListener('keydown', tutup);
    }, [menu]);

    const keBagian = (id: string) => {
        const el = document.getElementById(id);
        if (!el) return;
        setMenu(false);
        scrollToTarget(el);
    };

    const keAtas = () => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            scrollToTarget(0, { immediate: true });
            return;
        }
        // Petugas jatuh menutupi layar, lalu halaman sudah kembali ke atas.
        setJatuh(true);
        setTimeout(() => scrollToTarget(0, { immediate: true }), 900);
        setTimeout(() => setJatuh(false), 1900);
    };

    const diAkhir = aktif === BAGIAN.length - 1;
    const bagian = BAGIAN[aktif];
    const tampilHitungan = aktif > 0 && !diAkhir;

    return (
        <div
            ref={akar}
            className={`ld ${siap ? 'is-siap' : ''} ${menu ? 'is-menu' : ''}`}
            data-aktif={aktif}
        >
            <Head title="Saling mengingatkan di jalan" />
            <Pemuat onSelesai={selesaiMuat} />

            <div className="ld-panggung" aria-hidden="true">
                <div className="ld-zoom" data-dunia-zoom>
                    <div className="ld-dunia" data-dunia="putar" />
                </div>
                <div className="ld-bayang" />
                <img
                    className="ld-tokoh ld-tokoh--a"
                    data-tokoh="a"
                    src="/landing/petugas-catat.webp"
                    alt=""
                />
                <img
                    className="ld-tokoh ld-tokoh--b"
                    data-tokoh="b"
                    src="/landing/petugas-ukur.webp"
                    alt=""
                />
                <img
                    className="ld-tokoh ld-tokoh--c"
                    data-tokoh="c"
                    src="/landing/kerucut.webp"
                    alt=""
                />
                <div className="ld-tokoh ld-tokoh--d" data-tokoh="d">
                    <img src="/landing/petugas-ukur.webp" alt="" />
                </div>
                <div className="ld-tokoh ld-tokoh--e" data-tokoh="e">
                    <img src="/landing/petugas-catat.webp" alt="" />
                </div>
                <div className="ld-alas" />
            </div>

            <header className="ld-kepala">
                <a
                    href="#beranda"
                    className="ld-logo"
                    aria-label="Sipakainge, ke atas"
                    tabIndex={aktif === 0 ? -1 : 0}
                    onClick={(e) => {
                        e.preventDefault();
                        keBagian('beranda');
                    }}
                >
                    <Wordmark />
                </a>
                <button
                    ref={tombolMenu}
                    type="button"
                    className="ld-tombol-menu"
                    aria-expanded={menu}
                    aria-controls="menu-utama"
                    aria-label={menu ? 'Tutup menu' : 'Buka menu'}
                    onClick={() => setMenu((m) => !m)}
                >
                    <span />
                    <span />
                </button>
            </header>

            <nav
                id="menu-utama"
                className="ld-menu"
                aria-label="Menu utama"
                inert={!menu}
            >
                <div className="ld-menu__kiri" aria-hidden="true">
                    <img src="/landing/petugas-ukur.webp" alt="" />
                </div>
                <div className="ld-menu__kanan">
                    <ul>
                        <Nav onPilih={keBagian} />
                    </ul>
                </div>
                {pekerjaan[0] && (
                    <a
                        className="ld-menu__kabar"
                        href={`/publik/proyek/${pekerjaan[0].id}`}
                    >
                        <b>Kabar jalan</b>
                        <span>
                            {pekerjaan[0].nama}, {pekerjaan[0].ruas}
                        </span>
                        <Panah />
                    </a>
                )}
            </nav>

            <main className="ld-isi">
                <section id="beranda" className="ld-beranda">
                    <nav className="ld-nav" data-awal aria-label="Navigasi">
                        <ul>
                            <Nav onPilih={keBagian} />
                        </ul>
                        <span>Makassar 2026</span>
                    </nav>

                    <div className="ld-judul" data-awal>
                        <p>
                            <small>Sebelum jalan digali,</small>
                            <span>
                                kita <em>saling</em>
                            </span>
                            <span>mengingatkan!</span>
                        </p>
                        <h1>
                            <Wordmark />
                        </h1>
                    </div>

                    <a href="/publik" className="ld-pil" data-awal>
                        <span>Peta Makassar</span>
                        <Panah />
                    </a>

                    <div className="ld-cek-tempat" data-awal>
                        <CekKelurahan
                            kelurahan={kelurahan}
                            pekerjaan={pekerjaan}
                        />
                    </div>
                </section>

                <section
                    id="pekerjaan"
                    className="ld-bagian ld-pekerjaan"
                    aria-label="Pekerjaan jalan terbaru"
                >
                    <Terlihat className="ld-kabar">
                        <Cap teks="Kabar jalan ★ Kabar jalan ★ " />
                        <ul>
                            {pekerjaan.slice(0, 3).map((p) => {
                                const t = tanggalDari(p.mulai);
                                return (
                                    <li key={p.id}>
                                        <a href={`/publik/proyek/${p.id}`}>
                                            <span className="ld-kabar__tgl">
                                                {t.atas}
                                                <br />
                                                {t.bawah}
                                            </span>
                                            <span className="ld-kabar__isi">
                                                <b>
                                                    {p.nama}, {p.ruas}
                                                </b>
                                                <small>
                                                    {p.instansi} ·{' '}
                                                    {p.berjalan
                                                        ? 'Sedang berjalan'
                                                        : 'Segera dimulai'}
                                                </small>
                                            </span>
                                        </a>
                                    </li>
                                );
                            })}
                        </ul>
                        <a href="/publik" className="ld-tombol">
                            Lihat semua
                            <Panah />
                        </a>
                        <p className="ld-simulasi">
                            Data simulasi bukan informasi aktual
                        </p>
                    </Terlihat>
                </section>

                <section
                    id="tentang"
                    className="ld-bagian ld-tentang"
                    aria-label="Tentang Sipakainge"
                >
                    <div className="ld-tentang__gambar">
                        <img
                            src="/sipakainge/images/roadworks.webp"
                            alt="Petugas menggali sisi jalan di permukiman Makassar"
                        />
                        <h2>
                            <span>Jalan mana</span>
                            <span>digali hari ini?</span>
                        </h2>
                    </div>
                    <div className="ld-cerita">
                        {CERITA.map((alinea) => (
                            <Terlihat key={alinea[0]} className="ld-alinea">
                                <p>
                                    {alinea.map((baris, i) => (
                                        <span
                                            key={baris}
                                            style={
                                                { '--i': i } as CSSProperties
                                            }
                                        >
                                            {baris}{' '}
                                        </span>
                                    ))}
                                </p>
                            </Terlihat>
                        ))}
                    </div>
                </section>

                <section
                    id="koordinasi"
                    className="ld-bagian ld-koordinasi"
                    aria-label="Cara kerja koordinasi"
                >
                    <div>
                        <TumpukanKartu />
                        <a
                            href="#beranda"
                            className="ld-tombol is-utama"
                            onClick={(e) => {
                                e.preventDefault();
                                keBagian('beranda');
                            }}
                        >
                            Cek kelurahanmu
                            <Panah />
                        </a>
                    </div>
                </section>

                <section
                    id="instansi"
                    className="ld-instansi"
                    aria-label="Instansi yang terlibat"
                >
                    <div className="ld-pita-bingkai" data-pita-bingkai>
                        <ul className="ld-pita" data-pita>
                            {INSTANSI.map((s, i) => (
                                <li
                                    key={s.nama}
                                    style={
                                        {
                                            '--warna': s.warna,
                                        } as CSSProperties
                                    }
                                >
                                    <div className="ld-pita__nama">
                                        <span>0{i + 1}</span>
                                        <h3>{s.nama}</h3>
                                        <p>{s.panjang}</p>
                                    </div>
                                    <div className="ld-poster">
                                        <img
                                            className="ld-poster__latar"
                                            src={s.gambar}
                                            alt=""
                                            style={{
                                                objectPosition: s.posisi,
                                            }}
                                        />
                                        <Wordmark className="ld-poster__logo" />
                                        {s.tokoh && (
                                            <img
                                                className="ld-poster__tokoh"
                                                src={s.tokoh}
                                                alt=""
                                            />
                                        )}
                                        <span className="ld-poster__no">
                                            0{i + 1}
                                        </span>
                                        <p>{s.tugas}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            </main>

            <footer id="penutup" className="ld-penutup">
                <div className="ld-penutup__cap" aria-hidden="true">
                    <Cap teks="Sipakatau ★ Sipakalebbi ★ Sipakainge ★ " />
                    <Wordmark />
                </div>
                <div className="ld-penutup__bawah">
                    <ul>
                        <li>
                            <a href="/publik">Peta publik</a>
                        </li>
                        <li>
                            <Link href={login()}>Petugas instansi</Link>
                        </li>
                    </ul>
                    <p>
                        Makassar Hackathon 2026 · Data simulasi bukan informasi
                        aktual
                    </p>
                </div>
            </footer>

            <div
                className={`ld-hitung ${tampilHitungan ? 'is-tampil' : ''}`}
                aria-hidden="true"
            >
                <p>
                    <b>0{aktif}</b>
                    <span>
                        <small>Bagian</small>0{JUMLAH_BAGIAN}
                    </span>
                    <i>{bagian.keterangan}</i>
                </p>
                <HurufMuncul key={bagian.id} teks={bagian.nama} />
            </div>

            <button
                type="button"
                className="ld-gulir"
                onClick={() =>
                    diAkhir ? keAtas() : keBagian(BAGIAN[aktif + 1].id)
                }
            >
                <svg viewBox="0 0 120 120" aria-hidden="true">
                    <circle cx="60" cy="60" r="58" />
                    <circle cx="60" cy="60" r="58" />
                </svg>
                <span>{diAkhir ? 'Ke atas' : 'Gulir'}</span>
                <Panah />
            </button>

            <div
                className={`ld-jatuh ${jatuh ? 'is-jatuh' : ''}`}
                aria-hidden="true"
            >
                <img src="/landing/petugas.webp" alt="" />
            </div>
            <Kursor />
        </div>
    );
}
