import { Head, Link, usePoll } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowUpRight,
    CalendarRange,
    FileCheck2,
    FolderKanban,
    Lock,
    MapPin,
    Plus,
    RotateCcw,
    Search,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DashboardEmpty } from '@/components/dashboard/dashboard-state';
import MetricStrip from '@/components/dashboard/metric-strip';
import RevealTitle from '@/components/reveal-title';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { JEDA_POLLING } from '@/lib/polling';
import type { ProjectListItem, ProjectListProps } from '@/types/sipakainge';

const ALL = 'ALL';

type InstansiCode = ProjectListItem['instansi'];
type IzinStatus = NonNullable<ProjectListItem['statusIzin']>;
type PelaksanaanStatus = NonNullable<ProjectListItem['statusPelaksanaan']>;

const INSTANSI_META: Record<
    InstansiCode,
    { label: string; dot: string; soft: string }
> = {
    PEMKOT: {
        label: 'Pemkot',
        dot: '#0f7a45',
        soft: 'bg-[#e8f5ec] text-[#0f7a45]',
    },
    DINAS_PU: {
        label: 'Dinas PU',
        dot: '#e28a24',
        soft: 'bg-amber-50 text-amber-700',
    },
    PDAM: {
        label: 'PDAM',
        dot: '#0284c7',
        soft: 'bg-sky-50 text-sky-700',
    },
    PLN: {
        label: 'PLN',
        dot: '#eab308',
        soft: 'bg-yellow-50 text-yellow-700',
    },
    ISP: {
        label: 'ISP',
        dot: '#7c3aed',
        soft: 'bg-violet-50 text-violet-700',
    },
};

const IZIN_META: Record<
    IzinStatus,
    { label: string; dot: string; soft: string }
> = {
    BERIZIN: {
        label: 'Berizin',
        dot: '#1bab65',
        soft: 'bg-[#e8f5ec] text-[#0f7a45]',
    },
    DALAM_PENGAJUAN: {
        label: 'Dalam pengajuan',
        dot: '#eab308',
        soft: 'bg-amber-50 text-amber-700',
    },
    PERLU_REVISI: {
        label: 'Perlu revisi',
        dot: '#dc2626',
        soft: 'bg-red-50 text-red-700',
    },
};

const PELAKSANAAN_META: Record<
    PelaksanaanStatus,
    { label: string; dot: string; soft: string }
> = {
    DIRENCANAKAN: {
        label: 'Direncanakan',
        dot: '#0284c7',
        soft: 'bg-sky-50 text-sky-700',
    },
    SEDANG_BERJALAN: {
        label: 'Sedang berjalan',
        dot: '#e28a24',
        soft: 'bg-amber-50 text-amber-700',
    },
    SELESAI: {
        label: 'Selesai',
        dot: '#1bab65',
        soft: 'bg-[#e8f5ec] text-[#0f7a45]',
    },
};

const INSTANSI_OPTIONS = [
    { value: ALL, label: 'Semua instansi' },
    ...(
        Object.entries(INSTANSI_META) as [
            InstansiCode,
            (typeof INSTANSI_META)[InstansiCode],
        ][]
    ).map(([value, meta]) => ({ value, label: meta.label })),
];

const IZIN_OPTIONS = [
    { value: ALL, label: 'Semua status izin' },
    ...(
        Object.entries(IZIN_META) as [
            IzinStatus,
            (typeof IZIN_META)[IzinStatus],
        ][]
    ).map(([value, meta]) => ({ value, label: meta.label })),
];

const PELAKSANAAN_OPTIONS = [
    { value: ALL, label: 'Semua status pelaksanaan' },
    ...(
        Object.entries(PELAKSANAAN_META) as [
            PelaksanaanStatus,
            (typeof PELAKSANAAN_META)[PelaksanaanStatus],
        ][]
    ).map(([value, meta]) => ({ value, label: meta.label })),
];

function parseDate(iso: string): Date {
    return new Date(`${iso}T12:00:00`);
}

