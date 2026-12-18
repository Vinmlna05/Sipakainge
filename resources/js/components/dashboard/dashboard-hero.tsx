import { Link } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import RevealTitle from '@/components/reveal-title';

type Props = {
    eyebrow: string;
    title: ReactNode;
    subtitle: string;
    today: string;
    accent?: string;
    variant?: 'default' | 'brand';
};

function formatHeroDate(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date(`${iso}T12:00:00`));
}

export default function DashboardHero({
    eyebrow,
    title,
    subtitle,
    today,
    accent = '#d8e45b',
    variant = 'default',
}: Props) {
    const isBrand = variant === 'brand';

    return (
        <header className="relative isolate overflow-hidden rounded-[28px] bg-[#0e251e] px-5 pt-5 pb-11 text-white shadow-[0_30px_70px_-48px_rgba(14,37,30,0.85)] sm:px-7">
            {isBrand && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ccdc41] via-[#7bd065] to-[#1bab65]"
                />
            )}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-28 right-[-6%] h-72 w-72 rounded-full opacity-25 blur-3xl"
                style={{ backgroundColor: accent }}
            />

            <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <p className="text-sm font-medium text-white/75">
                        {eyebrow} · {formatHeroDate(today)}
                    </p>
                    <RevealTitle
                        as="h1"
                        className="mt-1.5 text-2xl leading-tight font-extrabold tracking-[-0.03em] text-balance sm:text-[28px]"
                    >
                        {title}
                    </RevealTitle>
                    <p className="mt-1 hidden max-w-2xl text-base leading-relaxed text-white/75 sm:block">
                        {subtitle}
                    </p>
                </div>

                <Link
                    href="/proyek/tambah"
                    className={`inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-full px-4 text-base font-bold transition-[filter] hover:brightness-105 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e251e] focus-visible:outline-none sm:self-center ${
                        isBrand
                            ? 'bg-gradient-to-r from-[#ccdc41] to-[#1bab65] text-[#081f18]'
                            : 'bg-[#d8e45b] text-[#10251e]'
                    }`}
                >
                    <Plus aria-hidden="true" className="size-4" />
                    Rencana proyek
                </Link>
            </div>
        </header>
    );
}
