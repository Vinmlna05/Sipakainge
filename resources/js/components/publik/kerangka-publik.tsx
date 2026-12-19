import '../../../css/publik.css';
import { Link } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Wordmark } from '@/components/landing/landing-parts';
import { login } from '@/routes';

type Menu = { teks: string; href: string; aktif?: boolean };

function DaftarMenu({ menu, onPilih }: { menu: Menu[]; onPilih?: () => void }) {
    return (
        <ul>
            {menu.map(({ teks, href, aktif }) => (
                <li key={teks}>
                    {href.startsWith('#') ? (
                        <a href={href} onClick={onPilih}>
                            {teks}
                        </a>
                    ) : (
                        <Link
                            href={href}
                            onClick={onPilih}
                            aria-current={aktif ? 'page' : undefined}
                        >
                            {teks}
                        </Link>
                    )}
                </li>
            ))}
        </ul>
    );
}

export function KakiSitus({ children }: { children?: ReactNode }) {
    return (
        <footer className="pb-kaki">
            <p>Tim “Izin Kompe”. All rights reserved.</p>
            {children && <p>{children}</p>}
            <small>
                Bangunan <a href="https://overturemaps.org">Overture Maps</a>{' '}
                (tinggi perkiraan) · Peta{' '}
                <a href="https://openfreemap.org">OpenFreeMap</a>{' '}
                <a href="https://www.openmaptiles.org">© OpenMapTiles</a>{' '}
                <a href="https://www.openstreetmap.org/copyright">
                    © OpenStreetMap
                </a>
            </small>
        </footer>
    );
}

/** Kerangka halaman warga: menu di atas, lalu logo dan tombol menu melayang. */
export function KerangkaPublik({
    menu,
    judul,
    children,
}: {
    menu: Menu[];
    judul: ReactNode;
    children: ReactNode;
}) {
    const logo = useRef<HTMLDivElement>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const [melayang, setMelayang] = useState(false);

    useEffect(() => {
        if (!logo.current) return;
        const io = new IntersectionObserver(([e]) =>
            setMelayang(!e.isIntersecting),
        );
        // Logo melayang baru muncul setelah logo kepala tidak terlihat.
        io.observe(logo.current);

        return () => io.disconnect();
    }, []);

    const tutup = () => dialog.current?.close();

    return (
        <div className={`pb ${melayang ? 'is-melayang' : ''}`}>
            <nav className="pb-nav" aria-label="Menu portal warga">
                <DaftarMenu menu={menu} />
                <Link href={login()} className="pb-nav__petugas">
                    Petugas
                </Link>
            </nav>

            <Link
                href="/"
                className="pb-logo-layang"
                aria-label="Sipakainge, ke beranda"
                inert={!melayang}
            >
                <Wordmark />
            </Link>
            <button
                type="button"
                className="pb-tombol-menu"
                aria-label="Buka menu"
                inert={!melayang}
                onClick={() => dialog.current?.showModal()}
            >
                <span />
                <span />
            </button>
            <dialog
                ref={dialog}
                className="pb-menu"
                aria-label="Menu"
                onClick={(e) => {
                    if (e.target === e.currentTarget) tutup();
                }}
            >
                <button
                    type="button"
                    className="pb-tombol-menu is-tutup"
                    aria-label="Tutup menu"
                    onClick={tutup}
                >
                    <span />
                    <span />
                </button>
                <DaftarMenu
                    menu={[...menu, { teks: 'Petugas', href: login.url() }]}
                    onPilih={tutup}
                />
            </dialog>

            <main>
                <header className="pb-judul">
                    <div ref={logo} className="pb-judul__logo">
                        <Link href="/" aria-label="Sipakainge, ke beranda">
                            <Wordmark />
                        </Link>
                    </div>
                    <div>{judul}</div>
                    <img src="/landing/petugas-catat.webp" alt="" />
                </header>
                {children}
            </main>

            <KakiSitus />
        </div>
    );
}