function formatHeroDate(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(parseDate(iso));
}

function formatRange(start: string, end: string): string {
    const startDate = parseDate(start);
    const endDate = parseDate(end);
    const sameYear = startDate.getFullYear() === endDate.getFullYear();
    const formatter = new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        ...(sameYear ? {} : { year: 'numeric' }),
    });

    return `${formatter.format(startDate)} – ${formatter.format(endDate)}${
        sameYear ? ` ${startDate.getFullYear()}` : ''
    }`;
}

function InstansiLabel({ code }: { code: InstansiCode }) {
    const meta = INSTANSI_META[code];

    return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#35483e]">
            <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: meta.dot }}
            />
            {meta.label}
        </span>
    );
}

function IzinBadge({ status }: { status: ProjectListItem['statusIzin'] }) {
    if (!status) {
        return <span className="text-[#a4b3aa]">—</span>;
    }

    const meta = IZIN_META[status];

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${meta.soft}`}
        >
            <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: meta.dot }}
            />
            {meta.label}
        </span>
    );
}

function PelaksanaanBadge({
    status,
}: {
    status: ProjectListItem['statusPelaksanaan'];
}) {
    if (!status) {
        return <span className="text-[#a4b3aa]">—</span>;
    }

    const meta = PELAKSANAAN_META[status];

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${meta.soft}`}
        >
            <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: meta.dot }}
            />
            {meta.label}
        </span>
    );
}

