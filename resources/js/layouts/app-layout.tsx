import '../../css/publik.css';
import '../../css/petugas.css';
import { Link, router, usePage } from '@inertiajs/react';
import { Bell } from 'lucide-react';
import type { MouseEvent, ReactNode } from 'react';
import { Wordmark } from '@/components/landing/landing-parts';
import { KakiSitus } from '@/components/publik/kerangka-publik';
import { logout } from '@/routes';
import { terbaca } from '@/routes/notifikasi';
import { edit } from '@/routes/profile';
import type { NotificationItem } from '@/types/sipakainge';

type Menu = { teks: string; href: string; juga?: string };

const MENU_INSTANSI: Menu[] = [
    { teks: 'Beranda', href: '/dashboard' },
    { teks: 'Proyek', href: '/proyek' },
    { teks: 'Konflik', href: '/konflik', juga: '/rekomendasi' },
];

const MENU_SUPER_ADMIN: Menu[] = [
    {
        teks: 'Ringkasan',
        href: '/superadmin',
        juga: '/superadmin/konflik',
    },
    { teks: 'Pengguna', href: '/superadmin/pengguna' },
    { teks: 'Peran', href: '/superadmin/peran' },
    { teks: 'Login', href: '/superadmin/aktivitas-login' },
];

function menuAktif({ href, juga }: Menu, path: string): boolean {
    // Semua halaman Super Admin berawalan `/superadmin`.
    const cocok =
        href === '/superadmin' ? path === href : path.startsWith(href);

    return cocok || (juga !== undefined && path.startsWith(juga));
}

function tutupKotak(e: MouseEvent): void {
    e.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover();
}

function tandaiDibaca(): void {
    router.post(
        terbaca.url(),
        {},
        {
            preserveScroll: true,
            preserveState: true,
            only: ['notifications'],
        },
    );
}

function Pemberitahuan({ daftar }: { daftar: NotificationItem[] }) {
    const baru = daftar.filter((n) => n.unread).length;

    return (
        <>
            <button
                type="button"
                popoverTarget="pemberitahuan"
                aria-label={`Pemberitahuan, ${baru} belum dibaca`}
            >
                <Bell className="size-5" strokeWidth={2.4} />
                {baru > 0 && <b>{baru}</b>}
            </button>
            <div
                id="pemberitahuan"
                popover="auto"
                className="pt-turun"
                data-lenis-prevent
            >
                <header>
                    Pemberitahuan
                    {baru > 0 && (
                        <button type="button" onClick={tandaiDibaca}>
                            Tandai dibaca
                        </button>
                    )}
                </header>
                {daftar.length > 0 ? (
                    <ul>
                        {daftar.map(({ id, pesan, waktu, unread, tautan }) => {
                            const isi = (
                                <>
                                    {pesan}
                                    <small>{waktu}</small>
                                </>
                            );
                            const kelas = unread ? 'is-baru' : undefined;

                            return (
                                <li key={id}>
                                    {tautan ? (
                                        <Link
                                            href={tautan}
                                            className={kelas}
                                            onClick={tutupKotak}
                                        >
                                            {isi}
                                        </Link>
                                    ) : (
                                        <div className={kelas}>{isi}</div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <p>Belum ada kabar baru.</p>
                )}
            </div>
        </>
    );
}

/** Kerangka halaman petugas: satu menu di atas, isi selebar layar. */
export default function AppLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage<{ notifications?: NotificationItem[] }>();
    const { user } = props.auth;
    const superAdmin = user.role === 'SUPER_ADMIN';
    const path = url.split('?')[0];

    return (
        <div className="pb pt">
            <nav className="pb-nav" aria-label="Menu petugas">
                <Link
                    href={user.homeUrl ?? '/dashboard'}
                    className="pt-nav__logo"
                    aria-label="Sipakainge, ke halaman utama petugas"
                >
                    <Wordmark />
                </Link>
                <ul>
                    {(superAdmin ? MENU_SUPER_ADMIN : MENU_INSTANSI).map(
                        (menu) => (
                            <li key={menu.href}>
                                <Link
                                    href={menu.href}
                                    aria-current={
                                        menuAktif(menu, path)
                                            ? 'page'
                                            : undefined
                                    }
                                >
                                    {menu.teks}
                                </Link>
                            </li>
                        ),
                    )}
                </ul>
                <div className="pt-nav__alat">
                    {!superAdmin && (
                        <Pemberitahuan daftar={props.notifications ?? []} />
                    )}
                    <button type="button" popoverTarget="akun">
                        {user.roleLabel}
                    </button>
                    <div id="akun" popover="auto" className="pt-turun">
                        <header>
                            <span>
                                {user.name}
                                <small>{user.email}</small>
                            </span>
                        </header>
                        <ul>
                            <li>
                                <Link href={edit()} onClick={tutupKotak}>
                                    Pengaturan akun
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href={logout()}
                                    as="button"
                                    onClick={() => router.flushAll()}
                                    data-test="logout-button"
                                >
                                    Keluar
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>
            </nav>
            <main>{children}</main>
            <KakiSitus>Data simulasi</KakiSitus>
        </div>
    );
}
