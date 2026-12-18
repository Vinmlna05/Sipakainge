import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowUpRight,
    Building2,
    CalendarRange,
    CheckCircle2,
    ChevronRight,
    Clock,
    Filter,
    Layers,
    MapPin,
    Pause,
    Phone,
    Play,
    RotateCcw,
    ShieldAlert,
    Sparkles,
    UserRound,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DashboardEmpty } from '@/components/dashboard/dashboard-state';
import ConflictOverlapMap from '@/components/konflik/conflict-overlap-map';
import RevealTitle from '@/components/reveal-title';
import GanttTimeline from '@/components/konflik/gantt-timeline';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type {
    ConflictDetailItem,
    KonflikWorkspaceProps,
} from '@/types/sipakainge';

const ALL = 'ALL';

const LEVEL_META: Record<
    ConflictDetailItem['tingkat'],
    { label: string; dot: string; soft: string; ring: string }
> = {
    TINGGI: {
        label: 'Tinggi / merah',
        dot: '#dc2626',
        soft: 'bg-red-50 text-red-700',
        ring: 'border-red-200',
    },
    SEDANG: {
        label: 'Sedang / kuning',
        dot: '#ca8a04',
        soft: 'bg-amber-50 text-amber-700',
        ring: 'border-amber-200',
    },
    UNGU: {
        label: 'Potensi ungu',
        dot: '#7c3aed',
        soft: 'bg-violet-50 text-violet-700',
        ring: 'border-violet-200',
    },
};

const STATUS_META: Record<
    ConflictDetailItem['status'],
    { label: string; soft: string; dot: string }
> = {
    BARU: {
        label: 'Konflik baru',
        soft: 'bg-[#eef4f8] text-[#2f6078]',
        dot: '#4b8aa8',
    },
    DALAM_KOORDINASI: {
        label: 'Dalam koordinasi',
        soft: 'bg-amber-50 text-amber-700',
        dot: '#e28a24',
    },
    DISEPAKATI: {
        label: 'Disepakati',
        soft: 'bg-[#e8f5ec] text-[#0f7a45]',
        dot: '#1bab65',
    },
    TERSELESAIKAN: {
        label: 'Terselesaikan',
        soft: 'bg-slate-100 text-slate-600',
        dot: '#94a3b8',
    },
};

const TYPE_LABEL: Record<ConflictDetailItem['tipe'], string> = {
    LOKASI_JADWAL: 'Bentrok lokasi & jadwal',
    GALI_TUTUP_GALI: 'Gali-tutup-gali',
    JADWAL_BERDEKATAN: 'Jadwal berdekatan',
};

const LEVEL_OPTIONS = [
    { value: ALL, label: 'Semua tingkat' },
    { value: 'TINGGI', label: 'Tinggi / merah' },
    { value: 'SEDANG', label: 'Sedang / kuning' },
    { value: 'UNGU', label: 'Potensi ungu' },
];

const TYPE_OPTIONS = [
    { value: ALL, label: 'Semua jenis' },
    { value: 'LOKASI_JADWAL', label: 'Bentrok lokasi & jadwal' },
    { value: 'GALI_TUTUP_GALI', label: 'Gali-tutup-gali' },
    { value: 'JADWAL_BERDEKATAN', label: 'Jadwal berdekatan' },
];

const STATUS_OPTIONS = [
    { value: ALL, label: 'Semua status' },
    { value: 'BARU', label: 'Konflik baru' },
    { value: 'DALAM_KOORDINASI', label: 'Dalam koordinasi' },
    { value: 'DISEPAKATI', label: 'Disepakati' },
    { value: 'TERSELESAIKAN', label: 'Terselesaikan' },
];

function parseIso(iso: string): Date {
    return new Date(`${iso}T12:00:00`);
}

function addDays(iso: string, days: number): string {
    const date = parseIso(iso);
    date.setDate(date.getDate() + days);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function diffDays(later: string, earlier: string): number {
    return Math.round(
        (parseIso(later).getTime() - parseIso(earlier).getTime()) / 86_400_000,
    );
}

function formatDateId(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(parseIso(iso));
}

function formatShortDate(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(parseIso(iso));
}

function LevelBadge({
    tingkat,
    label,
}: {
    tingkat: ConflictDetailItem['tingkat'];
    label?: string;
}) {
    const meta = LEVEL_META[tingkat];
    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${meta.soft}`}
        >
            <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: meta.dot }}
            />
            {label ?? meta.label}
        </span>
    );
}

function StatusBadge({
    status,
    label,
}: {
    status: ConflictDetailItem['status'];
    label?: string;
}) {
    const meta = STATUS_META[status];
    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${meta.soft}`}
        >
            <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: meta.dot }}
            />
            {label ?? meta.label}
        </span>
    );
}

