import { Head, Link, router } from '@inertiajs/react';
import {
    Activity,
    AlertTriangle,
    ArrowLeft,
    ArrowUpRight,
    Building2,
    CalendarRange,
    CheckCircle2,
    CircleAlert,
    Download,
    ExternalLink,
    FileText,
    LockKeyhole,
    MapPin,
    Pencil,
    QrCode,
    ShieldAlert,
    ShieldCheck,
    UserRound,
    Wrench,
} from 'lucide-react';
import { labelInstansi } from '@/lib/instansi';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { DashboardEmpty } from '@/components/dashboard/dashboard-state';
import CorridorMap from '@/components/dashboard/corridor-map';
import FieldWorkPanel from '@/components/proyek/field-work-panel';
import RevealTitle from '@/components/reveal-title';
import {
    izin as simpanIzin,
    pelaksanaan as simpanPelaksanaan,
} from '@/routes/proyek';
import type {
    ConflictItem,
    ProjectDetailItem,
    ProjectDetailProps,
    ProjectItem,
} from '@/types/sipakainge';

type IzinStatus = NonNullable<ProjectDetailItem['statusIzin']>;
type PelaksanaanStatus = NonNullable<ProjectDetailItem['statusPelaksanaan']>;
type InstansiCode = ProjectDetailItem['instansi'];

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
    { label: string; dot: string; soft: string; hint: string }
> = {
    DALAM_PENGAJUAN: {
        label: 'Dalam pengajuan',
        dot: '#eab308',
        soft: 'bg-amber-50 text-amber-700',
        hint: 'Masih ditelaah Admin Pemkot.',
    },
    BERIZIN: {
        label: 'Berizin',
        dot: '#1bab65',
        soft: 'bg-[#e8f5ec] text-[#0f7a45]',
        hint: 'Disetujui dan valid untuk tampil di portal publik.',
    },
    PERLU_REVISI: {
        label: 'Perlu revisi',
        dot: '#dc2626',
        soft: 'bg-red-50 text-red-700',
        hint: 'Dikembalikan ke pemilik dengan catatan perbaikan.',
    },
};

const IZIN_OPTIONS: IzinStatus[] = [
    'DALAM_PENGAJUAN',
    'BERIZIN',
    'PERLU_REVISI',
];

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

const PELAKSANAAN_OPTIONS: PelaksanaanStatus[] = [
    'DIRENCANAKAN',
    'SEDANG_BERJALAN',
    'SELESAI',
];

const PELAKSANAAN_ORDER: Record<PelaksanaanStatus, number> = {
    DIRENCANAKAN: 0,
    SEDANG_BERJALAN: 1,
    SELESAI: 2,
};

const CONFLICT_STATUS_LABEL: Record<ConflictItem['status'], string> = {
    BARU: 'Konflik baru',
    DALAM_KOORDINASI: 'Dalam koordinasi',
    DISEPAKATI: 'Disepakati',
    TERSELESAIKAN: 'Terselesaikan',
};

const CONFLICT_TYPE_STYLE: Record<ConflictItem['tipe'], string> = {
    LOKASI_JADWAL: 'bg-red-50 text-red-700',
    GALI_TUTUP_GALI: 'bg-violet-50 text-violet-700',
    JADWAL_BERDEKATAN: 'bg-amber-50 text-amber-700',
};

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