function FilterSelect({
    label,
    value,
    onValueChange,
    options,
}: {
    label: string;
    value: string;
    onValueChange: (value: string) => void;
    options: { value: string; label: string }[];
}) {
    return (
        <div className="min-w-0">
            <p className="mb-1.5 text-[11px] font-semibold text-[#6d7f75]">
                {label}
            </p>
            <Select value={value} onValueChange={onValueChange}>
                <SelectTrigger
                    aria-label={label}
                    className="h-11 w-full cursor-pointer rounded-2xl border-transparent bg-[#f3f6ee] px-3.5 text-xs font-semibold text-[#12261f] shadow-none focus-visible:border-[#1bab65] focus-visible:ring-[#1bab65]/25 data-[placeholder]:text-[#8b9b92]"
                >
                    <SelectValue />
                </SelectTrigger>
                <SelectContent
                    position="popper"
                    className="max-h-72 rounded-2xl border border-[#e4ece0] bg-white p-1.5 shadow-[0_20px_50px_-24px_rgba(16,45,37,0.45)]"
                >
                    {options.map((option) => (
                        <SelectItem
                            key={option.value}
                            value={option.value}
                            className="cursor-pointer rounded-xl px-3 py-2 text-xs focus:bg-[#eef3e8] focus:text-[#12261f]"
                        >
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

function ProgressBar({ value }: { value: number }) {
    const safeValue = Math.min(100, Math.max(0, value));

    return (
        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#eef3e8]">
            <div
                className="h-full rounded-full bg-gradient-to-r from-[#ccdc41] to-[#1bab65]"
                style={{ width: `${safeValue}%` }}
            />
        </div>
    );
}

export default function ProjectIndex({
    today,
    roleLabel,
    isAdmin,
    projects,
}: ProjectListProps) {
    usePoll(JEDA_POLLING, {}, { background: 'pause' });

    const [searchQuery, setSearchQuery] = useState('');
    const [instansiFilter, setInstansiFilter] = useState<string>(ALL);
    const [jenisFilter, setJenisFilter] = useState<string>(ALL);
    const [izinFilter, setIzinFilter] = useState<string>(ALL);
    const [pelaksanaanFilter, setPelaksanaanFilter] = useState<string>(ALL);
    const [kelurahanFilter, setKelurahanFilter] = useState<string>(ALL);

    const ownProjects = useMemo(
        () => projects.filter((project) => !project.isZoneOnly),
        [projects],
    );
    const zoneCount = projects.length - ownProjects.length;
    const inProgressCount = ownProjects.filter(
        (project) => project.statusPelaksanaan === 'SEDANG_BERJALAN',
    ).length;
    const pendingPermitCount = ownProjects.filter(
        (project) => project.statusIzin === 'DALAM_PENGAJUAN',
    ).length;
    const conflictedCount = ownProjects.filter(
        (project) => project.conflictIds.length > 0,
    ).length;

    const jenisOptions = useMemo(
        () => [
            { value: ALL, label: 'Semua jenis pekerjaan' },
            ...Array.from(new Set(projects.map((p) => p.jenisLabel)))
                .sort((a, b) => a.localeCompare(b, 'id'))
                .map((jenis) => ({ value: jenis, label: jenis })),
        ],
        [projects],
    );

    const kelurahanOptions = useMemo(
        () => [
            { value: ALL, label: 'Semua kelurahan' },
            ...Array.from(
                new Set(projects.flatMap((project) => project.kelurahan)),
            )
                .sort((a, b) => a.localeCompare(b, 'id'))
                .map((kelurahan) => ({ value: kelurahan, label: kelurahan })),
        ],
        [projects],
    );

    const filteredProjects = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return projects.filter((project) => {
            if (instansiFilter !== ALL && project.instansi !== instansiFilter) {
                return false;
            }
            if (jenisFilter !== ALL && project.jenisLabel !== jenisFilter) {
                return false;
            }
            if (izinFilter !== ALL && project.statusIzin !== izinFilter) {
                return false;
            }
            if (
                pelaksanaanFilter !== ALL &&
                project.statusPelaksanaan !== pelaksanaanFilter
            ) {
                return false;
            }
            if (
                kelurahanFilter !== ALL &&
                !project.kelurahan.includes(kelurahanFilter)
            ) {
                return false;
            }
            if (!query) {
                return true;
            }

            const haystack = [
                project.nama,
                INSTANSI_META[project.instansi].label,
                project.jenisLabel,
                project.ruasJalan,
                ...project.kelurahan,
            ]
                .join(' ')
                .toLowerCase();

            return haystack.includes(query);
        });
    }, [
        projects,
        searchQuery,
        instansiFilter,
        jenisFilter,
        izinFilter,
        pelaksanaanFilter,
        kelurahanFilter,
    ]);

    const hasActiveFilters =
        searchQuery.trim() !== '' ||
        instansiFilter !== ALL ||
        jenisFilter !== ALL ||
        izinFilter !== ALL ||
        pelaksanaanFilter !== ALL ||
        kelurahanFilter !== ALL;

    const resetFilters = () => {
        setSearchQuery('');
        setInstansiFilter(ALL);
        setJenisFilter(ALL);
        setIzinFilter(ALL);
        setPelaksanaanFilter(ALL);
        setKelurahanFilter(ALL);
    };

    const isPermitQueueView =
        searchQuery.trim() === '' &&
        instansiFilter === ALL &&
        jenisFilter === ALL &&
        izinFilter === 'DALAM_PENGAJUAN' &&
        pelaksanaanFilter === ALL &&
        kelurahanFilter === ALL;

    const togglePermitQueue = () => {
        resetFilters();
        if (!isPermitQueueView) {
            setIzinFilter('DALAM_PENGAJUAN');
        }
    };

    return (
        <>
            <Head title="Rencana Proyek" />
            <div className="dashboard-canvas relative isolate flex flex-1 flex-col overflow-hidden">
                <div className="relative mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-7 px-4 py-5 pb-16 sm:px-8 sm:py-7">
                    <header className="relative isolate overflow-hidden rounded-[34px] bg-[#0e251e] px-6 py-7 text-white shadow-[0_36px_90px_-48px_rgba(14,37,30,0.85)] sm:px-9 sm:py-10">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ccdc41] via-[#7bd065] to-[#1bab65]"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-28 right-[-6%] h-80 w-80 rounded-full bg-gradient-to-br from-[#ccdc41] to-[#1bab65] opacity-25 blur-3xl"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-36 left-[28%] h-72 w-72 rounded-full bg-[#1bab65] opacity-20 blur-3xl"
                        />
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 640 320"
                            className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[56%] opacity-40 md:block"
                        >
                            <defs>
                                <linearGradient
                                    id="projectHeroGradient"
                                    x1="0"
                                    y1="0"
                                    x2="1"
                                    y2="1"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor="#ccdc41"
                                        stopOpacity="0.65"
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor="#1bab65"
                                        stopOpacity="0.2"
                                    />
                                </linearGradient>
                            </defs>
                            <path
                                d="M 70 260 C 190 190, 240 110, 360 120 S 520 190, 650 64"
                                fill="none"
                                stroke="url(#projectHeroGradient)"
                                strokeWidth="1.5"
                                strokeDasharray="5 7"
                            />
                            <path
                                d="M 120 320 C 230 250, 330 220, 420 160 S 560 110, 680 120"
                                fill="none"
                                stroke="url(#projectHeroGradient)"
                                strokeWidth="1"
                            />
                            <circle
                                cx="360"
                                cy="120"
                                r="46"
                                fill="none"
                                stroke="#ccdc41"
                                strokeOpacity="0.25"
                            />
                            <circle
                                cx="360"
                                cy="120"
                                r="78"
                                fill="none"
                                stroke="#1bab65"
                                strokeOpacity="0.3"
                            />
                            <circle cx="360" cy="120" r="5" fill="#ccdc41" />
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
                                        <span className="size-2 rounded-full bg-gradient-to-r from-[#ccdc41] to-[#1bab65]" />
                                        Rencana proyek · {roleLabel}
                                    </span>
                                    <span className="text-white/30">/</span>
                                    <span>{formatHeroDate(today)} · WITA</span>
                                </div>
                                <RevealTitle
                                    as="h1"
                                    className="mt-5 text-[32px] leading-[1.04] font-extrabold tracking-[-0.04em] text-balance sm:text-[44px]"
                                >
                                    Rencana proyek{' '}
                                    <span className="bg-gradient-to-r from-[#ccdc41] via-[#9fe05c] to-[#1bab65] bg-clip-text text-transparent">
                                        infrastruktur
                                    </span>
                                </RevealTitle>
                                <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/65 sm:text-[15px]">
                                    {isAdmin
                                        ? 'Telusuri seluruh rencana proyek lintas instansi, saring berdasarkan izin dan status pelaksanaan, lalu buka detail tiap pekerjaan.'
                                        : `Pantau rencana proyek milik ${roleLabel} dan lihat metadata zona terpakai instansi lain di sekitar koridor.`}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <Link
                                    href="/proyek/tambah"
                                    className="group inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[#ccdc41] to-[#1bab65] px-5 text-sm font-bold text-[#081f18] shadow-[0_18px_38px_-18px_rgba(27,171,101,0.9)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-105 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e251e] focus-visible:outline-none"
                                >
                                    <Plus className="size-4 transition-transform duration-300 group-hover:rotate-90" />
                                    Rencana proyek
                                    <ArrowUpRight className="size-3.5 opacity-60 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                </Link>
                            </div>
                        </div>
                    </header>

                    <MetricStrip
                        items={[
                            {
                                label: 'Proyek terlihat',
                                value: projects.length,
                                dotColor: '#1bab65',
                                hint: isAdmin
                                    ? 'Seluruh instansi'
                                    : `${ownProjects.length} milik ${roleLabel} + ${zoneCount} zona`,
                            },
                            {
                                label: 'Sedang berjalan',
                                value: inProgressCount,
                                dotColor: '#eab308',
                                hint: isAdmin
                                    ? 'Lintas instansi'
                                    : `Milik ${roleLabel}`,
                            },
                            {
                                label: 'Dalam pengajuan',
                                value: pendingPermitCount,
                                dotColor: '#e28a24',
                                hint: 'Menunggu validasi izin',
                            },
                            {
                                label: 'Terdampak konflik',
                                value: conflictedCount,
                                dotColor: '#dc2626',
                                hint: 'Proyek dengan konflik aktif',
                            },
                        ]}
                    />

                    <section className="dashboard-surface p-4 sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="min-w-0">
                                <p className="dashboard-kicker inline-flex items-center gap-1.5">
                                    <SlidersHorizontal className="size-3.5 text-[#0f7a45]" />
                                    Pencarian & filter
                                </p>
                                <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                    Temukan rencana proyek
                                </h2>
                                <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#6d7f75]">
                                    Gabungkan pencarian ruas jalan dengan filter
                                    instansi, jenis pekerjaan, status izin, dan
                                    status pelaksanaan.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {isAdmin && (
                                    <button
                                        type="button"
                                        onClick={togglePermitQueue}
                                        aria-pressed={isPermitQueueView}
                                        title={
                                            isPermitQueueView
                                                ? 'Tampilkan semua proyek'
                                                : 'Tampilkan hanya proyek dalam pengajuan izin'
                                        }
                                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${
                                            isPermitQueueView
                                                ? 'bg-gradient-to-r from-[#ccdc41] to-[#1bab65] text-[#081f18] shadow-[0_12px_26px_-16px_rgba(27,171,101,0.85)]'
                                                : 'border border-[#cfe0c4] bg-white text-[#0f7a45] hover:bg-[#f0f7ea]'
                                        }`}
                                    >
                                        <FileCheck2 className="size-3.5" />
                                        Antrean izin
                                        <span
                                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                                isPermitQueueView
                                                    ? 'bg-[#081f18]/15 text-[#081f18]'
                                                    : 'bg-[#e8f2e1] text-[#0f7a45]'
                                            }`}
                                        >
                                            {pendingPermitCount}
                                        </span>
                                    </button>
                                )}
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f6ea] px-3 py-1.5 text-[11px] font-semibold text-[#35483e]">
                                    <span className="size-2 rounded-full bg-gradient-to-r from-[#ccdc41] to-[#1bab65]" />
                                    {filteredProjects.length} dari{' '}
                                    {projects.length} proyek
                                </span>
                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#dfe8da] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0f7a45] transition-colors hover:bg-[#f4f8f0]"
                                    >
                                        <RotateCcw className="size-3.5" />
                                        Reset filter
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="relative mt-4">
                            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[#7d8e84]" />
                            <Input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                aria-label="Cari ruas jalan, nama proyek, atau kelurahan"
                                placeholder="Cari ruas jalan, nama proyek, atau kelurahan..."
                                className="h-12 rounded-2xl border-transparent bg-[#f3f6ee] pr-10 pl-10 text-sm text-[#12261f] placeholder:text-[#8b9b92] focus-visible:border-[#1bab65] focus-visible:bg-white focus-visible:ring-[#1bab65]/20"
                            />
                            {searchQuery !== '' && (
                                <button
                                    type="button"
                                    aria-label="Hapus pencarian"
                                    onClick={() => setSearchQuery('')}
                                    className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#7d8e84] transition-colors hover:bg-[#e7efe1] hover:text-[#12261f]"
                                >
                                    <X className="size-3.5" />
                                </button>
                            )}
                        </div>

                        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                            <FilterSelect
                                label="Instansi"
                                value={instansiFilter}
                                onValueChange={setInstansiFilter}
                                options={INSTANSI_OPTIONS}
                            />
                            <FilterSelect
                                label="Jenis pekerjaan"
                                value={jenisFilter}
                                onValueChange={setJenisFilter}
                                options={jenisOptions}
                            />
                            <FilterSelect
                                label="Status izin"
                                value={izinFilter}
                                onValueChange={setIzinFilter}
                                options={IZIN_OPTIONS}
                            />
                            <FilterSelect
                                label="Status pelaksanaan"
                                value={pelaksanaanFilter}
                                onValueChange={setPelaksanaanFilter}
                                options={PELAKSANAAN_OPTIONS}
                            />
                            <FilterSelect
                                label="Kelurahan"
                                value={kelurahanFilter}
                                onValueChange={setKelurahanFilter}
                                options={kelurahanOptions}
                            />
                        </div>
                    </section>

                    <section className="dashboard-surface overflow-hidden">
                        <div className="flex flex-wrap items-end justify-between gap-3 p-4 pb-3 sm:p-6 sm:pb-4">
                            <div>
                                <p className="dashboard-kicker">
                                    Daftar rencana
                                </p>
                                <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                    Rencana proyek
                                </h2>
                                <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#6d7f75]">
                                    {isAdmin
                                        ? 'Semua proyek lintas instansi dengan akses penuh.'
                                        : 'Proyek milik instansi Anda dan metadata zona terpakai di sekitarnya.'}
                                </p>
                            </div>
                            <span className="inline-flex items-center gap-2 rounded-full bg-[#f1f6ea] px-3 py-1.5 text-[11px] font-semibold text-[#35483e]">
                                <FolderKanban className="size-3.5 text-[#0f7a45]" />
                                {filteredProjects.length} proyek ditampilkan
                            </span>
                        </div>

                        {!isAdmin && zoneCount > 0 && (
                            <div className="mx-4 mb-4 flex items-start gap-2.5 rounded-2xl bg-[#f3f6ee] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#6d7f75] sm:mx-6">
                                <Lock className="mt-0.5 size-3.5 shrink-0 text-[#0f7a45]" />
                                <p>
                                    Baris{' '}
                                    <strong className="font-semibold text-[#35483e]">
                                        zona terpakai
                                    </strong>{' '}
                                    hanya menampilkan instansi, jenis, ruas, dan
                                    tanggal. Nama proyek, progres, dan status
                                    izin instansi lain dibatasi sesuai hak
                                    akses.
                                </p>
                            </div>
                        )}

                        {filteredProjects.length === 0 ? (
                            <div className="border-t border-[#eef2ea]">
                                <DashboardEmpty
                                    title={
                                        hasActiveFilters
                                            ? 'Tidak ada proyek yang cocok'
                                            : 'Belum ada rencana proyek'
                                    }
                                    description={
                                        hasActiveFilters
                                            ? 'Coba ubah kata kunci atau reset filter untuk melihat daftar lengkap.'
                                            : 'Rencana proyek yang dibuat akan muncul di sini.'
                                    }
                                />
                                {hasActiveFilters && (
                                    <div className="flex justify-center pb-8">
                                        <button
                                            type="button"
                                            onClick={resetFilters}
                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ccdc41] to-[#1bab65] px-4 py-2 text-xs font-bold text-[#081f18] shadow-[0_14px_30px_-16px_rgba(27,171,65,0.8)] transition-all hover:-translate-y-0.5"
                                        >
                                            <RotateCcw className="size-3.5" />
                                            Reset filter
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="hidden overflow-x-auto border-t border-[#eef2ea] lg:block">
                                    <table className="w-full min-w-[1080px] text-left text-xs">
                                        <thead>
                                            <tr className="text-[11px] font-medium text-[#8b9b92]">
                                                <th className="py-3 pr-4 pl-6 font-medium">
                                                    Proyek
                                                </th>
                                                <th className="px-4 py-3 font-medium">
                                                    Instansi
                                                </th>
                                                <th className="px-4 py-3 font-medium">
                                                    Jenis
                                                </th>
                                                <th className="px-4 py-3 font-medium">
                                                    Ruas jalan
                                                </th>
                                                <th className="px-4 py-3 font-medium">
                                                    Jadwal
                                                </th>
                                                <th className="px-4 py-3 font-medium">
                                                    Status izin
                                                </th>
                                                <th className="px-4 py-3 font-medium">
                                                    Pelaksanaan
                                                </th>
                                                <th className="py-3 pr-6 pl-4 text-right font-medium">
                                                    Progres
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredProjects.map((project) => (
                                                <tr
                                                    key={project.id}
                                                    className="border-t border-[#eef2ea] transition-colors hover:bg-[#f7f9f3]/70"
                                                >
                                                    <td className="py-4 pr-4 pl-6">
                                                        {project.isZoneOnly ? (
                                                            <div className="flex items-center gap-2.5">
                                                                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#eef3e8] text-[#5f7468]">
                                                                    <Lock className="size-3.5" />
                                                                </span>
                                                                <div>
                                                                    <p className="font-semibold text-[#35483e]">
                                                                        Zona
                                                                        terpakai
                                                                    </p>
                                                                    <p className="mt-0.5 text-[11px] text-[#8b9b92]">
                                                                        Metadata
                                                                        terbatas
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <div>
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <Link
                                                                        href={`/proyek/${project.id}`}
                                                                        className="group inline-flex items-center gap-1 font-bold text-[#12261f] hover:text-[#0f7a45] hover:underline"
                                                                    >
                                                                        {
                                                                            project.nama
                                                                        }
                                                                        <ArrowUpRight className="size-3.5 text-[#a4b3aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f7a45]" />
                                                                    </Link>
                                                                    {project
                                                                        .conflictIds
                                                                        .length >
                                                                        0 && (
                                                                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                                                                            <AlertTriangle className="size-3" />
                                                                            Konflik
                                                                        </span>
                                                                    )}
                                                                    {project.izinBlockedReason && (
                                                                        <span
                                                                            title={
                                                                                project.izinBlockedReason
                                                                            }
                                                                            className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700"
                                                                        >
                                                                            <Lock className="size-3" />
                                                                            Izin
                                                                            tertahan
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="mt-1 text-[11px] text-[#8b9b92]">
                                                                    {project.id}
                                                                    {project.dampakLabel
                                                                        ? ` • ${project.dampakLabel}`
                                                                        : ''}
                                                                </p>
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <InstansiLabel
                                                            code={
                                                                project.instansi
                                                            }
                                                        />
                                                    </td>
                                                    <td className="px-4 py-4 text-[#35483e]">
                                                        {project.jenisLabel}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <span className="inline-flex items-center gap-1.5 text-[#35483e]">
                                                            <MapPin className="size-3.5 shrink-0 text-[#8b9b92]" />
                                                            {project.ruasJalan}
                                                        </span>
                                                        {project.kelurahan
                                                            .length > 0 && (
                                                            <p className="mt-1 text-[11px] text-[#8b9b92]">
                                                                {project.kelurahan.join(
                                                                    ', ',
                                                                )}
                                                            </p>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4 whitespace-nowrap text-[#6d7f75]">
                                                        {formatRange(
                                                            project.tanggalMulai,
                                                            project.tanggalSelesai,
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <IzinBadge
                                                            status={
                                                                project.statusIzin
                                                            }
                                                        />
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <PelaksanaanBadge
                                                            status={
                                                                project.statusPelaksanaan
                                                            }
                                                        />
                                                    </td>
                                                    <td className="py-4 pr-6 pl-4">
                                                        {project.progres ===
                                                        null ? (
                                                            <div className="text-right text-[#a4b3aa]">
                                                                —
                                                            </div>
                                                        ) : (
                                                            <div className="flex items-center justify-end gap-2">
                                                                <ProgressBar
                                                                    value={
                                                                        project.progres
                                                                    }
                                                                />
                                                                <span className="w-9 text-right font-bold text-[#12261f] tabular-nums">
                                                                    {
                                                                        project.progres
                                                                    }
                                                                    %
                                                                </span>
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="space-y-3 border-t border-[#eef2ea] p-4 lg:hidden">
                                    {filteredProjects.map((project) => (
                                        <article
                                            key={project.id}
                                            className="rounded-[22px] bg-[#f7f9f3] p-4"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    {project.isZoneOnly ? (
                                                        <div className="flex items-center gap-2">
                                                            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#5f7468]">
                                                                <Lock className="size-3.5" />
                                                            </span>
                                                            <div>
                                                                <p className="text-sm font-bold text-[#35483e]">
                                                                    Zona
                                                                    terpakai
                                                                </p>
                                                                <p className="text-[11px] text-[#8b9b92]">
                                                                    Metadata
                                                                    terbatas
                                                                </p>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <Link
                                                            href={`/proyek/${project.id}`}
                                                            className="inline-flex items-start gap-1 text-sm font-bold text-[#12261f] hover:text-[#0f7a45]"
                                                        >
                                                            {project.nama}
                                                            <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#a4b3aa]" />
                                                        </Link>
                                                    )}
                                                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                                        <InstansiLabel
                                                            code={
                                                                project.instansi
                                                            }
                                                        />
                                                        <span className="text-[11px] text-[#8b9b92]">
                                                            •{' '}
                                                            {project.jenisLabel}
                                                        </span>
                                                    </div>
                                                </div>
                                                {!project.isZoneOnly &&
                                                    project.statusIzin && (
                                                        <IzinBadge
                                                            status={
                                                                project.statusIzin
                                                            }
                                                        />
                                                    )}
                                            </div>

                                            <div className="mt-3 rounded-2xl bg-white/70 px-3 py-2.5 text-[11px] text-[#35483e]">
                                                <div className="flex items-start gap-2">
                                                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#8b9b92]" />
                                                    <div>
                                                        <p>
                                                            {project.ruasJalan}
                                                        </p>
                                                        {project.kelurahan
                                                            .length > 0 && (
                                                            <p className="mt-0.5 text-[#8b9b92]">
                                                                {project.kelurahan.join(
                                                                    ', ',
                                                                )}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="mt-2 flex items-start gap-2">
                                                    <CalendarRange className="mt-0.5 size-3.5 shrink-0 text-[#8b9b92]" />
                                                    <span>
                                                        {formatRange(
                                                            project.tanggalMulai,
                                                            project.tanggalSelesai,
                                                        )}
                                                    </span>
                                                </div>
                                            </div>

                                            {project.isZoneOnly ? (
                                                <p className="mt-3 text-[11px] leading-relaxed text-[#8b9b92]">
                                                    Detail proyek milik instansi
                                                    lain tidak ditampilkan
                                                    sesuai hak akses.
                                                </p>
                                            ) : (
                                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        {project.statusPelaksanaan && (
                                                            <PelaksanaanBadge
                                                                status={
                                                                    project.statusPelaksanaan
                                                                }
                                                            />
                                                        )}
                                                        {project.conflictIds
                                                            .length > 0 && (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-1 text-[10px] font-semibold text-red-700">
                                                                <AlertTriangle className="size-3" />
                                                                Konflik
                                                            </span>
                                                        )}
                                                        {project.izinBlockedReason && (
                                                            <span
                                                                title={
                                                                    project.izinBlockedReason
                                                                }
                                                                className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-1 text-[10px] font-semibold text-violet-700"
                                                            >
                                                                <Lock className="size-3" />
                                                                Izin tertahan
                                                            </span>
                                                        )}
                                                    </div>
                                                    {project.progres !==
                                                        null && (
                                                        <div className="flex items-center gap-2">
                                                            <ProgressBar
                                                                value={
                                                                    project.progres
                                                                }
                                                            />
                                                            <span className="text-[11px] font-bold text-[#12261f] tabular-nums">
                                                                {
                                                                    project.progres
                                                                }
                                                                %
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </article>
                                    ))}
                                </div>
                            </>
                        )}
                    </section>
                </div>
            </div>
        </>
    );
}

ProjectIndex.layout = {
    breadcrumbs: [
        {
            title: 'Ringkasan',
            href: '/dashboard',
        },
        {
            title: 'Rencana proyek',
            href: '/proyek',
        },
    ],
};
