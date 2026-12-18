import { Link } from '@inertiajs/react';
import { ArrowUpRight, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import RevealTitle from '@/components/reveal-title';

type Props = {
    eyebrow: string;
    title: ReactNode;
    subtitle: string;
    roleLabel: string;
    today: string;
    accent?: string;
    variant?: 'default' | 'brand';
    actionLabel: string;
    actionHref?: string;
    children?: ReactNode;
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
    roleLabel,
    today,
    accent = '#d8e45b',
    variant = 'default',
    actionLabel,
    actionHref = '/proyek/tambah',
    children,
}: Props) {
    const isBrand = variant === 'brand';

    return (
        <header className="relative isolate overflow-hidden rounded-[34px] bg-[#0e251e] px-6 py-7 text-white shadow-[0_36px_90px_-48px_rgba(14,37,30,0.85)] sm:px-9 sm:py-10">
            {isBrand && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ccdc41] via-[#7bd065] to-[#1bab65]"
                />
            )}
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute -top-28 right-[-6%] h-80 w-80 rounded-full blur-3xl ${
                    isBrand
                        ? 'bg-gradient-to-br from-[#ccdc41] to-[#1bab65] opacity-30'
                        : 'opacity-25'
                }`}
                style={isBrand ? undefined : { backgroundColor: accent }}
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-36 left-[30%] h-72 w-72 rounded-full bg-[#1bab65] opacity-20 blur-3xl"
            />
            <svg
                aria-hidden="true"
                viewBox="0 0 640 320"
                className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[58%] opacity-40 md:block"
            >
                <defs>
                    <linearGradient id="heroRoute" x1="0" y1="0" x2="1" y2="1">
                        <stop
                            offset="0%"
                            stopColor={isBrand ? '#ccdc41' : accent}
                            stopOpacity="0.55"
                        />
                        <stop
                            offset="100%"
                            stopColor={isBrand ? '#1bab65' : '#ffffff'}
                            stopOpacity={isBrand ? '0.35' : '0.08'}
                        />
                    </linearGradient>
                </defs>
                <path
                    d="M 70 260 C 190 190, 240 110, 360 120 S 520 190, 650 64"
                    fill="none"
                    stroke="url(#heroRoute)"
                    strokeWidth="1.5"
                    strokeDasharray="5 7"
                />
                <path
                    d="M 120 320 C 230 250, 330 220, 420 160 S 560 110, 680 120"
                    fill="none"
                    stroke="url(#heroRoute)"
                    strokeWidth="1"
                />
                <circle
                    cx="360"
                    cy="120"
                    r="46"
                    fill="none"
                    stroke={accent}
                    strokeOpacity="0.22"
                />
                <circle
                    cx="360"
                    cy="120"
                    r="78"
                    fill="none"
                    stroke={isBrand ? '#1bab65' : accent}
                    strokeOpacity="0.12"
                />
                <circle cx="360" cy="120" r="5" fill={accent} />
                <circle
                    cx="520"
                    cy="190"
                    r="4"
                    fill="#ffffff"
                    fillOpacity="0.45"
                />
                <circle
                    cx="190"
                    cy="190"
                    r="3.5"
                    fill="#ffffff"
                    fillOpacity="0.35"
                />
            </svg>

            <div className="relative z-10 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-white/65">
                        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 backdrop-blur">
                            <span
                                className={`size-1.5 rounded-full ${
                                    isBrand
                                        ? 'bg-gradient-to-r from-[#ccdc41] to-[#1bab65]'
                                        : ''
                                }`}
                                style={
                                    isBrand
                                        ? undefined
                                        : { backgroundColor: accent }
                                }
                            />
                            {eyebrow}
                        </span>
                        <span className="text-white/30">/</span>
                        <span>{formatHeroDate(today)} · WITA</span>
                    </div>
                    <RevealTitle
                        as="h1"
                        className="mt-5 text-[32px] leading-[1.04] font-extrabold tracking-[-0.04em] text-balance sm:text-[44px]"
                    >
                        {title}
                    </RevealTitle>
                    <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/65 sm:text-[15px]">
                        {subtitle}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <span className="hidden rounded-full border border-white/10 px-3.5 py-2 text-xs font-medium text-white/70 sm:inline-flex">
                        {roleLabel}
                    </span>
                    <Link
                        href={actionHref}
                        className={`group inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-bold transition-all duration-300 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e251e] focus-visible:outline-none ${
                            isBrand
                                ? 'bg-gradient-to-r from-[#ccdc41] to-[#1bab65] text-[#081f18] shadow-[0_18px_38px_-18px_rgba(27,171,101,0.9)] hover:brightness-105'
                                : 'bg-[#d8e45b] text-[#10251e] shadow-[0_18px_38px_-18px_rgba(216,228,91,0.85)] hover:bg-[#e4ef73]'
                        }`}
                    >
                        <Plus className="size-4 transition-transform duration-300 group-hover:rotate-90" />
                        {actionLabel}
                        <ArrowUpRight className="size-3.5 opacity-50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </Link>
                </div>
            </div>

            {children}
        </header>
    );
}
