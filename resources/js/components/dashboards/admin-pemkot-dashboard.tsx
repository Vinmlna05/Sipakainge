import { Link, router } from '@inertiajs/react';
import {
    AlertOctagon,
    AlertTriangle,
    ArrowUpRight,
    FileCheck2,
    Lock,
    MapPin,
    Search,
    ShieldAlert,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import CorridorMap from '@/components/dashboard/corridor-map';
import DashboardHero from '@/components/dashboard/dashboard-hero';
import { DashboardEmpty } from '@/components/dashboard/dashboard-state';
import MetricStrip from '@/components/dashboard/metric-strip';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { izin as simpanIzin } from '@/routes/proyek';
import type {
    DashboardProps,
    ProjectItem,
    WarningItem,
} from '@/types/sipakainge';

type IzinStatus = NonNullable<ProjectItem['statusIzin']>;

function formatShortDate(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
    }).format(new Date(`${iso}T12:00:00`));
}

const IZIN_LABEL: Record<
    IzinStatus,
    { label: string; dot: string; text: string; bg: string }
> = {
    BERIZIN: {
        label: 'Berizin',
        dot: '#1bab65',
        text: 'text-[#0f7a45]',
        bg: 'bg-[#e8f5ec]',
    },
    DALAM_PENGAJUAN: {
        label: 'Dalam pengajuan',
        dot: '#94a3b8',
        text: 'text-[#5f7468]',
        bg: 'bg-[#f0f3ed]',
    },
    PERLU_REVISI: {
        label: 'Perlu revisi',
        dot: '#f59e0b',
        text: 'text-amber-700',
        bg: 'bg-amber-50',
    },
};

const PELAKSANAAN_LABEL: Record<ProjectItem['statusPelaksanaan'], string> = {
    DIRENCANAKAN: 'Direncanakan',
    SEDANG_BERJALAN: 'Sedang berjalan',
    SELESAI: 'Selesai',
};

const CONFLICT_TONE: Record<
    string,
    { color: string; soft: string; label: string }
> = {
    LOKASI_JADWAL: {
        color: '#dc2626',
        soft: 'bg-red-50 text-red-700',
        label: 'Bentrok lokasi & jadwal',
    },
    GALI_TUTUP_GALI: {
        color: '#7c3aed',
        soft: 'bg-violet-50 text-violet-700',
        label: 'Gali-tutup-gali',
    },
    JADWAL_BERDEKATAN: {
        color: '#eab308',
        soft: 'bg-amber-50 text-amber-700',
        label: 'Jadwal berdekatan',
    },
};

function warningIcon(item: WarningItem) {
    if (item.kind === 'VERIFIKASI') {
        return FileCheck2;
    }
    if (item.tipe === 'LOKASI_JADWAL') {
        return AlertOctagon;
    }
    if (item.tipe === 'GALI_TUTUP_GALI') {
        return ShieldAlert;
    }
    return AlertTriangle;
}

function warningColor(item: WarningItem): string {
    if (item.kind === 'VERIFIKASI') {
        return '#0f7a45';
    }
    return CONFLICT_TONE[item.tipe]?.color ?? '#e28a24';
}

