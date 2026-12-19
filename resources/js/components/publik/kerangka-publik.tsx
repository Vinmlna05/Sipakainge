import '../../../css/publik.css';
import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { Wordmark } from '@/components/landing/landing-parts';
import { login } from '@/routes';

/** Panel krem di atas gambar dunia, dipakai semua halaman portal warga. */
export function KerangkaPublik({
    menu,
    children,
}: {
    menu: { teks: string; href: string; aktif?: boolean }[];
    children: ReactNode;
}) {
    return (
        <div className="pb">
            <div className="pb-dunia" aria-hidden="true" />
            <div className="pb-panel">
                <nav className="pb-nav" aria-label="Menu portal warga">
                    <ul>
                        {menu.map(({ teks, href, aktif }) => (
                            <li key={teks}>
                                {href.startsWith('#') ? (
                                    <a href={href}>{teks}</a>
                                ) : (
                                    <Link
                                        href={href}
                                        aria-current={
                                            aktif ? 'page' : undefined
                                        }
                                    >
                                        {teks}
                                    </Link>
                                )}
                            </li>
                        ))}
                    </ul>
                </nav>
                <main>{children}</main>
                <footer className="pb-kaki">
                    <Link href="/" aria-label="Sipakainge, ke beranda">
                        <Wordmark />
                    </Link>
                    <p>
                        Bangunan{' '}
                        <a href="https://tanahair.indonesia.go.id">
                            Badan Informasi Geospasial
                        </a>
                        . Peta <a href="https://openfreemap.org">OpenFreeMap</a>{' '}
                        <a href="https://www.openmaptiles.org">
                            © OpenMapTiles
                        </a>{' '}
                        <a href="https://www.openstreetmap.org/copyright">
                            © OpenStreetMap
                        </a>
                    </p>
                    <Link href={login()} className="pb-kaki__petugas">
                        Masuk petugas
                    </Link>
                </footer>
            </div>
        </div>
    );
}
