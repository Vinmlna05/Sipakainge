import { Head, Link, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    ArrowUpRight,
    Building2,
    CalendarCheck2,
    CalendarRange,
    CheckCircle2,
    ChevronDown,
    CircleAlert,
    FileText,
    LockKeyhole,
    MapPin,
    Save,
    Sparkles,
    UserRound,
    Wrench,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { labelInstansi } from '@/lib/instansi';
import type { FormEvent, ReactNode } from 'react';
import CorridorPicker from '@/components/proyek/corridor-picker';
import RevealTitle from '@/components/reveal-title';
import type {
    ConflictItem,
    ProjectConflictReport,
    ProjectFormInitial,
    ProjectFormProps,
} from '@/types/sipakainge';

type ProjectFormData = {
    nama: string;
    instansi: string;
    jenisPekerjaan: string;
    ruasJalan: string;
    kelurahan: string[];
    picNama: string;
    picKontak: string;
    tanggalMulai: string;
    tanggalSelesai: string;
    dampakAkses: string;
    dampakKeterangan: string;
    koridor: [number, number][];
};

const IZIN_LABEL: Record<
    NonNullable<ProjectFormInitial['statusIzin']>,
    string
> = {
    DALAM_PENGAJUAN: 'Dalam pengajuan',
    BERIZIN: 'Berizin',
    PERLU_REVISI: 'Perlu revisi',
};

const PELAKSANAAN_LABEL: Record<
    ProjectFormInitial['statusPelaksanaan'],
    string
> = {
    DIRENCANAKAN: 'Direncanakan',
    SEDANG_BERJALAN: 'Sedang berjalan',
    SELESAI: 'Selesai',
};

const CONFLICT_STYLE: Record<
    ConflictItem['tipe'],
    { color: string; soft: string; label: string; border: string }
> = {
    LOKASI_JADWAL: {
        color: '#dc2626',
        soft: 'bg-red-50 text-red-700',
        label: 'Tinggi / merah',
        border: 'border-red-100',
    },
    GALI_TUTUP_GALI: {
        color: '#7c3aed',
        soft: 'bg-violet-50 text-violet-700',
        label: 'Tinggi / ungu',
        border: 'border-violet-100',
    },
    JADWAL_BERDEKATAN: {
        color: '#eab308',
        soft: 'bg-amber-50 text-amber-700',
        label: 'Sedang / kuning',
        border: 'border-amber-100',
    },
};

function formatDateId(isoDate: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(new Date(`${isoDate}T12:00:00`));
}

function formatDateRange(start: string, end: string): string {
    return `${formatDateId(start)} - ${formatDateId(end)}`;
}

function inputClass(hasError: boolean): string {
    return `h-11 w-full rounded-2xl border px-3.5 text-xs font-semibold text-[#12261f] transition-colors placeholder:font-medium placeholder:text-[#8b9b92] focus:outline-none ${
        hasError
            ? 'border-red-300 bg-red-50/50 focus:border-red-400'
            : 'border-transparent bg-[#f3f6ee] focus:border-[#1bab65] focus:bg-white'
    }`;
}

function Field({
    label,
    htmlFor,
    required = false,
    hint,
    error,
    children,
    className = '',
}: {
    label: string;
    htmlFor: string;
    required?: boolean;
    hint?: ReactNode;
    error?: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className={className}>
            <label
                htmlFor={htmlFor}
                className="text-[11px] font-semibold text-[#35483e]"
            >
                {label}
                {required && <span className="ml-0.5 text-red-500">*</span>}
            </label>
            {children}
            {error ? (
                <p
                    role="alert"
                    className="mt-1.5 flex items-start gap-1.5 text-[10.5px] leading-relaxed font-semibold text-red-600"
                >
                    <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                    {error}
                </p>
            ) : hint ? (
                <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#8b9b92]">
                    {hint}
                </p>
            ) : null}
        </div>
    );
}

function SelectInput({
    id,
    value,
    onChange,
    disabled = false,
    hasError = false,
    children,
}: {
    id: string;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    hasError?: boolean;
    children: ReactNode;
}) {
    return (
        <div className="relative mt-1.5">
            <select
                id={id}
                value={value}
                disabled={disabled}
                aria-invalid={hasError}
                onChange={(event) => onChange(event.target.value)}
                className={`${inputClass(hasError)} h-11 w-full cursor-pointer appearance-none pr-9 disabled:cursor-not-allowed disabled:opacity-70`}
            >
                {children}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-[#6d7f75]" />
        </div>
    );
}

function ConflictReportPanel({
    report,
    onApplyDate,
}: {
    report: ProjectConflictReport;
    onApplyDate: (start: string, end: string) => void;
}) {
    const conflictCount = report.conflicts.length;
    const panelRef = useRef<HTMLElement>(null);

    // Tombol simpan ada di ujung bawah form, sedangkan laporan di atasnya.
    useEffect(() => {
        panelRef.current?.scrollIntoView({ block: 'start' });
        panelRef.current?.focus({ preventScroll: true });
    }, [report]);

    return (
        <section
            ref={panelRef}
            tabIndex={-1}
            aria-live="polite"
            className="dashboard-surface scroll-mt-4 overflow-hidden focus:outline-none"
        >
            <div className="relative p-5 sm:p-6">
                <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${
                        conflictCount > 0
                            ? 'from-red-400 via-amber-300 to-[#1bab65]'
                            : 'from-[#ccdc41] to-[#1bab65]'
                    }`}
                />
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-3">
                        <span
                            className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${
                                conflictCount > 0
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-[#e8f5ec] text-[#0f7a45]'
                            }`}
                        >
                            {conflictCount > 0 ? (
                                <AlertTriangle className="size-5" />
                            ) : (
                                <CheckCircle2 className="size-5" />
                            )}
                        </span>
                        <div>
                            <p className="dashboard-kicker">
                                Hasil cek konflik otomatis
                            </p>
                            <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                {conflictCount > 0
                                    ? `Ditemukan ${conflictCount} potensi konflik`
                                    : 'Tidak ada konflik terdeteksi'}
                            </h2>
                            <p className="mt-1 max-w-2xl text-[11.5px] leading-relaxed text-[#6d7f75]">
                                {report.mode === 'create'
                                    ? 'Proyek baru tersimpan.'
                                    : 'Perubahan proyek tersimpan.'}{' '}
                                Detektor membandingkan koridor dan jadwal Anda
                                terhadap seluruh proyek lain.
                            </p>
                        </div>
                    </div>
                    <Link
                        href={`/proyek/${report.savedProjectId}`}
                        className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-full border border-[#dfe8da] bg-white px-3.5 text-[11px] font-bold text-[#35483e] transition-colors hover:bg-[#f5f8f0]"
                    >
                        Lihat proyek
                        <ArrowUpRight className="size-3.5" />
                    </Link>
                </div>

                {conflictCount > 0 && (
                    <div className="mt-4 grid gap-2.5 lg:grid-cols-2">
                        {report.conflicts.map((conflict) => {
                            const meta = CONFLICT_STYLE[conflict.tipe];

                            return (
                                <article
                                    key={conflict.id}
                                    className={`rounded-[20px] border bg-white p-3.5 shadow-[0_16px_34px_-30px_rgba(16,45,37,0.45)] ${meta.border}`}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span
                                                    className="size-2 rounded-full"
                                                    style={{
                                                        backgroundColor:
                                                            meta.color,
                                                    }}
                                                />
                                                <p className="text-xs font-bold text-[#12261f]">
                                                    {conflict.tipeLabel}
                                                </p>
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold ${meta.soft}`}
                                                >
                                                    {meta.label}
                                                </span>
                                            </div>
                                            <p className="mt-1.5 text-[11px] font-semibold text-[#35483e]">
                                                {labelInstansi(
                                                    conflict.instansiA,
                                                )}{' '}
                                                ×{' '}
                                                {labelInstansi(
                                                    conflict.instansiB,
                                                )}
                                            </p>
                                            <p className="mt-0.5 text-[10.5px] text-[#6d7f75]">
                                                {conflict.ruasJalan}
                                            </p>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-[#f1f6ea] px-2.5 py-1 text-[10px] font-bold text-[#35483e] tabular-nums">
                                            {conflict.jarakM} m
                                        </span>
                                    </div>
                                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#eef3e8] pt-2.5">
                                        <span className="text-[10.5px] font-semibold text-[#6d7f75]">
                                            {conflict.ringkasanWaktu}
                                        </span>
                                        <Link
                                            href={`/konflik/${conflict.id}`}
                                            className="inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-bold text-[#0f7a45] hover:text-[#1bab65]"
                                        >
                                            Lihat peringatan
                                            <ArrowUpRight className="size-3" />
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}

                {report.resolvedConflictIds.length > 0 && (
                    <p className="mt-3 flex items-start gap-2 rounded-2xl bg-[#e8f5ec] px-3.5 py-2.5 text-[11px] leading-relaxed font-semibold text-[#0f7a45]">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
                        {report.resolvedConflictIds.length} konflik sebelumnya
                        tidak lagi terdeteksi dan ditandai Terselesaikan.
                    </p>
                )}

                <div className="mt-4 rounded-[22px] bg-[#f7f9f3] p-4">
                    <div className="flex items-start gap-2.5">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-[#e8f5ec] text-[#0f7a45]">
                            <Sparkles className="size-4" />
                        </span>
                        <div>
                            <p className="text-xs font-bold text-[#12261f]">
                                Saran tanggal aman
                            </p>
                            <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#6d7f75]">
                                Durasi dan koridor tetap; tanggal mulai diuji
                                mulai hari ini hingga 180 hari ke depan.
                            </p>
                        </div>
                    </div>

                    {report.suggestions.length > 0 ? (
                        <div className="mt-3 grid gap-2.5 md:grid-cols-2">
                            {report.suggestions.map((suggestion) => (
                                <div
                                    key={`${suggestion.label}-${suggestion.tanggalMulai}`}
                                    className="rounded-[18px] border border-[#e1eadb] bg-white p-3.5"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-[11px] font-bold text-[#12261f]">
                                            {suggestion.label}
                                        </p>
                                        <CalendarRange className="size-3.5 text-[#0f7a45]" />
                                    </div>
                                    <p className="mt-1 text-sm font-extrabold tracking-[-0.02em] text-[#12261f]">
                                        {formatDateRange(
                                            suggestion.tanggalMulai,
                                            suggestion.tanggalSelesai,
                                        )}
                                    </p>
                                    <p className="mt-1 text-[10.5px] leading-relaxed text-[#6d7f75]">
                                        {suggestion.catatan}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onApplyDate(
                                                suggestion.tanggalMulai,
                                                suggestion.tanggalSelesai,
                                            )
                                        }
                                        className="mt-2.5 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#0e251e] px-3 text-[10.5px] font-bold text-white transition-colors hover:bg-[#1b3d32]"
                                    >
                                        <CalendarCheck2 className="size-3.5" />
                                        Pakai tanggal ini
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="mt-3 rounded-2xl bg-white px-3.5 py-2.5 text-[11px] leading-relaxed font-medium text-[#6d7f75]">
                            {report.statusPelaksanaan === 'SEDANG_BERJALAN'
                                ? 'Proyek sedang berjalan. Saran penggeseran jadwal berlaku untuk proyek lain yang berdekatan.'
                                : 'Belum ada tanggal aman dalam 180 hari ke depan.'}
                        </p>
                    )}
                </div>
            </div>
        </section>
    );
}

export default function ProjectForm({
    mode,
    roleLabel,
    instansi,
    instansiLocked,
    initial,
    instansiOptions,
    jenisOptions,
    dampakOptions,
    kelurahanGroups,
    roadSuggestions,
    roadKelurahanSuggestions,
    zonaTerpakai,
    today,
    conflictReport,
}: ProjectFormProps) {
    const isEdit = mode === 'edit';
    const { data, setData, post, put, processing, errors } =
        useForm<ProjectFormData>({
            nama: initial.nama,
            instansi: initial.instansi,
            jenisPekerjaan: initial.jenisPekerjaan,
            ruasJalan: initial.ruasJalan,
            kelurahan: initial.kelurahan,
            picNama: initial.picNama,
            picKontak: initial.picKontak,
            tanggalMulai: initial.tanggalMulai,
            tanggalSelesai: initial.tanggalSelesai,
            dampakAkses: initial.dampakAkses,
            dampakKeterangan: initial.dampakKeterangan ?? '',
            koridor: initial.koridor,
        });

    const [activeKecamatan, setActiveKecamatan] = useState<string>(() => {
        const fromSelected = kelurahanGroups.find((group) =>
            group.kelurahan.some((name) => initial.kelurahan.includes(name)),
        );

        return fromSelected?.kecamatan ?? kelurahanGroups[0]?.kecamatan ?? '';
    });
    const [localError, setLocalError] = useState<string | null>(null);

    const activeGroup =
        kelurahanGroups.find((group) => group.kecamatan === activeKecamatan) ??
        kelurahanGroups[0];

    const suggestedKelurahan = useMemo(
        () => roadKelurahanSuggestions[data.ruasJalan] ?? [],
        [data.ruasJalan, roadKelurahanSuggestions],
    );

    const filteredRoadSuggestions = useMemo(() => {
        const query = data.ruasJalan.trim().toLowerCase();

        return roadSuggestions
            .filter(
                (road) => query === '' || road.toLowerCase().includes(query),
            )
            .slice(0, 6);
    }, [data.ruasJalan, roadSuggestions]);

    const dateRangeError =
        data.tanggalMulai &&
        data.tanggalSelesai &&
        data.tanggalSelesai < data.tanggalMulai
            ? 'Tanggal selesai tidak boleh sebelum tanggal mulai.'
            : null;

    const hasFieldErrors = Object.keys(errors).length > 0;

    const updateData = (patch: Partial<ProjectFormData>) => {
        setLocalError(null);
        setData({ ...data, ...patch });
    };

    const toggleKelurahan = (name: string) => {
        const next = data.kelurahan.includes(name)
            ? data.kelurahan.filter((item) => item !== name)
            : [...data.kelurahan, name];
        updateData({ kelurahan: next });
    };

    const chooseKecamatan = (kecamatan: string) => {
        setActiveKecamatan(kecamatan);
    };

    const selectRoad = (road: string) => {
        const suggestions = roadKelurahanSuggestions[road] ?? [];
        const merged = Array.from(new Set([...data.kelurahan, ...suggestions]));
        const group = kelurahanGroups.find((item) =>
            item.kelurahan.includes(suggestions[0] ?? ''),
        );

        if (group) {
            setActiveKecamatan(group.kecamatan);
        }

        updateData({ ruasJalan: road, kelurahan: merged });
    };

    const applyRoadSuggestions = () => {
        if (suggestedKelurahan.length === 0) {
            return;
        }

        const merged = Array.from(
            new Set([...data.kelurahan, ...suggestedKelurahan]),
        );
        const group = kelurahanGroups.find((item) =>
            item.kelurahan.includes(suggestedKelurahan[0]),
        );

        if (group) {
            setActiveKecamatan(group.kecamatan);
        }

        updateData({ kelurahan: merged });
    };

    const applySafeDate = (start: string, end: string) => {
        setLocalError(null);
        setData((current) => ({
            ...current,
            tanggalMulai: start,
            tanggalSelesai: end,
        }));
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (dateRangeError) {
            setLocalError(dateRangeError);
            return;
        }

        setLocalError(null);

        if (isEdit && initial.id) {
            put(`/proyek/${initial.id}`, { preserveScroll: true });
            return;
        }

        post('/proyek', { preserveScroll: true });
    };

    const backHref = isEdit && initial.id ? `/proyek/${initial.id}` : '/proyek';
    const allSuggestionsSelected =
        suggestedKelurahan.length > 0 &&
        suggestedKelurahan.every((name) => data.kelurahan.includes(name));

    return (
        <>
            <Head
                title={`${isEdit ? 'Edit proyek' : 'Tambah rencana proyek'} - SIPAKAINGE`}
            />
            <div className="dashboard-canvas relative isolate flex flex-1 flex-col overflow-hidden">
                <div className="relative mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-5 px-4 py-5 pb-16 sm:px-8 sm:py-7">
                    <header className="relative isolate overflow-hidden rounded-[34px] bg-[#0e251e] px-6 py-6 text-white shadow-[0_36px_90px_-48px_rgba(14,37,30,0.85)] sm:px-9 sm:py-8">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ccdc41] via-[#7bd065] to-[#1bab65]"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-32 right-[-8%] h-96 w-96 rounded-full bg-gradient-to-br from-[#ccdc41] to-[#1bab65] opacity-20 blur-3xl"
                        />
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 640 320"
                            className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[54%] opacity-35 lg:block"
                        >
                            <path
                                d="M 50 292 C 190 236, 300 190, 470 136 S 590 86, 630 44"
                                fill="none"
                                stroke="#ccdc41"
                                strokeWidth="1.5"
                                strokeDasharray="5 7"
                            />
                            <circle
                                cx="470"
                                cy="136"
                                r="46"
                                fill="none"
                                stroke="#ccdc41"
                                strokeOpacity="0.3"
                            />
                            <circle
                                cx="470"
                                cy="136"
                                r="78"
                                fill="none"
                                stroke="#1bab65"
                                strokeOpacity="0.35"
                            />
                            <circle cx="470" cy="136" r="5" fill="#ccdc41" />
                        </svg>

                        <div className="relative z-10">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <Link
                                    href={backHref}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11.5px] font-semibold text-white/80 backdrop-blur transition-colors hover:bg-white/[0.12] hover:text-white"
                                >
                                    <ArrowLeft className="size-3.5" />
                                    {isEdit
                                        ? 'Kembali ke detail proyek'
                                        : 'Rencana proyek'}
                                </Link>
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] font-semibold text-white/70 backdrop-blur">
                                    Mode {isEdit ? 'edit' : 'tambah'} • Data
                                    simulasi
                                </span>
                            </div>

                            <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-end">
                                <div className="max-w-2xl">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-white/80 backdrop-blur">
                                            <Building2 className="size-3.5 text-[#ccdc41]" />
                                            {isEdit && initial.id
                                                ? `Kode ${initial.id}`
                                                : 'Rencana proyek baru'}
                                        </span>
                                        <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-white/80 backdrop-blur">
                                            {roleLabel}
                                        </span>
                                    </div>
                                    <RevealTitle
                                        as="h1"
                                        className="mt-4 text-[32px] leading-[1.04] font-extrabold tracking-[-0.04em] text-balance sm:text-[42px]"
                                    >
                                        {isEdit
                                            ? 'Edit proyek'
                                            : 'Tambah rencana proyek'}
                                    </RevealTitle>
                                    <p className="mt-3 text-sm leading-relaxed text-white/65">
                                        {isEdit
                                            ? 'Perbarui informasi, jadwal, atau koridor pekerjaan. Sistem akan memeriksa ulang potensi konflik setelah disimpan.'
                                            : 'Catat rencana pekerjaan baru, gambar koridor di peta, lalu simpan untuk memeriksa potensi konflik secara otomatis.'}
                                    </p>
                                </div>

                                <div className="rounded-[24px] border border-white/10 bg-white/[0.06] p-4 backdrop-blur">
                                    <p className="text-[10.5px] font-semibold text-white/50">
                                        Akun Anda
                                    </p>
                                    <p className="mt-1 text-sm font-bold text-white">
                                        {roleLabel}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-white/65">
                                        {instansi
                                            ? (instansiOptions[instansi] ??
                                              instansi)
                                            : 'Semua instansi'}
                                    </p>
                                    <p className="mt-3 border-t border-white/10 pt-3 text-[10.5px] leading-relaxed text-white/60">
                                        {instansiLocked
                                            ? 'Instansi terkunci sesuai akun Anda. Hubungi Admin Pemkot untuk perubahan lintas instansi.'
                                            : 'Sebagai Admin Pemkot, Anda dapat memilih instansi untuk proyek ini.'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </header>

                    {conflictReport && (
                        <ConflictReportPanel
                            report={conflictReport}
                            onApplyDate={applySafeDate}
                        />
                    )}

                    <form
                        noValidate
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-5"
                    >
                        <section className="dashboard-surface p-5 sm:p-6">
                            <div className="flex items-start gap-3">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#f1f6ea] text-[#0f7a45]">
                                    <FileText className="size-5" />
                                </span>
                                <div>
                                    <p className="dashboard-kicker">
                                        Langkah 1 dari 2
                                    </p>
                                    <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                        Informasi pekerjaan
                                    </h2>
                                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#6d7f75]">
                                        Data utama rencana proyek. Status izin
                                        tidak diubah dari form ini.
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                <Field
                                    label="Nama proyek"
                                    htmlFor="nama"
                                    required
                                    error={errors.nama}
                                    className="sm:col-span-2"
                                >
                                    <input
                                        id="nama"
                                        type="text"
                                        value={data.nama}
                                        maxLength={120}
                                        autoComplete="off"
                                        aria-invalid={Boolean(errors.nama)}
                                        onChange={(event) =>
                                            updateData({
                                                nama: event.target.value,
                                            })
                                        }
                                        placeholder="Contoh: Peremajaan pipa air Jl. Aroepala"
                                        className={`mt-1.5 ${inputClass(Boolean(errors.nama))}`}
                                    />
                                </Field>

                                <Field
                                    label="Instansi pelaksana"
                                    htmlFor="instansi"
                                    required
                                    error={errors.instansi}
                                    hint={
                                        instansiLocked
                                            ? 'Terkunci sesuai akun Anda.'
                                            : 'Admin dapat memilih instansi mana pun.'
                                    }
                                >
                                    <SelectInput
                                        id="instansi"
                                        value={data.instansi}
                                        disabled={instansiLocked}
                                        hasError={Boolean(errors.instansi)}
                                        onChange={(value) =>
                                            updateData({ instansi: value })
                                        }
                                    >
                                        {Object.entries(instansiOptions).map(
                                            ([value, label]) => (
                                                <option
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </option>
                                            ),
                                        )}
                                    </SelectInput>
                                </Field>

                                <Field
                                    label="Jenis pekerjaan"
                                    htmlFor="jenisPekerjaan"
                                    required
                                    error={errors.jenisPekerjaan}
                                >
                                    <SelectInput
                                        id="jenisPekerjaan"
                                        value={data.jenisPekerjaan}
                                        hasError={Boolean(
                                            errors.jenisPekerjaan,
                                        )}
                                        onChange={(value) =>
                                            updateData({
                                                jenisPekerjaan: value,
                                            })
                                        }
                                    >
                                        {Object.entries(jenisOptions).map(
                                            ([value, label]) => (
                                                <option
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </option>
                                            ),
                                        )}
                                    </SelectInput>
                                </Field>

                                <Field
                                    label="Ruas jalan"
                                    htmlFor="ruasJalan"
                                    required
                                    error={errors.ruasJalan}
                                    className="sm:col-span-2"
                                >
                                    <div className="relative mt-1.5">
                                        <MapPin className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#6d7f75]" />
                                        <input
                                            id="ruasJalan"
                                            type="text"
                                            value={data.ruasJalan}
                                            maxLength={160}
                                            list="road-suggestions"
                                            autoComplete="off"
                                            aria-invalid={Boolean(
                                                errors.ruasJalan,
                                            )}
                                            onChange={(event) => {
                                                const value =
                                                    event.target.value;
                                                const group =
                                                    kelurahanGroups.find(
                                                        (item) =>
                                                            item.kelurahan.includes(
                                                                roadKelurahanSuggestions[
                                                                    value
                                                                ]?.[0] ?? '',
                                                            ),
                                                    );
                                                if (group) {
                                                    setActiveKecamatan(
                                                        group.kecamatan,
                                                    );
                                                }
                                                updateData({
                                                    ruasJalan: value,
                                                });
                                            }}
                                            placeholder="Ketik atau pilih ruas jalan dari saran"
                                            className={`${inputClass(Boolean(errors.ruasJalan))} pl-10`}
                                        />
                                    </div>
                                    <datalist id="road-suggestions">
                                        {roadSuggestions.map((road) => (
                                            <option key={road} value={road} />
                                        ))}
                                    </datalist>
                                    {filteredRoadSuggestions.length > 0 && (
                                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                            <span className="text-[10.5px] font-semibold text-[#6d7f75]">
                                                Saran ruas:
                                            </span>
                                            {filteredRoadSuggestions.map(
                                                (road) => (
                                                    <button
                                                        key={road}
                                                        type="button"
                                                        onClick={() =>
                                                            selectRoad(road)
                                                        }
                                                        className="cursor-pointer rounded-full border border-[#e1eadb] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#35483e] transition-colors hover:border-[#1bab65] hover:text-[#0f7a45]"
                                                    >
                                                        {road}
                                                    </button>
                                                ),
                                            )}
                                        </div>
                                    )}
                                </Field>

                                <Field
                                    label="Nama PIC lapangan"
                                    htmlFor="picNama"
                                    required
                                    error={errors.picNama}
                                >
                                    <div className="relative mt-1.5">
                                        <UserRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#6d7f75]" />
                                        <input
                                            id="picNama"
                                            type="text"
                                            value={data.picNama}
                                            maxLength={100}
                                            aria-invalid={Boolean(
                                                errors.picNama,
                                            )}
                                            onChange={(event) =>
                                                updateData({
                                                    picNama: event.target.value,
                                                })
                                            }
                                            placeholder="Nama penanggung jawab"
                                            className={`${inputClass(Boolean(errors.picNama))} pl-10`}
                                        />
                                    </div>
                                </Field>

                                <Field
                                    label="Kontak PIC"
                                    htmlFor="picKontak"
                                    required
                                    error={errors.picKontak}
                                    hint="Tidak dipublikasikan di portal warga."
                                >
                                    <input
                                        id="picKontak"
                                        type="text"
                                        value={data.picKontak}
                                        maxLength={30}
                                        aria-invalid={Boolean(errors.picKontak)}
                                        onChange={(event) =>
                                            updateData({
                                                picKontak: event.target.value,
                                            })
                                        }
                                        placeholder="0812-xxxx-xxxx"
                                        className={`mt-1.5 ${inputClass(Boolean(errors.picKontak))}`}
                                    />
                                </Field>

                                <Field
                                    label="Tanggal mulai"
                                    htmlFor="tanggalMulai"
                                    required
                                    error={errors.tanggalMulai}
                                    hint={`Hari ini: ${formatDateId(today)} WITA`}
                                >
                                    <div className="relative mt-1.5">
                                        <CalendarRange className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#6d7f75]" />
                                        <input
                                            id="tanggalMulai"
                                            type="date"
                                            value={data.tanggalMulai}
                                            aria-invalid={Boolean(
                                                errors.tanggalMulai,
                                            )}
                                            onChange={(event) =>
                                                updateData({
                                                    tanggalMulai:
                                                        event.target.value,
                                                })
                                            }
                                            className={`${inputClass(Boolean(errors.tanggalMulai))} pl-10`}
                                        />
                                    </div>
                                </Field>

                                <Field
                                    label="Tanggal selesai"
                                    htmlFor="tanggalSelesai"
                                    required
                                    error={
                                        localError ??
                                        errors.tanggalSelesai ??
                                        dateRangeError ??
                                        undefined
                                    }
                                    hint="Harus sama dengan atau setelah tanggal mulai."
                                >
                                    <input
                                        id="tanggalSelesai"
                                        type="date"
                                        value={data.tanggalSelesai}
                                        min={data.tanggalMulai || undefined}
                                        aria-invalid={Boolean(
                                            errors.tanggalSelesai ||
                                            dateRangeError,
                                        )}
                                        onChange={(event) =>
                                            updateData({
                                                tanggalSelesai:
                                                    event.target.value,
                                            })
                                        }
                                        className={`mt-1.5 ${inputClass(Boolean(errors.tanggalSelesai || dateRangeError))}`}
                                    />
                                </Field>

                                <Field
                                    label="Dampak akses"
                                    htmlFor="dampakAkses"
                                    required
                                    error={errors.dampakAkses}
                                >
                                    <SelectInput
                                        id="dampakAkses"
                                        value={data.dampakAkses}
                                        hasError={Boolean(errors.dampakAkses)}
                                        onChange={(value) =>
                                            updateData({
                                                dampakAkses: value,
                                            })
                                        }
                                    >
                                        {Object.entries(dampakOptions).map(
                                            ([value, label]) => (
                                                <option
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </option>
                                            ),
                                        )}
                                    </SelectInput>
                                </Field>

                                <Field
                                    label="Keterangan dampak"
                                    htmlFor="dampakKeterangan"
                                    error={errors.dampakKeterangan}
                                    hint="Opsional, maksimal 140 karakter. Tampil di portal publik."
                                    className="sm:col-span-2"
                                >
                                    <textarea
                                        id="dampakKeterangan"
                                        value={data.dampakKeterangan}
                                        rows={2}
                                        maxLength={140}
                                        aria-invalid={Boolean(
                                            errors.dampakKeterangan,
                                        )}
                                        onChange={(event) =>
                                            updateData({
                                                dampakKeterangan:
                                                    event.target.value.slice(
                                                        0,
                                                        140,
                                                    ),
                                            })
                                        }
                                        placeholder="Contoh: Satu lajur ditutup, arus dialihkan ke jalur sebelah."
                                        className={`mt-1.5 resize-none py-2.5 leading-relaxed ${inputClass(Boolean(errors.dampakKeterangan))} h-auto`}
                                    />
                                    <div className="mt-1 flex justify-end">
                                        <span className="text-[10px] font-semibold text-[#8b9b92] tabular-nums">
                                            {data.dampakKeterangan.length}/140
                                        </span>
                                    </div>
                                </Field>
                            </div>

                            <div className="mt-4 rounded-[22px] border border-[#e4ece0] bg-[#fbfcf8] p-4">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[11px] font-semibold text-[#35483e]">
                                            Kelurahan terdampak
                                            <span className="ml-0.5 text-red-500">
                                                *
                                            </span>
                                        </p>
                                        <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#8b9b92]">
                                            Pilih Kecamatan lalu kelurahan yang
                                            dilewati koridor. Minimal 1
                                            kelurahan.
                                        </p>
                                    </div>
                                    <span
                                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10.5px] font-bold ${
                                            data.kelurahan.length > 0
                                                ? 'bg-[#e8f5ec] text-[#0f7a45]'
                                                : 'bg-amber-50 text-amber-700'
                                        }`}
                                    >
                                        {data.kelurahan.length} dipilih
                                    </span>
                                </div>

                                {suggestedKelurahan.length > 0 && (
                                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-[#dbe8d4] bg-[#f1f8ec] px-3 py-2.5">
                                        <Sparkles className="size-3.5 shrink-0 text-[#0f7a45]" />
                                        <span className="text-[10.5px] font-semibold text-[#35483e]">
                                            Saran otomatis dari ruas jalan:
                                        </span>
                                        {suggestedKelurahan.map((name) => (
                                            <button
                                                key={name}
                                                type="button"
                                                onClick={() =>
                                                    toggleKelurahan(name)
                                                }
                                                className={`cursor-pointer rounded-full border px-2.5 py-1 text-[10px] font-bold transition-colors ${
                                                    data.kelurahan.includes(
                                                        name,
                                                    )
                                                        ? 'border-[#1bab65] bg-white text-[#0f7a45]'
                                                        : 'border-transparent bg-white/80 text-[#35483e] hover:border-[#1bab65]'
                                                }`}
                                            >
                                                {data.kelurahan.includes(name)
                                                    ? `✓ ${name}`
                                                    : `+ ${name}`}
                                            </button>
                                        ))}
                                        {!allSuggestionsSelected && (
                                            <button
                                                type="button"
                                                onClick={applyRoadSuggestions}
                                                className="ml-auto cursor-pointer rounded-full bg-[#0e251e] px-3 py-1 text-[10px] font-bold text-white transition-colors hover:bg-[#1b3d32]"
                                            >
                                                Pakai saran
                                            </button>
                                        )}
                                    </div>
                                )}

                                {data.kelurahan.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-1.5">
                                        {data.kelurahan.map((name) => (
                                            <span
                                                key={name}
                                                className="inline-flex items-center gap-1 rounded-full bg-[#e8f5ec] py-1 pr-1 pl-2.5 text-[10.5px] font-bold text-[#0f7a45]"
                                            >
                                                {name}
                                                <button
                                                    type="button"
                                                    aria-label={`Hapus ${name}`}
                                                    onClick={() =>
                                                        toggleKelurahan(name)
                                                    }
                                                    className="flex size-4 cursor-pointer items-center justify-center rounded-full text-[#0f7a45] transition-colors hover:bg-[#cfe9d7]"
                                                >
                                                    <X className="size-3" />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}

                                <div className="mt-3 grid gap-3 md:grid-cols-[220px_minmax(0,1fr)]">
                                    <div>
                                        <label
                                            htmlFor="kecamatanPicker"
                                            className="text-[11px] font-semibold text-[#35483e]"
                                        >
                                            Kecamatan
                                        </label>
                                        <SelectInput
                                            id="kecamatanPicker"
                                            value={activeKecamatan}
                                            onChange={chooseKecamatan}
                                        >
                                            {kelurahanGroups.map((group) => (
                                                <option
                                                    key={group.kecamatan}
                                                    value={group.kecamatan}
                                                >
                                                    {group.kecamatan}
                                                </option>
                                            ))}
                                        </SelectInput>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-semibold text-[#35483e]">
                                            Kelurahan di {activeKecamatan}
                                        </p>
                                        <div
                                            data-lenis-prevent
                                            className="mt-1.5 grid max-h-44 gap-1.5 overflow-y-auto rounded-2xl border border-[#e4ece0] bg-white p-2 sm:grid-cols-2 lg:grid-cols-3"
                                        >
                                            {activeGroup?.kelurahan.map(
                                                (name) => {
                                                    const selected =
                                                        data.kelurahan.includes(
                                                            name,
                                                        );

                                                    return (
                                                        <button
                                                            key={name}
                                                            type="button"
                                                            aria-pressed={
                                                                selected
                                                            }
                                                            onClick={() =>
                                                                toggleKelurahan(
                                                                    name,
                                                                )
                                                            }
                                                            className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-semibold transition-colors ${
                                                                selected
                                                                    ? 'bg-[#e8f5ec] text-[#0f7a45]'
                                                                    : 'text-[#35483e] hover:bg-[#f5f8f0]'
                                                            }`}
                                                        >
                                                            {selected ? (
                                                                <CheckCircle2 className="size-3.5 shrink-0" />
                                                            ) : (
                                                                <span className="size-3.5 shrink-0 rounded-full border border-[#c8d5c2]" />
                                                            )}
                                                            {name}
                                                        </button>
                                                    );
                                                },
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {errors.kelurahan && (
                                    <p
                                        role="alert"
                                        className="mt-2 flex items-start gap-1.5 text-[10.5px] leading-relaxed font-semibold text-red-600"
                                    >
                                        <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                                        {errors.kelurahan}
                                    </p>
                                )}
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-[#f7f9f3] px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#6d7f75]">
                                        <LockKeyhole className="size-4" />
                                    </span>
                                    <div>
                                        <p className="text-[11px] font-bold text-[#12261f]">
                                            Status izin:{' '}
                                            {IZIN_LABEL[initial.statusIzin]}
                                        </p>
                                        <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#6d7f75]">
                                            Hanya Admin Pemkot yang dapat
                                            mengubah status izin melalui halaman
                                            detail proyek.
                                        </p>
                                    </div>
                                </div>
                                {isEdit && (
                                    <span className="inline-flex items-center rounded-full bg-white px-3 py-1.5 text-[10.5px] font-bold text-[#35483e]">
                                        Tahap:{' '}
                                        {
                                            PELAKSANAAN_LABEL[
                                                initial.statusPelaksanaan
                                            ]
                                        }{' '}
                                        • {initial.progres}%
                                    </span>
                                )}
                            </div>
                        </section>

                        <section className="dashboard-surface p-5 sm:p-6">
                            <div className="flex items-start gap-3">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#f1f6ea] text-[#0f7a45]">
                                    <MapPin className="size-5" />
                                </span>
                                <div>
                                    <p className="dashboard-kicker">
                                        Langkah 2 dari 2
                                    </p>
                                    <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                                        Tentukan koridor pekerjaan
                                    </h2>
                                    <p className="mt-1 max-w-3xl text-[11.5px] leading-relaxed text-[#6d7f75]">
                                        Klik peta top-down untuk menambah titik
                                        koridor. Minimal 1 titik (proyek titik,
                                        disarankan 2 titik atau lebih untuk
                                        garis koridor), maksimal 30 titik.
                                        Panjang koridor dihitung otomatis.
                                    </p>
                                </div>
                            </div>

                            <div className="mt-4">
                                <CorridorPicker
                                    points={data.koridor}
                                    onChange={(points) =>
                                        updateData({ koridor: points })
                                    }
                                    roadName={data.ruasJalan}
                                    zones={zonaTerpakai}
                                    disabled={processing}
                                />
                            </div>

                            {(errors.koridor ?? localError) && (
                                <p
                                    role="alert"
                                    className="mt-2 flex items-start gap-1.5 rounded-2xl bg-red-50 px-3.5 py-2.5 text-[10.5px] leading-relaxed font-semibold text-red-700"
                                >
                                    <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                                    {errors.koridor ?? localError}
                                </p>
                            )}
                        </section>

                        <section className="dashboard-surface p-5 sm:p-6">
                            {(localError || hasFieldErrors) && (
                                <p
                                    role="alert"
                                    className="mb-4 flex items-start gap-2 rounded-2xl bg-red-50 px-3.5 py-2.5 text-[11px] leading-relaxed font-semibold text-red-700"
                                >
                                    <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                                    {localError ??
                                        'Periksa kembali isian yang ditandai sebelum menyimpan.'}
                                </p>
                            )}

                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-start gap-3">
                                    <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#e8f5ec] text-[#0f7a45]">
                                        <Wrench className="size-5" />
                                    </span>
                                    <div>
                                        <h2 className="text-sm font-bold tracking-[-0.01em] text-[#12261f]">
                                            Simpan & cek konflik
                                        </h2>
                                        <p className="mt-0.5 max-w-xl text-[11px] leading-relaxed text-[#6d7f75]">
                                            Server memvalidasi isian,
                                            menjalankan detektor konflik
                                            terhadap semua proyek lain, lalu
                                            menampilkan saran tanggal aman.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Link
                                        href={backHref}
                                        className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full border border-[#dfe8da] bg-white px-4 text-xs font-bold text-[#35483e] transition-colors hover:bg-[#f5f8f0]"
                                    >
                                        Batal
                                    </Link>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        aria-busy={processing}
                                        className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ccdc41] to-[#1bab65] px-5 text-xs font-extrabold text-[#0e251e] shadow-[0_16px_34px_-22px_rgba(27,171,101,0.9)] transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-65"
                                    >
                                        {processing ? (
                                            <>
                                                <span
                                                    aria-hidden="true"
                                                    className="skeleton-shimmer h-3.5 w-36 rounded-full"
                                                />
                                                <span className="sr-only">
                                                    Memeriksa konflik…
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <Save className="size-4" />
                                                Simpan &amp; cek konflik
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </section>
                    </form>
                </div>
            </div>
        </>
    );
}