function pairKey(item: ConflictDetailItem): string {
    return [item.instansiALabel, item.instansiBLabel].sort().join('|');
}

export default function ConflictWorkspace({
    today,
    roleLabel,
    isAdmin,
    conflicts,
    selectedConflict,
    roleVariant,
}: KonflikWorkspaceProps) {
    const [levelFilter, setLevelFilter] = useState(ALL);
    const [typeFilter, setTypeFilter] = useState(ALL);
    const [statusFilter, setStatusFilter] = useState(ALL);
    const [pairFilter, setPairFilter] = useState<string | null>(null);
    const [simOffset, setSimOffset] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(false);

    const simBounds = useMemo(() => {
        if (selectedConflict === null) {
            return { min: 0, max: 0, defaultOffset: 0 };
        }
        const starts = [
            selectedConflict.projectA.tanggalMulai,
            selectedConflict.projectB.tanggalMulai,
        ];
        const ends = [
            selectedConflict.projectA.tanggalSelesai,
            selectedConflict.projectB.tanggalSelesai,
        ];
        const rangeStart = addDays(starts.slice().sort()[0], -3);
        const rangeEnd = addDays(ends.slice().sort().slice(-1)[0], 3);

        return {
            min: diffDays(rangeStart, today),
            max: diffDays(rangeEnd, today),
            defaultOffset: Math.min(
                diffDays(rangeEnd, today),
                Math.max(diffDays(rangeStart, today), 0),
            ),
        };
    }, [selectedConflict, today]);

    useEffect(() => {
        setSimOffset(simBounds.defaultOffset);
        setIsPlaying(false);
    }, [selectedConflict?.id, simBounds.defaultOffset]);

    useEffect(() => {
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        const update = () => setReducedMotion(media.matches);
        update();
        media.addEventListener('change', update);
        return () => media.removeEventListener('change', update);
    }, []);

    useEffect(() => {
        if (!isPlaying || reducedMotion || selectedConflict === null) {
            return;
        }
        const timer = window.setInterval(() => {
            setSimOffset((current) =>
                current >= simBounds.max ? simBounds.min : current + 1,
            );
        }, 420);
        return () => window.clearInterval(timer);
    }, [isPlaying, reducedMotion, selectedConflict, simBounds]);

    const simDate = addDays(today, simOffset);
    const isSimulated = simDate !== today;

    const filteredConflicts = useMemo(() => {
        return conflicts.filter((conflict) => {
            if (levelFilter !== ALL && conflict.tingkat !== levelFilter) {
                return false;
            }
            if (typeFilter !== ALL && conflict.tipe !== typeFilter) {
                return false;
            }
            if (statusFilter !== ALL && conflict.status !== statusFilter) {
                return false;
            }
            if (pairFilter !== null && pairKey(conflict) !== pairFilter) {
                return false;
            }
            return true;
        });
    }, [conflicts, levelFilter, statusFilter, typeFilter, pairFilter]);

    const activeFilterCount =
        (levelFilter !== ALL ? 1 : 0) +
        (typeFilter !== ALL ? 1 : 0) +
        (statusFilter !== ALL ? 1 : 0) +
        (pairFilter !== null ? 1 : 0);

    const resetFilters = () => {
        setLevelFilter(ALL);
        setTypeFilter(ALL);
        setStatusFilter(ALL);
        setPairFilter(null);
    };

    const togglePairFilter = (pair: string) => {
        setPairFilter((current) => (current === pair ? null : pair));
        setLevelFilter(ALL);
        setTypeFilter(ALL);
        setStatusFilter(ALL);
    };

    const selected = selectedConflict;
    const selectedTone = selected ? LEVEL_META[selected.tingkat] : null;

    return (
        <>
            <Head title={`${roleVariant.title} · Deteksi konflik`} />
            <div className="dashboard-canvas min-h-full">
                <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-5 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
                    <section className="relative isolate overflow-hidden rounded-[32px] bg-[#0e251e] px-6 py-7 text-white shadow-[0_36px_90px_-48px_rgba(14,37,30,0.9)] sm:px-8 sm:py-9">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-28 right-[-6%] size-80 rounded-full bg-[#ccdc41] opacity-20 blur-3xl"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-36 left-1/4 size-80 rounded-full bg-[#1bab65] opacity-25 blur-3xl"
                        />
                        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                            <div className="max-w-3xl">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-white/75">
                                        <span className="size-1.5 rounded-full bg-[#ccdc41]" />
                                        {roleVariant.eyebrow}
                                    </span>
                                    <span className="rounded-full bg-white/10 px-3 py-1 text-[10.5px] font-bold text-white/70">
                                        {roleLabel}
                                    </span>
                                    {isAdmin && (
                                        <span className="rounded-full bg-[#ccdc41]/15 px-3 py-1 text-[10.5px] font-bold text-[#e2ee7e]">
                                            Fasilitator kota
                                        </span>
                                    )}
                                </div>
                                <RevealTitle
                                    as="h1"
                                    className="mt-4 text-[28px] leading-[1.06] font-extrabold tracking-[-0.045em] text-balance sm:text-[38px]"
                                >
                                    {roleVariant.title}
                                </RevealTitle>
                                <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-white/65 sm:text-sm">
                                    {roleVariant.subtitle}
                                </p>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white/85">
                                    <AlertTriangle className="size-4 text-[#ccdc41]" />
                                    {conflicts.length} konflik terpantau
                                </span>
                                {selected && (
                                    <Link
                                        href={`/rekomendasi/${selected.id}`}
                                        className="inline-flex h-10 items-center gap-2 rounded-full bg-[#ccdc41] px-4 text-xs font-extrabold text-[#0e251e] transition-colors hover:bg-[#dce970]"
                                    >
                                        <Sparkles className="size-4" />
                                        Lihat rekomendasi
                                    </Link>
                                )}
                            </div>
                        </div>
                    </section>

                    <section
                        aria-label="Indikator laporan peran"
                        className="grid grid-cols-2 gap-2.5 lg:grid-cols-4"
                    >
                        {roleVariant.kpis.map((kpi) => (
                            <div
                                key={kpi.label}
                                className="rounded-[24px] border border-[#e5ebdf] bg-white p-4 shadow-[0_20px_50px_-42px_rgba(16,45,37,0.5)] sm:p-5"
                            >
                                <div className="flex items-start gap-2 text-[11px] leading-snug font-semibold text-[#566b61]">
                                    <span
                                        className="mt-0.5 size-2 shrink-0 rounded-full"
                                        style={{
                                            backgroundColor: kpi.dotColor,
                                            boxShadow: `0 0 0 4px ${kpi.dotColor}1f`,
                                        }}
                                    />
                                    <span>{kpi.label}</span>
                                </div>
                                <p className="mt-2.5 text-[30px] leading-none font-extrabold tracking-[-0.05em] text-[#12261f] tabular-nums sm:text-[36px]">
                                    {kpi.value}
                                </p>
                                <p className="mt-2 text-[10.5px] leading-relaxed text-[#7d8e84]">
                                    {kpi.hint}
                                </p>
                            </div>
                        ))}
                    </section>

                    <div className="grid items-start gap-5 lg:grid-cols-[minmax(300px,370px)_minmax(0,1fr)]">
                        <aside className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-4">
                            <section className="rounded-[26px] border border-[#e5ebdf] bg-white p-4 shadow-[0_24px_60px_-44px_rgba(16,45,37,0.45)]">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="text-[10px] font-bold tracking-[0.08em] text-[#7d8e84] uppercase">
                                            Daftar konflik
                                        </p>
                                        <h2 className="mt-0.5 text-base font-extrabold tracking-[-0.02em] text-[#12261f]">
                                            Peringatan dini konflik
                                        </h2>
                                    </div>
                                    <span className="rounded-full bg-[#f1f6ec] px-2.5 py-1 text-[10.5px] font-bold text-[#35483e]">
                                        {filteredConflicts.length}/
                                        {conflicts.length}
                                    </span>
                                </div>

                                <div className="mt-3.5 grid gap-2">
                                    <Select
                                        value={levelFilter}
                                        onValueChange={setLevelFilter}
                                    >
                                        <SelectTrigger
                                            aria-label="Filter tingkat konflik"
                                            className="h-9 w-full rounded-xl border-[#dfe8da] bg-[#f7f9f3] text-xs"
                                        >
                                            <Filter className="size-3.5 text-[#6d7f75]" />
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {LEVEL_OPTIONS.map((option) => (
                                                <SelectItem
                                                    key={option.value}
                                                    value={option.value}
                                                >
                                                    {option.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <div className="grid grid-cols-2 gap-2">
                                        <Select
                                            value={typeFilter}
                                            onValueChange={setTypeFilter}
                                        >
                                            <SelectTrigger
                                                aria-label="Filter jenis konflik"
                                                className="h-9 w-full rounded-xl border-[#dfe8da] bg-[#f7f9f3] text-xs"
                                            >
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {TYPE_OPTIONS.map((option) => (
                                                    <SelectItem
                                                        key={option.value}
                                                        value={option.value}
                                                    >
                                                        {option.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <Select
                                            value={statusFilter}
                                            onValueChange={setStatusFilter}
                                        >
                                            <SelectTrigger
                                                aria-label="Filter status konflik"
                                                className="h-9 w-full rounded-xl border-[#dfe8da] bg-[#f7f9f3] text-xs"
                                            >
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {STATUS_OPTIONS.map(
                                                    (option) => (
                                                        <SelectItem
                                                            key={option.value}
                                                            value={option.value}
                                                        >
                                                            {option.label}
                                                        </SelectItem>
                                                    ),
                                                )}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                {(activeFilterCount > 0 ||
                                    pairFilter !== null) && (
                                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                        {pairFilter !== null && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPairFilter(null)
                                                }
                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#eef6ea] px-2.5 py-1 text-[10.5px] font-bold text-[#0f7a45]"
                                            >
                                                Pasangan:{' '}
                                                {pairFilter.replace('|', ' – ')}
                                                <X className="size-3" />
                                            </button>
                                        )}
                                        {activeFilterCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={resetFilters}
                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#f5f8f1] px-2.5 py-1 text-[10.5px] font-bold text-[#566b61] transition-colors hover:text-[#12261f]"
                                            >
                                                <RotateCcw className="size-3" />
                                                Reset filter
                                            </button>
                                        )}
                                    </div>
                                )}

                                <div
                                    data-lenis-prevent
                                    className="mt-3 max-h-[650px] space-y-2 overflow-y-auto pr-0.5"
                                >
                                    {filteredConflicts.length === 0 ? (
                                        <DashboardEmpty
                                            title="Tidak ada konflik yang cocok"
                                            description="Ubah filter tingkat, jenis, atau status untuk melihat konflik lain."
                                        />
                                    ) : (
                                        filteredConflicts.map((conflict) => {
                                            const active =
                                                selected?.id === conflict.id;
                                            return (
                                                <Link
                                                    key={conflict.id}
                                                    href={`/konflik/${conflict.id}`}
                                                    preserveScroll
                                                    aria-current={
                                                        active
                                                            ? 'page'
                                                            : undefined
                                                    }
                                                    className={`group block rounded-[20px] border p-3.5 transition-all ${
                                                        active
                                                            ? 'border-[#1bab65] bg-[#f3faf4] shadow-[0_16px_34px_-28px_rgba(15,122,69,0.85)]'
                                                            : 'border-[#edf2e8] bg-[#fbfcf9] hover:border-[#cfe1c9] hover:bg-white'
                                                    }`}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <span
                                                                className="size-2 rounded-full"
                                                                style={{
                                                                    backgroundColor:
                                                                        LEVEL_META[
                                                                            conflict
                                                                                .tingkat
                                                                        ].dot,
                                                                }}
                                                            />
                                                            <span className="text-[10.5px] font-bold text-[#566b61]">
                                                                {
                                                                    LEVEL_META[
                                                                        conflict
                                                                            .tingkat
                                                                    ].label
                                                                }
                                                            </span>
                                                        </span>
                                                        <ChevronRight
                                                            className={`size-4 transition-transform ${
                                                                active
                                                                    ? 'translate-x-0.5 text-[#0f7a45]'
                                                                    : 'text-[#a4b3aa] group-hover:translate-x-0.5'
                                                            }`}
                                                        />
                                                    </div>
                                                    <p className="mt-1.5 text-[13px] leading-snug font-extrabold text-[#12261f]">
                                                        {
                                                            conflict.instansiALabel
                                                        }{' '}
                                                        –{' '}
                                                        {
                                                            conflict.instansiBLabel
                                                        }
                                                    </p>
                                                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#566b61]">
                                                        {conflict.ruasJalan}
                                                    </p>
                                                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#35483e] ring-1 ring-[#e4ece0]">
                                                            {
                                                                conflict.rangeLabel
                                                            }
                                                        </span>
                                                        <StatusBadge
                                                            status={
                                                                conflict.status
                                                            }
                                                            label={
                                                                conflict.statusLabel
                                                            }
                                                        />
                                                    </div>
                                                    <p className="mt-2 text-[10px] font-semibold text-[#7d8e84]">
                                                        {
                                                            TYPE_LABEL[
                                                                conflict.tipe
                                                            ]
                                                        }{' '}
                                                        · {conflict.jarakM} m
                                                    </p>
                                                </Link>
                                            );
                                        })
                                    )}
                                </div>
                            </section>
                        </aside>

                        <main className="flex min-w-0 flex-col gap-5">
                            {selected === null ? (
                                <section className="rounded-[28px] border border-[#e5ebdf] bg-white p-6 shadow-[0_24px_60px_-44px_rgba(16,45,37,0.4)]">
                                    <DashboardEmpty
                                        title="Belum ada konflik untuk ditampilkan"
                                        description="Konflik baru dari proyek yang Anda kelola akan muncul di sini beserta peta dan linimasa."
                                    />
                                </section>
                            ) : (
                                <>
                                    <section className="relative overflow-hidden rounded-[28px] border border-[#e5ebdf] bg-white p-5 shadow-[0_24px_60px_-44px_rgba(16,45,37,0.4)] sm:p-6">
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-x-0 top-0 h-1"
                                            style={{
                                                background: `linear-gradient(90deg, ${selectedTone?.dot ?? '#1bab65'}, #ccdc41)`,
                                            }}
                                        />
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="rounded-full bg-[#f1f6ec] px-2.5 py-1 text-[10px] font-bold tracking-[0.04em] text-[#566b61]">
                                                        Detail konflik ·{' '}
                                                        {selected.id}
                                                    </span>
                                                    <StatusBadge
                                                        status={selected.status}
                                                        label={
                                                            selected.statusLabel
                                                        }
                                                    />
                                                </div>
                                                <h2 className="mt-2.5 text-[22px] leading-tight font-extrabold tracking-[-0.035em] text-[#12261f] sm:text-[26px]">
                                                    {selected.projectA.nama}
                                                    <span className="mx-2 font-medium text-[#9aa9a1]">
                                                        ×
                                                    </span>
                                                    {selected.projectB.nama}
                                                </h2>
                                                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#566b61]">
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <MapPin className="size-3.5 text-[#0f7a45]" />
                                                        {selected.ruasJalan}
                                                    </span>
                                                    {selected.projectA.kelurahan
                                                        .length > 0 && (
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <Building2 className="size-3.5 text-[#0f7a45]" />
                                                            {Array.from(
                                                                new Set([
                                                                    ...selected
                                                                        .projectA
                                                                        .kelurahan,
                                                                    ...selected
                                                                        .projectB
                                                                        .kelurahan,
                                                                ]),
                                                            ).join(', ')}
                                                        </span>
                                                    )}
                                                    <span className="font-bold text-[#35483e]">
                                                        Jarak koridor{' '}
                                                        {selected.jarakM} m
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end gap-1.5">
                                                <LevelBadge
                                                    tingkat={selected.tingkat}
                                                    label={
                                                        selected.tingkatLabel
                                                    }
                                                />
                                                <span className="rounded-full bg-[#f7f9f3] px-2.5 py-1 text-[10.5px] font-bold text-[#35483e]">
                                                    {TYPE_LABEL[selected.tipe]}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="mt-4 rounded-[20px] bg-[#f7f9f3] px-4 py-3">
                                            <p className="text-[10px] font-bold tracking-[0.08em] text-[#7d8e84] uppercase">
                                                {selected.interval !== null
                                                    ? 'Irisan jadwal'
                                                    : 'Jarak waktu'}
                                            </p>
                                            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                                                <p className="text-base font-extrabold tracking-[-0.02em] text-[#12261f]">
                                                    {selected.interval !== null
                                                        ? selected.interval
                                                              .label
                                                        : `${selected.gapDays ?? 0} hari`}
                                                </p>
                                                <p className="text-[11px] font-semibold text-[#566b61]">
                                                    {selected.interval !== null
                                                        ? `${selected.interval.days} hari beririsan`
                                                        : selected.rangeLabel}
                                                </p>
                                            </div>
                                            {selected.ringkasanWaktu && (
                                                <p className="mt-1 text-[11px] leading-relaxed text-[#6d7f75]">
                                                    {selected.ringkasanWaktu}
                                                </p>
                                            )}
                                        </div>

                                        <div className="mt-4 grid gap-3 md:grid-cols-2">
                                            {[
                                                {
                                                    side: 'A',
                                                    project: selected.projectA,
                                                },
                                                {
                                                    side: 'B',
                                                    project: selected.projectB,
                                                },
                                            ].map(({ side, project }) => (
                                                <div
                                                    key={project.id}
                                                    className="rounded-[22px] border border-[#e9efe4] bg-[#fcfdfb] p-4"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <span className="inline-flex items-center gap-2 text-[10.5px] font-bold tracking-[0.04em] text-[#566b61] uppercase">
                                                            <span className="flex size-5 items-center justify-center rounded-full bg-[#0f7a45] text-[10px] font-extrabold text-white">
                                                                {side}
                                                            </span>
                                                            {
                                                                project.instansiLabel
                                                            }
                                                        </span>
                                                        <Link
                                                            href={`/proyek/${project.id}`}
                                                            className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#0f7a45] hover:underline"
                                                        >
                                                            Proyek
                                                            <ArrowUpRight className="size-3" />
                                                        </Link>
                                                    </div>
                                                    <p className="mt-2 text-[13px] leading-snug font-bold text-[#12261f]">
                                                        {project.nama}
                                                    </p>
                                                    <p className="mt-1 text-[11px] text-[#566b61]">
                                                        {project.jenisLabel} ·{' '}
                                                        {project.ruasJalan}
                                                    </p>
                                                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f6ec] px-2 py-1 font-semibold text-[#35483e]">
                                                            <CalendarRange className="size-3" />
                                                            {formatShortDate(
                                                                project.tanggalMulai,
                                                            )}{' '}
                                                            –{' '}
                                                            {formatShortDate(
                                                                project.tanggalSelesai,
                                                            )}
                                                        </span>
                                                        <span className="rounded-full bg-[#f7f9f3] px-2 py-1 font-semibold text-[#566b61]">
                                                            {project.statusPelaksanaan ===
                                                            'SEDANG_BERJALAN'
                                                                ? 'Sedang berjalan'
                                                                : project.statusPelaksanaan ===
                                                                    'SELESAI'
                                                                  ? 'Selesai'
                                                                  : 'Direncanakan'}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                                            {[
                                                {
                                                    side: 'A',
                                                    contact: selected.contactA,
                                                    label: selected.projectA
                                                        .instansiLabel,
                                                },
                                                {
                                                    side: 'B',
                                                    contact: selected.contactB,
                                                    label: selected.projectB
                                                        .instansiLabel,
                                                },
                                            ].map(
                                                ({ side, contact, label }) => (
                                                    <div
                                                        key={side}
                                                        className="flex items-start gap-2.5 rounded-[20px] bg-[#f7f9f3] px-3.5 py-3"
                                                    >
                                                        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0f7a45]">
                                                            <UserRound className="size-4" />
                                                        </span>
                                                        <div className="min-w-0">
                                                            <p className="text-[10px] font-bold tracking-[0.04em] text-[#7d8e84] uppercase">
                                                                Kontak
                                                                koordinasi{' '}
                                                                {label}
                                                            </p>
                                                            <p className="mt-0.5 text-xs font-bold text-[#12261f]">
                                                                {contact.nama ??
                                                                    'Belum ada kontak'}
                                                            </p>
                                                            {contact.kontak && (
                                                                <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0f7a45]">
                                                                    <Phone className="size-3" />
                                                                    {
                                                                        contact.kontak
                                                                    }
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    </section>

                                    <section className="rounded-[28px] border border-[#e5ebdf] bg-white p-4 shadow-[0_24px_60px_-44px_rgba(16,45,37,0.4)] sm:p-5">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div className="flex items-center gap-2.5">
                                                <span className="flex size-9 items-center justify-center rounded-xl bg-[#e8f5ec] text-[#0f7a45]">
                                                    <Clock className="size-4" />
                                                </span>
                                                <div>
                                                    <h3 className="text-sm font-extrabold text-[#12261f]">
                                                        Simulasi jadwal
                                                    </h3>
                                                    <p className="text-[10.5px] text-[#6d7f75]">
                                                        Geser tanggal untuk
                                                        melihat keadaan koridor
                                                        pada hari itu.
                                                    </p>
                                                </div>
                                            </div>
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                                    isSimulated
                                                        ? 'bg-blue-50 text-blue-700'
                                                        : 'bg-[#f1f6ec] text-[#566b61]'
                                                }`}
                                            >
                                                {isSimulated
                                                    ? 'Simulasi, belum disimpan'
                                                    : 'Hari ini'}
                                            </span>
                                        </div>

                                        <div className="mt-4 flex flex-col gap-3 rounded-[20px] bg-[#f7f9f3] p-3.5 sm:flex-row sm:items-center">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setIsPlaying(
                                                            (value) => !value,
                                                        )
                                                    }
                                                    disabled={reducedMotion}
                                                    aria-label={
                                                        isPlaying
                                                            ? 'Jeda simulasi'
                                                            : 'Putar simulasi'
                                                    }
                                                    title={
                                                        reducedMotion
                                                            ? 'Putar otomatis dinonaktifkan karena preferensi gerak minimal'
                                                            : undefined
                                                    }
                                                    className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-[#0f7a45] text-white transition-colors hover:bg-[#0c6639] disabled:cursor-not-allowed disabled:opacity-45"
                                                >
                                                    {isPlaying ? (
                                                        <Pause className="size-4" />
                                                    ) : (
                                                        <Play className="size-4" />
                                                    )}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setIsPlaying(false);
                                                        setSimOffset(
                                                            simBounds.defaultOffset,
                                                        );
                                                    }}
                                                    aria-label="Kembalikan simulasi ke hari ini"
                                                    className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-white text-[#566b61] ring-1 ring-[#e0e9da] transition-colors hover:text-[#12261f]"
                                                >
                                                    <RotateCcw className="size-4" />
                                                </button>
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold text-[#566b61]">
                                                    <span>
                                                        {formatShortDate(
                                                            addDays(
                                                                today,
                                                                simBounds.min,
                                                            ),
                                                        )}
                                                    </span>
                                                    <span className="rounded-full bg-white px-2.5 py-1 text-[10.5px] font-extrabold text-[#12261f] ring-1 ring-[#e4ece0]">
                                                        {formatDateId(simDate)}
                                                    </span>
                                                    <span>
                                                        {formatShortDate(
                                                            addDays(
                                                                today,
                                                                simBounds.max,
                                                            ),
                                                        )}
                                                    </span>
                                                </div>
                                                <input
                                                    type="range"
                                                    min={simBounds.min}
                                                    max={simBounds.max}
                                                    step={1}
                                                    value={simOffset}
                                                    onChange={(event) => {
                                                        setIsPlaying(false);
                                                        setSimOffset(
                                                            Number(
                                                                event.target
                                                                    .value,
                                                            ),
                                                        );
                                                    }}
                                                    aria-label="Pilih tanggal simulasi"
                                                    className="mt-2 h-2 w-full cursor-pointer accent-[#0f7a45]"
                                                />
                                            </div>
                                        </div>
                                    </section>

                                    <ConflictOverlapMap
                                        conflict={selected}
                                        simDate={simDate}
                                    />

                                    <GanttTimeline
                                        conflict={selected}
                                        today={today}
                                        simDate={simDate}
                                    />

                                    <section className="flex flex-col items-start justify-between gap-3 rounded-[26px] bg-[#0e251e] p-5 text-white sm:flex-row sm:items-center sm:p-6">
                                        <div className="flex items-start gap-3">
                                            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#ccdc41] text-[#0e251e]">
                                                <Sparkles className="size-5" />
                                            </span>
                                            <div>
                                                <h3 className="text-sm font-extrabold">
                                                    Butuh usulan koordinasi?
                                                </h3>
                                                <p className="mt-0.5 max-w-xl text-[11.5px] leading-relaxed text-white/60">
                                                    Lihat Opsi 1/Opsi 2 dari
                                                    Gemini, tinjauan instansi,
                                                    dan terapkan kesepakatan
                                                    secara sadar.
                                                </p>
                                            </div>
                                        </div>
                                        <Link
                                            href={`/rekomendasi/${selected.id}`}
                                            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#ccdc41] px-4 text-xs font-extrabold text-[#0e251e] transition-colors hover:bg-[#dce970]"
                                        >
                                            Lihat rekomendasi koordinasi
                                            <ArrowUpRight className="size-3.5" />
                                        </Link>
                                    </section>
                                </>
                            )}

                            <section className="rounded-[26px] border border-[#e5ebdf] bg-white p-5 shadow-[0_24px_60px_-44px_rgba(16,45,37,0.4)] sm:p-6">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="flex items-start gap-3">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#f1f6ec] text-[#0f7a45]">
                                            <Layers className="size-5" />
                                        </span>
                                        <div>
                                            <p className="text-[10px] font-bold tracking-[0.08em] text-[#7d8e84] uppercase">
                                                Modul khas {roleLabel}
                                            </p>
                                            <h3 className="mt-0.5 text-sm font-extrabold tracking-[-0.02em] text-[#12261f]">
                                                {roleVariant.module.title}
                                            </h3>
                                            <p className="mt-1 max-w-3xl text-[11px] leading-relaxed text-[#6d7f75]">
                                                {roleVariant.module.description}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f7f9f3] px-2.5 py-1 text-[10px] font-bold text-[#566b61]">
                                        <ShieldAlert className="size-3.5 text-[#0f7a45]" />
                                        Dihitung dari data
                                    </span>
                                </div>

                                {roleVariant.module.items.length === 0 ? (
                                    <div className="mt-4">
                                        <DashboardEmpty
                                            title="Belum ada item pada modul ini"
                                            description="Data akan tampil otomatis saat ada proyek atau konflik yang relevan dengan peran Anda."
                                        />
                                    </div>
                                ) : (
                                    <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                                        {roleVariant.module.items.map(
                                            (item, index) => {
                                                const isMatrix =
                                                    item.tag === 'Matriks';
                                                const matrixPair = isMatrix
                                                    ? item.label
                                                          .split(' - ')
                                                          .sort()
                                                          .join('|')
                                                    : null;
                                                const content = (
                                                    <>
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="rounded-full bg-[#f1f6ec] px-2 py-0.5 text-[9.5px] font-extrabold tracking-[0.04em] text-[#0f7a45] uppercase">
                                                                {item.tag}
                                                            </span>
                                                            {item.href ? (
                                                                <ArrowUpRight className="size-3.5 text-[#7d8e84]" />
                                                            ) : isMatrix ? (
                                                                <span className="text-[9.5px] font-bold text-[#0f7a45]">
                                                                    {pairFilter ===
                                                                    matrixPair
                                                                        ? 'Disaring'
                                                                        : 'Saring daftar'}
                                                                </span>
                                                            ) : (
                                                                <CheckCircle2 className="size-3.5 text-[#1bab65]" />
                                                            )}
                                                        </div>
                                                        <p className="mt-2 text-xs leading-snug font-extrabold text-[#12261f]">
                                                            {item.label}
                                                        </p>
                                                        <p className="mt-1 text-[17px] leading-tight font-extrabold tracking-[-0.03em] text-[#0f7a45]">
                                                            {item.value}
                                                        </p>
                                                        <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-[#6d7f75]">
                                                            {item.hint}
                                                        </p>
                                                        {item.actionLabel && (
                                                            <span className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-bold text-[#0f7a45]">
                                                                {
                                                                    item.actionLabel
                                                                }
                                                                <ArrowUpRight className="size-3" />
                                                            </span>
                                                        )}
                                                    </>
                                                );

                                                if (item.href) {
                                                    return (
                                                        <Link
                                                            key={`${item.tag}-${item.label}-${index}`}
                                                            href={item.href}
                                                            className="block rounded-[20px] border border-[#e9efe4] bg-[#fbfcf9] p-4 transition-colors hover:border-[#cfe1c9] hover:bg-white"
                                                        >
                                                            {content}
                                                        </Link>
                                                    );
                                                }

                                                if (isMatrix && matrixPair) {
                                                    return (
                                                        <button
                                                            key={`${item.tag}-${item.label}-${index}`}
                                                            type="button"
                                                            onClick={() =>
                                                                togglePairFilter(
                                                                    matrixPair,
                                                                )
                                                            }
                                                            className={`block cursor-pointer rounded-[20px] border p-4 text-left transition-colors ${
                                                                pairFilter ===
                                                                matrixPair
                                                                    ? 'border-[#1bab65] bg-[#f3faf4]'
                                                                    : 'border-[#e9efe4] bg-[#fbfcf9] hover:border-[#cfe1c9] hover:bg-white'
                                                            }`}
                                                        >
                                                            {content}
                                                        </button>
                                                    );
                                                }

                                                return (
                                                    <div
                                                        key={`${item.tag}-${item.label}-${index}`}
                                                        className="rounded-[20px] border border-[#e9efe4] bg-[#fbfcf9] p-4"
                                                    >
                                                        {content}
                                                    </div>
                                                );
                                            },
                                        )}
                                    </div>
                                )}
                            </section>
                        </main>
                    </div>
                </div>
            </div>
        </>
    );
}