function formatShortDate(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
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

function durationDays(start: string, end: string): number {
    const diff = parseDate(end).getTime() - parseDate(start).getTime();
    return Math.max(1, Math.round(diff / 86_400_000) + 1);
}

function clampPercent(value: number): number {
    return Math.min(100, Math.max(0, value));
}

function IzinBadge({ status }: { status: IzinStatus | null }) {
    if (!status) {
        return <span className="text-[11px] text-[#a4b3aa]">—</span>;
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

function PelaksanaanBadge({ status }: { status: PelaksanaanStatus | null }) {
    if (!status) {
        return <span className="text-[11px] text-[#a4b3aa]">—</span>;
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

function InfoCard({
    icon: Icon,
    label,
    value,
    hint,
}: {
    icon: LucideIcon;
    label: string;
    value: string;
    hint?: string;
}) {
    return (
        <div className="rounded-[22px] border border-[#e6ece0] bg-[#f7f9f3] p-4">
            <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0f7a45]">
                    <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                    <p className="text-[10.5px] font-semibold text-[#6d7f75]">
                        {label}
                    </p>
                    <p
                        className="mt-0.5 truncate text-[13px] font-bold text-[#12261f]"
                        title={value}
                    >
                        {value}
                    </p>
                    {hint && (
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#6d7f75]">
                            {hint}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}

function PermitValidationPanel({
    project,
    effectiveIzin,
    pendingIzin,
    adminNote,
    error,
    feedback,
    onSelectIzin,
    onNoteChange,
    onSave,
}: {
    project: ProjectDetailItem;
    effectiveIzin: IzinStatus | null;
    pendingIzin: IzinStatus;
    adminNote: string;
    error: string | null;
    feedback: string | null;
    onSelectIzin: (status: IzinStatus) => void;
    onNoteChange: (value: string) => void;
    onSave: () => void;
}) {
    const blocked = Boolean(project.izinBlockedReason);

    return (
        <section
            id="validasi-izin"
            className="dashboard-surface relative overflow-hidden p-5 sm:p-6"
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ccdc41] to-[#1bab65]"
            />
            <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                    <ShieldCheck className="size-5" />
                </span>
                <div>
                    <p className="dashboard-kicker">Khusus Admin Pemkot</p>
                    <h2 className="mt-0.5 text-base font-bold tracking-[-0.02em] text-[#12261f]">
                        Validasi izin
                    </h2>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#6d7f75]">
                        Tetapkan status izin proyek dan sertakan catatan bila
                        pengajuan perlu diperbaiki.
                    </p>
                </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[18px] bg-[#f7f9f3] px-3.5 py-2.5">
                <span className="text-[11px] font-semibold text-[#6d7f75]">
                    Status efektif saat ini
                </span>
                <IzinBadge status={effectiveIzin} />
            </div>

            {project.izinBlockedReason && (
                <div
                    role="note"
                    className="mt-3 flex items-start gap-2.5 rounded-[18px] border border-red-100 bg-red-50/70 p-3"
                >
                    <ShieldAlert className="mt-0.5 size-4 shrink-0 text-red-600" />
                    <div>
                        <p className="text-[11px] font-bold text-red-700">
                            Opsi Berizin sedang diblokir
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-red-700/80">
                            {project.izinBlockedReason}
                        </p>
                    </div>
                </div>
            )}

            <div className="mt-4" role="radiogroup" aria-label="Keputusan izin">
                <p className="text-[11px] font-semibold text-[#35483e]">
                    Keputusan izin
                </p>
                <div className="mt-2 grid gap-2">
                    {IZIN_OPTIONS.map((status) => {
                        const meta = IZIN_META[status];
                        const selected = pendingIzin === status;
                        const disabled = status === 'BERIZIN' && blocked;

                        return (
                            <button
                                key={status}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                disabled={disabled}
                                onClick={() => onSelectIzin(status)}
                                className={`flex w-full items-start gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-all ${
                                    selected
                                        ? 'border-[#1bab65] bg-white shadow-[0_14px_28px_-22px_rgba(15,122,69,0.8)]'
                                        : 'border-transparent bg-[#f7f9f3] hover:bg-white'
                                } ${
                                    disabled
                                        ? 'cursor-not-allowed opacity-55'
                                        : 'cursor-pointer'
                                }`}
                            >
                                <span
                                    className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border ${
                                        selected
                                            ? 'border-[#0f7a45]'
                                            : 'border-[#b9c7b3]'
                                    }`}
                                >
                                    {selected && (
                                        <span className="size-2 rounded-full bg-[#0f7a45]" />
                                    )}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="flex items-center gap-1.5 text-xs font-bold text-[#12261f]">
                                        {meta.label}
                                        {disabled && (
                                            <LockKeyhole className="size-3 text-red-500" />
                                        )}
                                    </span>
                                    <span className="mt-0.5 block text-[11px] leading-relaxed text-[#6d7f75]">
                                        {meta.hint}
                                    </span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            <label className="mt-4 block">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#35483e]">
                    <FileText className="size-3.5 text-[#0f7a45]" />
                    Catatan untuk pemilik proyek
                </span>
                <textarea
                    value={adminNote}
                    onChange={(event) => onNoteChange(event.target.value)}
                    rows={3}
                    maxLength={300}
                    placeholder="Tuliskan catatan revisi atau pertimbangan izin..."
                    className="mt-1.5 w-full resize-none rounded-2xl border border-transparent bg-[#f2f5ed] px-3.5 py-2.5 text-xs leading-relaxed text-[#12261f] placeholder:text-[#8b9b92] focus:border-[#1bab65] focus:bg-white focus:outline-none"
                />
                <span className="mt-1 block text-[10.5px] leading-relaxed text-[#8b9b92]">
                    Wajib diisi saat memilih Perlu revisi. Catatan tampil pada
                    pemilik proyek.
                </span>
            </label>

            {error && (
                <p
                    role="alert"
                    className="mt-3 flex items-start gap-1.5 rounded-2xl bg-red-50 px-3 py-2.5 text-[11px] leading-relaxed font-semibold text-red-700"
                >
                    <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                    {error}
                </p>
            )}

            {feedback && (
                <p
                    role="status"
                    className="mt-3 flex items-start gap-1.5 rounded-2xl bg-[#e8f5ec] px-3 py-2.5 text-[11px] leading-relaxed font-semibold text-[#0f7a45]"
                >
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
                    {feedback}
                </p>
            )}

            <button
                type="button"
                onClick={onSave}
                className="mt-4 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ccdc41] to-[#1bab65] px-4 text-xs font-bold text-[#081f18] shadow-[0_18px_38px_-20px_rgba(27,171,101,0.9)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-105 focus-visible:ring-2 focus-visible:ring-[#1bab65]/40 focus-visible:outline-none"
            >
                <CheckCircle2 className="size-4" />
                Simpan keputusan izin
            </button>
        </section>
    );
}

function ProgressPanel({
    isAdmin,
    effectivePelaksanaan,
    effectiveProgress,
    pendingPelaksanaan,
    pendingProgress,
    error,
    feedback,
    onSelectStatus,
    onProgressChange,
    onSave,
}: {
    isAdmin: boolean;
    effectivePelaksanaan: PelaksanaanStatus;
    effectiveProgress: number;
    pendingPelaksanaan: PelaksanaanStatus;
    pendingProgress: number;
    error: string | null;
    feedback: string | null;
    onSelectStatus: (status: PelaksanaanStatus) => void;
    onProgressChange: (value: number) => void;
    onSave: () => void;
}) {
    return (
        <section
            id="progres-pekerjaan"
            className="dashboard-surface relative overflow-hidden p-5 sm:p-6"
        >
            <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#e8f5ec] text-[#0f7a45]">
                    <Activity className="size-5" />
                </span>
                <div>
                    <p className="dashboard-kicker">
                        {isAdmin ? 'Pemantauan Admin' : 'Khusus pemilik proyek'}
                    </p>
                    <h2 className="mt-0.5 text-base font-bold tracking-[-0.02em] text-[#12261f]">
                        Progres pekerjaan
                    </h2>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#6d7f75]">
                        Perbarui status pelaksanaan dan capaian fisik proyek.
                    </p>
                </div>
            </div>

            <div className="mt-4 rounded-[20px] bg-[#f7f9f3] p-3.5">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <p className="text-[10.5px] font-semibold text-[#6d7f75]">
                            Tercatat saat ini
                        </p>
                        <div className="mt-1.5">
                            <PelaksanaanBadge status={effectivePelaksanaan} />
                        </div>
                    </div>
                    <span className="text-2xl font-extrabold tracking-[-0.04em] text-[#12261f] tabular-nums">
                        {effectiveProgress}%
                    </span>
                </div>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#e6eee0]">
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-[#ccdc41] via-[#63c76c] to-[#1bab65]"
                        style={{
                            width: `${clampPercent(effectiveProgress)}%`,
                        }}
                    />
                </div>
            </div>

            <div
                className="mt-4"
                role="radiogroup"
                aria-label="Status pelaksanaan"
            >
                <p className="text-[11px] font-semibold text-[#35483e]">
                    Status pelaksanaan
                </p>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {PELAKSANAAN_OPTIONS.map((status) => {
                        const meta = PELAKSANAAN_META[status];
                        const selected = pendingPelaksanaan === status;
                        const backward =
                            PELAKSANAAN_ORDER[status] <
                            PELAKSANAAN_ORDER[effectivePelaksanaan];
                        const disabled = backward && !isAdmin;

                        return (
                            <button
                                key={status}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                disabled={disabled}
                                title={
                                    disabled
                                        ? 'Hanya Admin Pemkot yang dapat mengembalikan status.'
                                        : meta.label
                                }
                                onClick={() => onSelectStatus(status)}
                                className={`rounded-2xl px-2 py-2.5 text-center text-[10.5px] leading-tight font-bold transition-all ${
                                    selected
                                        ? 'bg-[#0f7a45] text-white shadow-[0_14px_28px_-18px_rgba(15,122,69,0.9)]'
                                        : 'border border-[#dfe8da] bg-white text-[#35483e] hover:bg-[#f4f8f0]'
                                } ${
                                    disabled
                                        ? 'cursor-not-allowed opacity-45'
                                        : 'cursor-pointer'
                                }`}
                            >
                                {meta.label}
                            </button>
                        );
                    })}
                </div>
                {!isAdmin && (
                    <p className="mt-2 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-[#8b9b92]">
                        <LockKeyhole className="mt-0.5 size-3 shrink-0" />
                        Mengembalikan status ke tahap sebelumnya hanya dapat
                        dilakukan Admin Pemkot.
                    </p>
                )}
            </div>

            <div className="mt-4">
                <div className="flex items-center justify-between gap-2">
                    <label
                        htmlFor="project-progress"
                        className="text-[11px] font-semibold text-[#35483e]"
                    >
                        Progres fisik
                    </label>
                    <span className="text-sm font-extrabold text-[#12261f] tabular-nums">
                        {pendingProgress}%
                    </span>
                </div>
                {pendingPelaksanaan === 'SELESAI' ? (
                    <p className="mt-2 rounded-2xl bg-[#e8f5ec] px-3 py-2.5 text-[11px] leading-relaxed font-semibold text-[#0f7a45]">
                        Status Selesai otomatis mengunci progres ke 100%.
                    </p>
                ) : (
                    <>
                        <input
                            id="project-progress"
                            type="range"
                            min={0}
                            max={95}
                            step={5}
                            value={pendingProgress}
                            onChange={(event) =>
                                onProgressChange(Number(event.target.value))
                            }
                            aria-label="Progres fisik proyek"
                            className="dash-range mt-2 w-full cursor-pointer"
                        />
                        <div className="mt-1 flex justify-between text-[10px] font-semibold text-[#8b9b92] tabular-nums">
                            <span>0%</span>
                            <span>100%</span>
                        </div>
                    </>
                )}
            </div>

            {error && (
                <p
                    role="alert"
                    className="mt-3 flex items-start gap-1.5 rounded-2xl bg-red-50 px-3 py-2.5 text-[11px] leading-relaxed font-semibold text-red-700"
                >
                    <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                    {error}
                </p>
            )}

            {feedback && (
                <p
                    role="status"
                    className="mt-3 flex items-start gap-1.5 rounded-2xl bg-[#e8f5ec] px-3 py-2.5 text-[11px] leading-relaxed font-semibold text-[#0f7a45]"
                >
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
                    {feedback}
                </p>
            )}

            <button
                type="button"
                onClick={onSave}
                className="mt-4 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ccdc41] to-[#1bab65] px-4 text-xs font-bold text-[#081f18] shadow-[0_18px_38px_-20px_rgba(27,171,101,0.9)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-105 focus-visible:ring-2 focus-visible:ring-[#1bab65]/40 focus-visible:outline-none"
            >
                <CheckCircle2 className="size-4" />
                Simpan progres pekerjaan
            </button>
        </section>
    );
}

function QrPanel({
    project,
    effectiveIzin,
    qrDataUri,
    publicDetailAvailable,
    publicUrl,
}: {
    project: ProjectDetailItem;
    effectiveIzin: IzinStatus | null;
    qrDataUri: string | null;
    publicDetailAvailable: boolean;
    publicUrl: string;
}) {
    const approved = effectiveIzin === 'BERIZIN';
    const qrReady = approved && publicDetailAvailable && qrDataUri !== null;

    const unavailableTitle = !approved
        ? 'QR belum aktif'
        : !publicDetailAvailable
          ? 'Halaman publik belum tersedia'
          : 'QR tidak dapat dibuat';

    const unavailableDescription = !approved
        ? 'QR hanya dapat dibagikan setelah status izin efektif Berizin.'
        : !publicDetailAvailable
          ? 'Pekerjaan ini sudah lama selesai sehingga tidak lagi tampil di portal publik.'
          : 'Gagal membuat gambar QR. Coba muat ulang halaman.';

    return (
        <section id="qr-publik" className="dashboard-surface p-5 sm:p-6">
            <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#f1f6ea] text-[#0f7a45]">
                    <QrCode className="size-5" />
                </span>
                <div>
                    <p className="dashboard-kicker">Portal publik</p>
                    <h2 className="mt-0.5 text-base font-bold tracking-[-0.02em] text-[#12261f]">
                        QR halaman publik
                    </h2>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#6d7f75]">
                        Bagikan ringkasan publik proyek tanpa membuka data
                        internal.
                    </p>
                </div>
            </div>

            {qrReady && qrDataUri ? (
                <div className="mt-4 flex flex-col items-center rounded-[22px] bg-[#f7f9f3] p-5 text-center">
                    <div className="rounded-[20px] border border-[#e6ece0] bg-white p-2 shadow-[0_18px_40px_-26px_rgba(15,122,69,0.45)]">
                        <img
                            src={qrDataUri}
                            alt={`Kode QR halaman publik ${project.nama}`}
                            className="size-40"
                        />
                    </div>
                    <p className="mt-3 text-xs font-bold text-[#12261f]">
                        Pindai untuk membuka halaman publik
                    </p>
                    <p className="mt-1 text-[10.5px] break-all text-[#6d7f75]">
                        {publicUrl}
                    </p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                        <a
                            href={qrDataUri}
                            download={`qr-${project.id}.svg`}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0f7a45] px-3.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#0c6639]"
                        >
                            <Download className="size-3.5" />
                            Unduh QR
                        </a>
                        <a
                            href={publicUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#dfe8da] bg-white px-3.5 text-[11px] font-semibold text-[#0f7a45] transition-colors hover:bg-[#f4f8f0]"
                        >
                            <ExternalLink className="size-3.5" />
                            Buka publik
                        </a>
                    </div>
                </div>
            ) : (
                <div className="mt-4 rounded-[22px] border border-dashed border-[#cbd8c4] bg-[#f7f9f3] p-5 text-center">
                    <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-white text-[#8b9b92]">
                        {approved ? (
                            <QrCode className="size-5" />
                        ) : (
                            <LockKeyhole className="size-5" />
                        )}
                    </span>
                    <p className="mt-3 text-xs font-bold text-[#12261f]">
                        {unavailableTitle}
                    </p>
                    <p className="mx-auto mt-1 max-w-xs text-[11px] leading-relaxed text-[#6d7f75]">
                        {unavailableDescription}
                    </p>
                </div>
            )}

            <p className="mt-3 text-[10px] leading-relaxed text-[#8b9b92]">
                Untuk proyek berizin, halaman publik tetap tampil hingga 14 hari
                setelah status pelaksanaan Selesai.
            </p>
        </section>
    );
}

function ConflictsPanel({ conflicts }: { conflicts: ConflictItem[] }) {
    return (
        <section className="dashboard-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="dashboard-kicker">
                        Keterkaitan lintas proyek
                    </p>
                    <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                        Konflik terkait
                    </h2>
                    <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#6d7f75]">
                        Konflik lokasi, jadwal, atau potensi gali-tutup-gali
                        yang melibatkan proyek ini.
                    </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f6ea] px-3 py-1.5 text-[11px] font-semibold text-[#35483e]">
                    <AlertTriangle className="size-3.5 text-[#d97706]" />
                    {conflicts.length} konflik
                </span>
            </div>

            {conflicts.length === 0 ? (
                <div className="mt-4 rounded-[24px] border border-[#e6ece0] bg-white">
                    <DashboardEmpty
                        title="Tidak ada konflik terkait"
                        description="Proyek ini belum memiliki konflik aktif dengan proyek lain di sekitar koridor."
                    />
                </div>
            ) : (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {conflicts.map((conflict) => (
                        <Link
                            key={conflict.id}
                            href={`/konflik/${conflict.id}`}
                            className="group flex flex-col rounded-[22px] border border-[#e6ece0] bg-[#f7f9f3] p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#cfe0c4] hover:bg-white hover:shadow-[0_22px_44px_-32px_rgba(15,122,69,0.45)]"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span
                                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${CONFLICT_TYPE_STYLE[conflict.tipe]}`}
                                >
                                    {conflict.tipeLabel}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#35483e]">
                                    <MapPin className="size-3 text-[#0f7a45]" />
                                    {conflict.jarakM} m
                                </span>
                            </div>
                            <p className="mt-3 text-sm font-bold tracking-[-0.01em] text-[#12261f] group-hover:text-[#0f7a45]">
                                {labelInstansi(conflict.instansiA)} ×{' '}
                                {labelInstansi(conflict.instansiB)}
                            </p>
                            <p className="mt-1 text-[11px] leading-relaxed text-[#6d7f75]">
                                {conflict.ruasJalan} • {conflict.ringkasanWaktu}
                            </p>
                            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#e6ece0] pt-2.5">
                                <span className="text-[10.5px] font-semibold text-[#6d7f75]">
                                    {CONFLICT_STATUS_LABEL[conflict.status]}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f7a45]">
                                    Detail koordinasi
                                    <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </section>
    );
}

export default function ProjectShow({
    today,
    roleLabel,
    isAdmin,
    isOwner,
    access,
    canValidatePermit,
    canUpdateProgress,
    project,
    conflicts,
    fieldPanel,
    qrDataUri,
    publicDetailAvailable,
    publicUrl,
}: ProjectDetailProps) {
    const fullAccess = access === 'full';
    const instansiMeta = INSTANSI_META[project.instansi];

    const effectiveIzin: IzinStatus | null = project.statusIzin;
    const [adminNote, setAdminNote] = useState(project.catatanAdmin ?? '');
    const effectivePelaksanaan: PelaksanaanStatus =
        project.statusPelaksanaan ?? 'DIRENCANAKAN';
    const effectiveProgress = clampPercent(project.progres ?? 0);
    const [saving, setSaving] = useState(false);

    const [pendingIzin, setPendingIzin] = useState<IzinStatus>(
        effectiveIzin ?? 'DALAM_PENGAJUAN',
    );
    const [permitError, setPermitError] = useState<string | null>(null);
    const [permitFeedback, setPermitFeedback] = useState<string | null>(null);
    const [pendingPelaksanaan, setPendingPelaksanaan] =
        useState<PelaksanaanStatus>(effectivePelaksanaan);
    const [pendingProgress, setPendingProgress] =
        useState<number>(effectiveProgress);
    const [progressError, setProgressError] = useState<string | null>(null);
    const [progressFeedback, setProgressFeedback] = useState<string | null>(
        null,
    );

    const kirim = (
        url: string,
        data: Record<string, string | number>,
        onError: (message: string | null) => void,
        onSaved: () => void,
    ) => {
        if (saving) {
            return;
        }

        setPermitFeedback(null);
        setProgressFeedback(null);
        onError(null);
        router.patch(url, data, {
            preserveScroll: true,
            preserveState: true,
            onStart: () => setSaving(true),
            onFinish: () => setSaving(false),
            onError: (errors) => onError(Object.values(errors)[0] ?? null),
            onSuccess: (page) => {
                // Aturan bisnis bisa menolak di server, misalnya konflik baru muncul.
                const ditolak = (page.props.flash as { error?: string | null })
                    ?.error;

                if (ditolak) {
                    onError(ditolak);

                    return;
                }

                onSaved();
            },
        });
    };

    const handleSelectIzin = (status: IzinStatus) => {
        setPendingIzin(status);
        setPermitError(null);
        setPermitFeedback(null);
    };

    const handlePermitNoteChange = (value: string) => {
        setAdminNote(value);
        setPermitError(null);
        setPermitFeedback(null);
    };

    const handleSavePermit = () => {
        if (pendingIzin === 'BERIZIN' && project.izinBlockedReason) {
            setPermitError(
                `Izin belum dapat disetujui: ${project.izinBlockedReason}`,
            );
            setPermitFeedback(null);
            return;
        }

        if (pendingIzin === 'PERLU_REVISI' && adminNote.trim() === '') {
            setPermitError(
                'Catatan revisi wajib diisi sebelum mengembalikan pengajuan.',
            );
            setPermitFeedback(null);
            return;
        }

        kirim(
            simpanIzin(project.id).url,
            { statusIzin: pendingIzin, catatan: adminNote.trim() },
            setPermitError,
            () =>
                setPermitFeedback(
                    pendingIzin === 'BERIZIN'
                        ? 'Izin disetujui. Proyek tampil di portal publik.'
                        : pendingIzin === 'PERLU_REVISI'
                          ? 'Pengajuan dikembalikan ke pemilik dengan catatan revisi.'
                          : 'Status izin dikembalikan ke Dalam pengajuan.',
                ),
        );
    };

    const handleSelectPelaksanaan = (status: PelaksanaanStatus) => {
        setPendingPelaksanaan(status);
        setProgressError(null);
        setProgressFeedback(null);

        if (status === 'SELESAI') {
            setPendingProgress(100);
        } else {
            setPendingProgress((prev: number) => Math.min(prev, 95));
        }
    };

    const handleProgressChange = (value: number) => {
        setPendingProgress(clampPercent(value));
        setProgressError(null);
        setProgressFeedback(null);
    };

    const handleSaveProgress = () => {
        const backward =
            PELAKSANAAN_ORDER[pendingPelaksanaan] <
            PELAKSANAAN_ORDER[effectivePelaksanaan];

        if (backward && !isAdmin) {
            setProgressError(
                'Mengembalikan status ke tahap sebelumnya hanya dapat dilakukan Admin Pemkot.',
            );
            setProgressFeedback(null);
            return;
        }

        if (pendingPelaksanaan !== 'SELESAI' && pendingProgress >= 100) {
            setProgressError(
                'Progres 100% hanya berlaku untuk status Selesai.',
            );
            setProgressFeedback(null);
            return;
        }

        const finalProgress =
            pendingPelaksanaan === 'SELESAI'
                ? 100
                : Math.min(95, Math.max(0, pendingProgress));

        setPendingProgress(finalProgress);
        kirim(
            simpanPelaksanaan(project.id).url,
            { statusPelaksanaan: pendingPelaksanaan, progres: finalProgress },
            setProgressError,
            () =>
                setProgressFeedback(
                    `Pelaksanaan diperbarui menjadi ${PELAKSANAAN_META[pendingPelaksanaan].label} dengan progres ${finalProgress}%.`,
                ),
        );
    };

    const mapProject: ProjectItem = {
        id: project.id,
        nama: project.nama,
        instansi: project.instansi,
        jenisPekerjaan: project.jenisPekerjaan,
        jenisLabel: project.jenisLabel,
        ruasJalan: project.ruasJalan,
        kelurahan: project.kelurahan,
        tanggalMulai: project.tanggalMulai,
        tanggalSelesai: project.tanggalSelesai,
        statusIzin: effectiveIzin,
        statusPelaksanaan: effectivePelaksanaan,
        progres: effectiveProgress,
        dampakAkses: project.dampakAkses,
        dampakLabel: project.dampakLabel,
        koridor: project.koridor,
        conflictIds: project.conflictIds,
        izinBlockedReason: project.izinBlockedReason,
        isZoneOnly: project.isZoneOnly,
    };

    const handleMapSelect = () => undefined;

    return (
        <>
            <Head title={`${project.nama} — Rencana Proyek`} />
            <div className="dashboard-canvas relative isolate flex flex-1 flex-col overflow-hidden">
                <div className="relative mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-6 px-4 py-5 pb-16 sm:px-8 sm:py-7">
                    <header className="relative isolate overflow-hidden rounded-[34px] bg-[#0e251e] px-6 py-6 text-white shadow-[0_36px_90px_-48px_rgba(14,37,30,0.85)] sm:px-9 sm:py-9">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ccdc41] via-[#7bd065] to-[#1bab65]"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-28 right-[-6%] h-80 w-80 rounded-full bg-gradient-to-br from-[#ccdc41] to-[#1bab65] opacity-25 blur-3xl"
                        />
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 640 320"
                            className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[54%] opacity-40 lg:block"
                        >
                            <defs>
                                <linearGradient
                                    id="detailHeroGradient"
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
                                stroke="url(#detailHeroGradient)"
                                strokeWidth="1.5"
                                strokeDasharray="5 7"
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
                        </svg>

                        <div className="relative z-10">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Link
                                        href="/proyek"
                                        className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11.5px] font-semibold text-white/80 backdrop-blur transition-colors hover:bg-white/[0.12] hover:text-white"
                                    >
                                        <ArrowLeft className="size-3.5" />
                                        Rencana proyek
                                    </Link>
                                    {fullAccess && (
                                        <Link
                                            href={`/proyek/${project.id}/edit`}
                                            className="inline-flex items-center gap-1.5 rounded-full border border-[#ccdc41]/40 bg-[#ccdc41]/10 px-3 py-1.5 text-[11.5px] font-bold text-[#e9f3c8] backdrop-blur transition-colors hover:bg-[#ccdc41]/20 hover:text-white"
                                        >
                                            <Pencil className="size-3.5" />
                                            Edit proyek
                                        </Link>
                                    )}
                                </div>
                                <span className="text-[11.5px] font-medium text-white/60">
                                    Detail proyek · {roleLabel} ·{' '}
                                    {formatHeroDate(today)} WITA
                                </span>
                            </div>

                            <div className="mt-7 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
                                <div className="max-w-2xl">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-white/80 backdrop-blur">
                                            <span
                                                className="size-2 rounded-full"
                                                style={{
                                                    backgroundColor:
                                                        instansiMeta.dot,
                                                }}
                                            />
                                            {instansiMeta.label} · {project.id}
                                        </span>
                                        <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-white/80 backdrop-blur">
                                            {project.jenisLabel}
                                        </span>
                                        {!fullAccess && (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300/15 px-3 py-1 text-[11px] font-semibold text-amber-100">
                                                <LockKeyhole className="size-3" />
                                                Akses baca terbatas
                                            </span>
                                        )}
                                    </div>

                                    <RevealTitle
                                        as="h1"
                                        className="mt-4 text-[32px] leading-[1.04] font-extrabold tracking-[-0.04em] text-balance sm:text-[44px]"
                                    >
                                        {project.nama}
                                    </RevealTitle>
                                    <p className="mt-3 flex items-center gap-1.5 text-sm text-white/65">
                                        <MapPin className="size-4 shrink-0 text-[#ccdc41]" />
                                        {project.ruasJalan}
                                        {project.kelurahan.length > 0 &&
                                            ` • ${project.kelurahan.join(', ')}`}
                                    </p>
                                </div>

                                <div className="w-full max-w-sm rounded-[26px] border border-white/10 bg-white/[0.06] p-4 backdrop-blur">
                                    {fullAccess ? (
                                        <>
                                            <p className="text-[10.5px] font-semibold text-white/50">
                                                Status saat ini
                                            </p>
                                            <div className="mt-2 flex flex-wrap items-center gap-2">
                                                <IzinBadge
                                                    status={effectiveIzin}
                                                />
                                                <PelaksanaanBadge
                                                    status={
                                                        effectivePelaksanaan
                                                    }
                                                />
                                            </div>
                                            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                                                <div
                                                    className="h-full rounded-full bg-gradient-to-r from-[#ccdc41] via-[#7bd065] to-[#1bab65]"
                                                    style={{
                                                        width: `${effectiveProgress}%`,
                                                    }}
                                                />
                                            </div>
                                            <div className="mt-2 flex flex-wrap justify-between gap-2 text-[11px] font-medium text-white/60">
                                                <span>
                                                    Progres{' '}
                                                    <strong className="font-bold text-white">
                                                        {effectiveProgress}%
                                                    </strong>
                                                </span>
                                                <span>
                                                    {formatShortDate(
                                                        project.tanggalMulai,
                                                    )}{' '}
                                                    –{' '}
                                                    {formatShortDate(
                                                        project.tanggalSelesai,
                                                    )}
                                                </span>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <p className="text-[10.5px] font-semibold text-white/50">
                                                Snapshot jadwal
                                            </p>
                                            <p className="mt-1.5 text-sm font-bold text-white">
                                                {formatRange(
                                                    project.tanggalMulai,
                                                    project.tanggalSelesai,
                                                )}
                                            </p>
                                            <p className="mt-3 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-white/60">
                                                {conflicts.length} konflik
                                                terkait instansi Anda terlihat
                                                pada halaman ini.
                                            </p>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </header>

                    {!fullAccess && (
                        <div
                            role="note"
                            className="flex items-start gap-3 rounded-[24px] border border-amber-200/80 bg-amber-50/80 px-4 py-3.5 sm:px-5"
                        >
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                                <LockKeyhole className="size-5" />
                            </span>
                            <div>
                                <p className="text-xs font-bold text-amber-900">
                                    Akses baca terbatas sebagai pihak dalam
                                    konflik
                                </p>
                                <p className="mt-0.5 text-[11.5px] leading-relaxed text-amber-900/75">
                                    Anda hanya dapat melihat snapshot jadwal,
                                    lokasi, dan konflik yang melibatkan instansi
                                    Anda. Status izin, progres, kontak PIC, dan
                                    data internal lainnya tidak ditampilkan.
                                </p>
                            </div>
                        </div>
                    )}

                    {fullAccess &&
                        isOwner &&
                        !isAdmin &&
                        effectiveIzin === 'PERLU_REVISI' &&
                        adminNote.trim() !== '' && (
                            <div
                                role="status"
                                className="flex items-start gap-3 rounded-[24px] border border-red-200 bg-red-50 px-4 py-3.5 sm:px-5"
                            >
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
                                    <CircleAlert className="size-5" />
                                </span>
                                <div>
                                    <p className="text-xs font-bold text-red-800">
                                        Pengajuan izin perlu revisi
                                    </p>
                                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-red-800/80">
                                        {adminNote}
                                    </p>
                                </div>
                            </div>
                        )}

                    <div
                        className={
                            fullAccess
                                ? 'grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.85fr)]'
                                : 'flex flex-col gap-6'
                        }
                    >
                        <div className="flex min-w-0 flex-col gap-6">
                            <section className="dashboard-surface p-5 sm:p-6">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="dashboard-kicker">
                                            Ringkasan proyek
                                        </p>
                                        <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                            Informasi & jadwal pekerjaan
                                        </h2>
                                    </div>
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f6ea] px-3 py-1.5 text-[11px] font-semibold text-[#35483e]">
                                        <Building2 className="size-3.5 text-[#0f7a45]" />
                                        Kode {project.id}
                                    </span>
                                </div>

                                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                    <InfoCard
                                        icon={Building2}
                                        label="Instansi pelaksana"
                                        value={instansiMeta.label}
                                    />
                                    <InfoCard
                                        icon={Wrench}
                                        label="Jenis pekerjaan"
                                        value={project.jenisLabel}
                                        hint={`Kode ${project.jenisPekerjaan}`}
                                    />
                                    <InfoCard
                                        icon={MapPin}
                                        label="Ruas jalan & kelurahan"
                                        value={project.ruasJalan}
                                        hint={
                                            project.kelurahan.length > 0
                                                ? project.kelurahan.join(', ')
                                                : 'Kelurahan belum tercatat'
                                        }
                                    />
                                    <InfoCard
                                        icon={CalendarRange}
                                        label="Jadwal pekerjaan"
                                        value={formatRange(
                                            project.tanggalMulai,
                                            project.tanggalSelesai,
                                        )}
                                        hint={`${durationDays(
                                            project.tanggalMulai,
                                            project.tanggalSelesai,
                                        )} hari kalender`}
                                    />
                                    <InfoCard
                                        icon={ShieldAlert}
                                        label="Dampak akses"
                                        value={
                                            project.dampakLabel ??
                                            'Tidak ada data'
                                        }
                                        hint="Dampak lalu lintas saat pekerjaan"
                                    />
                                    {fullAccess && (
                                        <InfoCard
                                            icon={UserRound}
                                            label="PIC lapangan"
                                            value={
                                                project.picNama ??
                                                'Belum ditentukan'
                                            }
                                            hint={
                                                project.picKontak ??
                                                'Kontak belum tersedia'
                                            }
                                        />
                                    )}
                                </div>

                                {fullAccess && (
                                    <div className="mt-4 rounded-[22px] bg-[#f7f9f3] p-4">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <p className="text-[11px] font-semibold text-[#6d7f75]">
                                                    Status pelaksanaan & izin
                                                </p>
                                                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                                    <IzinBadge
                                                        status={effectiveIzin}
                                                    />
                                                    <PelaksanaanBadge
                                                        status={
                                                            effectivePelaksanaan
                                                        }
                                                    />
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-[10.5px] font-semibold text-[#6d7f75]">
                                                    Progres fisik
                                                </p>
                                                <p className="text-2xl font-extrabold tracking-[-0.04em] text-[#12261f] tabular-nums">
                                                    {effectiveProgress}%
                                                </p>
                                            </div>
                                        </div>
                                        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#e6eee0]">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-[#ccdc41] via-[#63c76c] to-[#1bab65]"
                                                style={{
                                                    width: `${effectiveProgress}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                )}
                            </section>

                            {fullAccess && fieldPanel && (
                                <FieldWorkPanel
                                    panel={fieldPanel}
                                    conflicts={conflicts}
                                    projectId={project.id}
                                />
                            )}

                            <CorridorMap
                                today={today}
                                projects={[mapProject]}
                                conflicts={conflicts}
                                selectedProjectId={project.id}
                                onSelectProject={handleMapSelect}
                            />

                            <ConflictsPanel conflicts={conflicts} />
                        </div>

                        {fullAccess && (
                            <aside className="flex min-w-0 flex-col gap-6">
                                {canValidatePermit && (
                                    <PermitValidationPanel
                                        project={project}
                                        effectiveIzin={effectiveIzin}
                                        pendingIzin={pendingIzin}
                                        adminNote={adminNote}
                                        error={permitError}
                                        feedback={permitFeedback}
                                        onSelectIzin={handleSelectIzin}
                                        onNoteChange={handlePermitNoteChange}
                                        onSave={handleSavePermit}
                                    />
                                )}

                                {canUpdateProgress && (
                                    <ProgressPanel
                                        isAdmin={isAdmin}
                                        effectivePelaksanaan={
                                            effectivePelaksanaan
                                        }
                                        effectiveProgress={effectiveProgress}
                                        pendingPelaksanaan={pendingPelaksanaan}
                                        pendingProgress={pendingProgress}
                                        error={progressError}
                                        feedback={progressFeedback}
                                        onSelectStatus={handleSelectPelaksanaan}
                                        onProgressChange={handleProgressChange}
                                        onSave={handleSaveProgress}
                                    />
                                )}

                                <QrPanel
                                    project={project}
                                    effectiveIzin={effectiveIzin}
                                    qrDataUri={qrDataUri}
                                    publicDetailAvailable={
                                        publicDetailAvailable
                                    }
                                    publicUrl={publicUrl}
                                />
                            </aside>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
