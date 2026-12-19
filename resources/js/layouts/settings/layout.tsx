import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { Kepala } from '@/components/petugas/bagian';
import { edit as editProfil } from '@/routes/profile';
import { edit as editSandi } from '@/routes/security';

export default function SettingsLayout({ children }: { children: ReactNode }) {
    const { url } = usePage();

    return (
        <>
            <Kepala judul="Pengaturan akun" />
            <nav className="pb-saring pt-tab" aria-label="Pengaturan akun">
                {[
                    { teks: 'Profil', href: editProfil.url() },
                    { teks: 'Kata sandi', href: editSandi.url() },
                ].map(({ teks, href }) => (
                    <Link
                        key={href}
                        href={href}
                        aria-current={url.startsWith(href) ? 'page' : undefined}
                    >
                        {teks}
                    </Link>
                ))}
            </nav>
            <section className="pt-bagian">{children}</section>
        </>
    );
}