export default function AdminPemkotDashboard({
    today,
    roleLabel,
    metrics,
    projects,
    conflicts,
    warnings,
}: DashboardProps) {
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
        projects[0]?.id ?? null,
    );
    const [activeModalProjectId, setActiveModalProjectId] = useState<
        string | null
    >(null);
    const [savingIzin, setSavingIzin] = useState(false);
    const [izinError, setIzinError] = useState<string | null>(null);
    const [filterTab, setFilterTab] = useState<string>('SEMUA');
    const [searchQuery, setSearchQuery] = useState<string>('');

    const filteredProjects = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return projects.filter((p) => {
            if (filterTab === 'BERIZIN' && p.statusIzin !== 'BERIZIN') {
                return false;
            }
            if (
                filterTab === 'DALAM_PENGAJUAN' &&
                p.statusIzin !== 'DALAM_PENGAJUAN'
            ) {
                return false;
            }
            if (filterTab === 'KONFLIK' && p.conflictIds.length === 0) {
                return false;
            }
            if (!q) {
                return true;
            }
            return (
                p.nama.toLowerCase().includes(q) ||
                p.ruasJalan.toLowerCase().includes(q) ||
                p.instansi.toLowerCase().includes(q)
            );
        });
    }, [projects, filterTab, searchQuery]);

    const visibleProjects = filteredProjects.slice(0, 5);
    const pendingProjects = projects.filter(
        (p) => p.statusIzin === 'DALAM_PENGAJUAN',
    );
    const pendingCount = pendingProjects.length;
    const activeModalProject =
        activeModalProjectId !== null
            ? (projects.find((p) => p.id === activeModalProjectId) ?? null)
            : null;

    const handleChangeIzin = (project: ProjectItem, nextStatus: IzinStatus) => {
        if (nextStatus === 'PERLU_REVISI') {
            // Catatan revisi wajib diisi, formulirnya ada di detail proyek.
            router.visit(`/proyek/${project.id}#validasi-izin`);

            return;
        }

        setSavingIzin(true);
        setIzinError(null);
        router.patch(
            simpanIzin(project.id).url,
            { statusIzin: nextStatus },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: (page) =>
                    setIzinError(
                        (page.props.flash as { error?: string | null })
                            ?.error ?? null,
                    ),
                onFinish: () => setSavingIzin(false),
            },
        );
    };

    return (
        <div className="dashboard-canvas relative isolate flex flex-1 flex-col overflow-hidden">
            <div className="relative mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-7 px-4 py-5 pb-16 sm:px-8 sm:py-7">
                <DashboardHero
                    eyebrow="Pemkot Makassar · Koordinasi lintas instansi"
                    title={
                        <>
                            Dashboard{' '}
                            <span className="bg-gradient-to-r from-[#ccdc41] via-[#9fe05c] to-[#1bab65] bg-clip-text text-transparent">
                                infrastruktur
                            </span>
                        </>
                    }
                    subtitle="Pantau rencana lintas instansi, konflik aktif, dan antrean validasi izin dalam satu layar yang tenang."
                    roleLabel={roleLabel}
                    today={today}
                    accent="#ccdc41"
                    variant="brand"
                    actionLabel="Rencana proyek"
                />

                <MetricStrip
                    items={[
                        {
                            label: 'Total proyek',
                            value: metrics.totalProyek ?? 0,
                            hint: 'Semua instansi terdaftar',
                        },
                        {
                            label: 'Sedang berjalan',
                            value: metrics.sedangBerjalan ?? 0,
                            dotColor: '#ccdc41',
                            hint: 'Aktif di lapangan hari ini',
                        },
                        {
                            label: 'Potensi konflik',
                            value: metrics.potensiKonflik ?? 0,
                            dotColor: '#dc2626',
                            hint: `${pendingCount} proyek menunggu izin`,
                        },
                        {
                            label: 'Perlu koordinasi',
                            value: metrics.perluKoordinasi ?? 0,
                            dotColor: '#7c3aed',
                            hint: 'Proyek terlibat konflik aktif',
                        },
                    ]}
                />

                <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.85fr)]">
                    <div className="contents">
                        <div className="min-w-0 xl:col-start-1 xl:row-start-1">
                            <CorridorMap
                                today={today}
                                projects={projects}
                                conflicts={conflicts}
                                selectedProjectId={selectedProjectId}
                                onSelectProject={(project) =>
                                    setSelectedProjectId(project.id)
                                }
                            />
                        </div>

                        <section className="min-w-0 xl:col-span-2">
                            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                                <div>
                                    <p className="dashboard-kicker">
                                        Matriks konflik
                                    </p>
                                    <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                        Pasangan antarinstansi
                                    </h2>
                                </div>
                                <Link
                                    href="/konflik"
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f7a45] hover:underline"
                                >
                                    Semua peringatan
                                    <ArrowUpRight className="size-3.5" />
                                </Link>
                            </div>

                            {conflicts.length === 0 ? (
                                <div className="dashboard-inset">
                                    <DashboardEmpty
                                        title="Belum ada konflik"
                                        description="Tidak ada pasangan proyek yang beririsan atau berdekatan saat ini."
                                    />
                                </div>
                            ) : (
                                <div className="dashboard-surface grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-3 p-3">
                                    {conflicts.map((conflict) => {
                                        const tone =
                                            CONFLICT_TONE[conflict.tipe];
                                        return (
                                            <Link
                                                key={conflict.id}
                                                href={`/konflik/${conflict.id}`}
                                                className="group flex flex-col gap-2 rounded-[20px] border border-[#eef2ea] bg-white px-4 py-4 transition-colors hover:bg-[#f7f9f3]"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${tone?.soft ?? 'bg-[#f0f3ed] text-[#5f7468]'}`}
                                                    >
                                                        <span
                                                            className="size-1.5 rounded-full"
                                                            style={{
                                                                backgroundColor:
                                                                    tone?.color ??
                                                                    '#94a3b8',
                                                            }}
                                                        />
                                                        {conflict.tipeLabel}
                                                    </span>
                                                    <ArrowUpRight className="size-3.5 text-[#a4b3aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f7a45]" />
                                                </div>
                                                <p className="text-sm font-bold text-[#12261f]">
                                                    {conflict.instansiA} ×{' '}
                                                    {conflict.instansiB}
                                                </p>
                                                <p className="text-[11px] leading-relaxed text-[#6d7f75]">
                                                    {conflict.ruasJalan} · jarak{' '}
                                                    {conflict.jarakM} m
                                                    <br />
                                                    {conflict.ringkasanWaktu}
                                                </p>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </section>

                        <section className="min-w-0 xl:col-span-2">
                            <div className="flex items-end justify-between gap-3 px-1">
                                <div>
                                    <p className="dashboard-kicker">
                                        Perlu perhatian
                                    </p>
                                    <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                        Peringatan dini
                                    </h2>
                                </div>
                                <span className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#6d7f75]">
                                    {warnings.length} item
                                </span>
                            </div>

                            {warnings.length === 0 ? (
                                <div className="dashboard-inset mt-3">
                                    <DashboardEmpty
                                        title="Semua terkendali"
                                        description="Belum ada konflik atau antrean validasi izin."
                                    />
                                </div>
                            ) : (
                                <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-2">
                                    {warnings.map((item) => {
                                        const Icon = warningIcon(item);
                                        const color = warningColor(item);
                                        return (
                                            <Link
                                                key={item.id}
                                                href={
                                                    item.kind === 'KONFLIK'
                                                        ? `/konflik/${item.id}`
                                                        : `/proyek/${item.projectId}`
                                                }
                                                className="group flex h-full items-start gap-3 rounded-[22px] border border-[#e5ebdf]/70 bg-white/80 px-3.5 py-3 transition-all duration-300 hover:border-white hover:bg-white hover:shadow-[0_18px_40px_-28px_rgba(16,45,37,0.5)]"
                                            >
                                                <span
                                                    className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl"
                                                    style={{
                                                        backgroundColor: `${color}16`,
                                                        color,
                                                    }}
                                                >
                                                    <Icon className="size-3.5" />
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-bold text-[#12261f]">
                                                        {item.title}
                                                    </p>
                                                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#6d7f75]">
                                                        {item.subtitle}
                                                    </p>
                                                    <p className="mt-1 text-[10.5px] font-medium text-[#8b9b92]">
                                                        {item.meta}
                                                    </p>
                                                </div>
                                                <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#a4b3aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f7a45]" />
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    </div>

                    <aside className="flex min-w-0 flex-col gap-5 xl:col-start-2 xl:row-start-1">
                        <section
                            aria-labelledby="admin-permit-queue-title"
                            className="relative isolate overflow-hidden rounded-[28px] bg-[#12261f] p-5 text-white shadow-[0_28px_60px_-38px_rgba(18,38,31,0.85)]"
                        >
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ccdc41] via-[#7bd065] to-[#1bab65]"
                            />
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -top-24 -right-20 h-56 w-56 rounded-full bg-gradient-to-br from-[#ccdc41] to-[#1bab65] opacity-20 blur-3xl"
                            />

                            <div className="relative">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[11px] font-medium text-white/55">
                                            Prioritas Admin
                                        </p>
                                        <h2
                                            id="admin-permit-queue-title"
                                            className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-white"
                                        >
                                            Antrean validasi izin
                                        </h2>
                                    </div>
                                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ccdc41] to-[#1bab65] text-[#081f18] shadow-[0_14px_28px_-14px_rgba(204,220,65,0.85)]">
                                        <FileCheck2 className="size-4" />
                                    </span>
                                </div>

                                <div className="mt-3 flex items-end gap-2">
                                    <p className="bg-gradient-to-r from-[#ccdc41] to-[#7bd065] bg-clip-text text-4xl leading-none font-extrabold tracking-[-0.05em] text-transparent tabular-nums">
                                        {pendingCount}
                                    </p>
                                    <p className="pb-1 text-xs text-white/60">
                                        proyek menunggu keputusan izin
                                    </p>
                                </div>

                                {pendingProjects.length === 0 ? (
                                    <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.05] px-3.5 py-3 text-[11.5px] leading-relaxed text-white/65">
                                        Tidak ada pengajuan izin yang menunggu.
                                        Semua antrean sudah ditinjau.
                                    </div>
                                ) : (
                                    <div className="mt-4 space-y-2">
                                        {pendingProjects
                                            .slice(0, 4)
                                            .map((project) => {
                                                const firstConflictId =
                                                    project.conflictIds[0];
                                                return (
                                                    <div
                                                        key={project.id}
                                                        className="rounded-2xl border border-white/10 bg-white/[0.06] p-3 transition-colors hover:bg-white/[0.09]"
                                                    >
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="min-w-0">
                                                                <p className="truncate text-xs font-bold text-white">
                                                                    {
                                                                        project.nama
                                                                    }
                                                                </p>
                                                                <p className="mt-0.5 text-[10.5px] text-white/55">
                                                                    {
                                                                        project.instansi
                                                                    }{' '}
                                                                    ·{' '}
                                                                    {project.id}{' '}
                                                                    ·{' '}
                                                                    {
                                                                        project.jenisLabel
                                                                    }
                                                                </p>
                                                            </div>
                                                            {project.izinBlockedReason ? (
                                                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-200">
                                                                    <Lock className="size-2.5" />
                                                                    Terkunci
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex shrink-0 items-center rounded-full bg-[#ccdc41]/15 px-2 py-0.5 text-[10px] font-semibold text-[#e7ef8f]">
                                                                    Menunggu
                                                                </span>
                                                            )}
                                                        </div>

                                                        {project.izinBlockedReason && (
                                                            <p className="mt-2 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-red-100/80">
                                                                <AlertTriangle className="mt-0.5 size-3 shrink-0" />
                                                                {
                                                                    project.izinBlockedReason
                                                                }
                                                            </p>
                                                        )}

                                                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setActiveModalProjectId(
                                                                        project.id,
                                                                    )
                                                                }
                                                                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ccdc41] to-[#1bab65] px-3 text-[11px] font-bold text-[#081f18] transition-all duration-300 hover:brightness-105 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12261f] focus-visible:outline-none"
                                                            >
                                                                <FileCheck2 className="size-3.5" />
                                                                Tinjau izin
                                                            </button>
                                                            <Link
                                                                href={`/proyek/${project.id}`}
                                                                className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-white/65 transition-colors hover:bg-white/10 hover:text-white"
                                                            >
                                                                Detail
                                                                <ArrowUpRight className="size-3" />
                                                            </Link>
                                                            {firstConflictId && (
                                                                <Link
                                                                    href={`/konflik/${firstConflictId}`}
                                                                    className="text-[10.5px] font-semibold text-[#e7ef8f] hover:underline"
                                                                >
                                                                    Lihat
                                                                    konflik
                                                                </Link>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        {pendingProjects.length > 4 && (
                                            <p className="text-[10.5px] text-white/50">
                                                +{pendingProjects.length - 4}{' '}
                                                pengajuan lainnya
                                            </p>
                                        )}
                                    </div>
                                )}

                                <Link
                                    href="/proyek"
                                    className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-white/70 transition-colors hover:text-white"
                                >
                                    Buka semua rencana proyek
                                    <ArrowUpRight className="size-3.5" />
                                </Link>
                            </div>
                        </section>
                    </aside>
                </div>

                <section
                    id="rencana-proyek"
                    className="dashboard-surface overflow-hidden p-4 sm:p-6"
                >
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="dashboard-kicker">Rencana proyek</p>
                            <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                Terbaru di kota
                            </h2>
                        </div>
                        <Link
                            href="/proyek"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f7a45] hover:underline"
                        >
                            Lihat semua proyek
                            <ArrowUpRight className="size-3.5" />
                        </Link>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex flex-wrap gap-1 rounded-full bg-[#eef3e8] p-1">
                            {[
                                { key: 'SEMUA', label: 'Semua' },
                                {
                                    key: 'DALAM_PENGAJUAN',
                                    label: `Perlu verifikasi (${pendingCount})`,
                                },
                                { key: 'BERIZIN', label: 'Berizin' },
                                {
                                    key: 'KONFLIK',
                                    label: `Ada konflik (${conflicts.length})`,
                                },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setFilterTab(tab.key)}
                                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-all ${
                                        filterTab === tab.key
                                            ? 'bg-white text-[#12261f] shadow-sm'
                                            : 'text-[#6d7f75] hover:text-[#12261f]'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-[#7d8e84]" />
                            <Input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari ruas atau instansi..."
                                className="h-10 rounded-full border-transparent bg-[#f2f5ed] pl-9 text-xs text-[#12261f] placeholder:text-[#8b9b92] focus-visible:border-[#1bab65] focus-visible:bg-white focus-visible:ring-[#1bab65]/20"
                            />
                        </div>
                    </div>

                    {visibleProjects.length === 0 ? (
                        <DashboardEmpty
                            title="Tidak ada proyek yang cocok"
                            description="Coba ubah filter atau kata kunci pencarian untuk melihat proyek lainnya."
                        />
                    ) : (
                        <div className="mt-3 overflow-x-auto">
                            <table className="w-full min-w-[720px] text-left text-xs">
                                <thead>
                                    <tr className="text-[11px] font-semibold text-[#8b9b92]">
                                        <th className="py-3 pr-4 pl-3 font-medium">
                                            Proyek
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Instansi
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Ruas jalan
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Jadwal
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Izin
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Pelaksanaan
                                        </th>
                                        <th className="py-3 pr-3 pl-4 text-right font-medium">
                                            Progres
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visibleProjects.map((project) => {
                                        const izin = project.statusIzin
                                            ? IZIN_LABEL[project.statusIzin]
                                            : null;
                                        return (
                                            <tr
                                                key={project.id}
                                                onClick={() =>
                                                    setActiveModalProjectId(
                                                        project.id,
                                                    )
                                                }
                                                className="cursor-pointer border-t border-[#eef2ea] transition-colors hover:bg-[#f6f8f2]"
                                            >
                                                <td className="py-3.5 pr-4 pl-3">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-[#12261f]">
                                                            {project.nama}
                                                        </span>
                                                        {project.izinBlockedReason && (
                                                            <Lock
                                                                className="size-3 shrink-0 text-red-600"
                                                                aria-label="Izin terkunci konflik"
                                                            />
                                                        )}
                                                    </div>
                                                    <span className="text-[11px] text-[#8b9b92]">
                                                        {project.id} ·{' '}
                                                        {project.jenisLabel}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5 font-semibold text-[#35483e]">
                                                    {project.instansi}
                                                </td>
                                                <td className="px-4 py-3.5 text-[#35483e]">
                                                    <span className="inline-flex items-center gap-1">
                                                        <MapPin className="size-3.5 text-[#8b9b92]" />
                                                        {project.ruasJalan}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5 whitespace-nowrap text-[#6d7f75]">
                                                    {formatShortDate(
                                                        project.tanggalMulai,
                                                    )}{' '}
                                                    –{' '}
                                                    {formatShortDate(
                                                        project.tanggalSelesai,
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    {izin && (
                                                        <span
                                                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${izin.bg} ${izin.text}`}
                                                        >
                                                            <span
                                                                className="size-1.5 rounded-full"
                                                                style={{
                                                                    backgroundColor:
                                                                        izin.dot,
                                                                }}
                                                            />
                                                            {izin.label}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5 text-[#35483e]">
                                                    {
                                                        PELAKSANAAN_LABEL[
                                                            project
                                                                .statusPelaksanaan
                                                        ]
                                                    }
                                                </td>
                                                <td className="py-3.5 pr-3 pl-4 text-right font-bold text-[#12261f] tabular-nums">
                                                    {project.progres ?? 0}%
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {filteredProjects.length > visibleProjects.length && (
                        <div className="mt-4 flex items-center justify-between border-t border-[#eef2ea] pt-3 text-[11px] text-[#8b9b92]">
                            <span>
                                Menampilkan {visibleProjects.length} dari{' '}
                                {filteredProjects.length} proyek
                            </span>
                            <Link
                                href="/proyek"
                                className="font-semibold text-[#0f7a45] hover:underline"
                            >
                                Buka daftar lengkap
                            </Link>
                        </div>
                    )}
                </section>

                <Dialog
                    open={activeModalProject !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setActiveModalProjectId(null);
                            setIzinError(null);
                        }
                    }}
                >
                    <DialogContent className="rounded-[28px] border-white/80 bg-white p-6 text-[#12261f] sm:max-w-lg">
                        {activeModalProject && (
                            <>
                                <DialogHeader>
                                    <div className="flex items-center gap-2 text-xs font-semibold text-[#0f7a45]">
                                        <span>
                                            {activeModalProject.instansi}
                                        </span>
                                        <span className="text-[#c4d0c8]">
                                            /
                                        </span>
                                        <span>{activeModalProject.id}</span>
                                    </div>
                                    <DialogTitle className="pt-1 text-xl font-bold tracking-[-0.02em]">
                                        {activeModalProject.nama}
                                    </DialogTitle>
                                </DialogHeader>

                                <div className="space-y-4 text-xs">
                                    <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#f5f7f1] p-4">
                                        <div>
                                            <span className="text-[11px] text-[#7d8e84]">
                                                Ruas jalan
                                            </span>
                                            <p className="mt-0.5 font-semibold">
                                                {activeModalProject.ruasJalan}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-[11px] text-[#7d8e84]">
                                                Kelurahan
                                            </span>
                                            <p className="mt-0.5 font-semibold">
                                                {activeModalProject.kelurahan.join(
                                                    ', ',
                                                )}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-[11px] text-[#7d8e84]">
                                                Jadwal
                                            </span>
                                            <p className="mt-0.5 font-semibold">
                                                {formatShortDate(
                                                    activeModalProject.tanggalMulai,
                                                )}{' '}
                                                –{' '}
                                                {formatShortDate(
                                                    activeModalProject.tanggalSelesai,
                                                )}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-[11px] text-[#7d8e84]">
                                                Dampak akses
                                            </span>
                                            <p className="mt-0.5 font-semibold">
                                                {activeModalProject.dampakLabel ??
                                                    '—'}
                                            </p>
                                        </div>
                                    </div>

                                    {activeModalProject.statusIzin && (
                                        <div>
                                            <p className="text-[11px] font-medium text-[#7d8e84]">
                                                Status izin (simulasi — sinkron
                                                dari sistem perizinan)
                                            </p>

                                            {activeModalProject.izinBlockedReason && (
                                                <div className="mt-2 flex items-start gap-2 rounded-2xl bg-red-50 px-3.5 py-3 text-[11px] font-medium text-red-700">
                                                    <Lock className="mt-0.5 size-3.5 shrink-0" />
                                                    <span>
                                                        Status{' '}
                                                        <strong>Berizin</strong>{' '}
                                                        diblokir:{' '}
                                                        {
                                                            activeModalProject.izinBlockedReason
                                                        }
                                                    </span>
                                                </div>
                                            )}

                                            <div className="mt-3 grid gap-2 sm:grid-cols-3">
                                                {(
                                                    [
                                                        'DALAM_PENGAJUAN',
                                                        'BERIZIN',
                                                        'PERLU_REVISI',
                                                    ] as const
                                                ).map((status) => {
                                                    const blocked =
                                                        status === 'BERIZIN' &&
                                                        Boolean(
                                                            activeModalProject.izinBlockedReason,
                                                        );
                                                    const active =
                                                        activeModalProject.statusIzin ===
                                                        status;
                                                    return (
                                                        <button
                                                            key={status}
                                                            type="button"
                                                            aria-pressed={
                                                                active
                                                            }
                                                            disabled={
                                                                blocked ||
                                                                savingIzin
                                                            }
                                                            onClick={() =>
                                                                handleChangeIzin(
                                                                    activeModalProject,
                                                                    status,
                                                                )
                                                            }
                                                            className={`cursor-pointer rounded-2xl px-3 py-2.5 text-xs font-semibold transition-all ${
                                                                active
                                                                    ? 'bg-[#0f7a45] text-white shadow-[0_14px_30px_-16px_rgba(15,122,69,0.8)]'
                                                                    : 'bg-[#f2f5ed] text-[#35483e] hover:bg-[#e9efe2]'
                                                            } disabled:cursor-not-allowed disabled:opacity-45`}
                                                        >
                                                            {
                                                                IZIN_LABEL[
                                                                    status
                                                                ].label
                                                            }
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between border-t border-[#eef2ea] pt-3">
                                        <span
                                            role="status"
                                            className={`text-[11px] ${izinError ? 'font-semibold text-red-700' : 'text-[#6d7f75]'}`}
                                        >
                                            {izinError ??
                                                'Perubahan langsung tersimpan'}
                                        </span>
                                        <Link
                                            href={`/proyek/${activeModalProject.id}`}
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f7a45] hover:underline"
                                        >
                                            Buka detail proyek
                                            <ArrowUpRight className="size-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            </>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}
