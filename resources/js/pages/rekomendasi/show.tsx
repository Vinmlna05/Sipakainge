import {
    Head,
    Link,
    router,
    useForm,
    usePage,
    usePoll,
} from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    Bell,
    CalendarClock,
    CheckCircle2,
    ClipboardCheck,
    Clock3,
    FileCheck2,
    History,
    ListChecks,
    MessageCircleQuestion,
    ShieldCheck,
    Sparkles,
    Target,
    TriangleAlert,
    Users,
    Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { labelInstansi } from '@/lib/instansi';
import { JEDA_POLLING } from '@/lib/polling';
import type { FormEvent, ReactNode } from 'react';
import RevealTitle from '@/components/reveal-title';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type {
    CoordinationReviewItem,
    PerspectivePayload,
    RecommendationPayload,
    RekomendasiProps,
} from '@/types/sipakainge';

const TECHNICAL_OPTIONS = [
    { value: 'MENDUKUNG', label: 'Mendukung' },
    {
        value: 'MENDUKUNG_DENGAN_SYARAT',
        label: 'Mendukung dengan syarat',
    },
    { value: 'KEBERATAN', label: 'Keberatan' },
];

const TECHNICAL_LABEL: Record<string, string> = {
    MENDUKUNG: 'Mendukung',
    MENDUKUNG_DENGAN_SYARAT: 'Mendukung dengan syarat',
    KEBERATAN: 'Keberatan',
};

const CHECKLISTS: Record<string, string[]> = {
    PDAM: [
        'Pemberitahuan ke pelanggan terdampak',
        'Rencana pengalihan pasokan sementara',
        'Rencana pemulihan permukaan jalan',
    ],
    PLN: [
        'Koordinasi keselamatan kerja',
        'Pemberitahuan gangguan terencana bila ada',
        'Rencana pemulihan permukaan jalan',
    ],
    ISP: [
        'Kesiapan izin',
        'Koordinasi jadwal dengan pelaksana galian',
        'Rencana pemulihan permukaan jalan',
    ],
};

const ASPECT_ICON: Record<string, typeof ShieldCheck> = {
    'Kesiapan izin': FileCheck2,
    'Kebutuhan teknis': Wrench,
    'Akses warga': Users,
    'Ketersediaan tim': Clock3,
};

const REKOMENDASI_MEMUAT: RecommendationPayload = {
    source: 'memuat',
    model: null,
    generatedAt: null,
    generatedLabel: '',
    badge: 'Sedang disusun',
    data: null,
    validasiAlgoritma: null,
    stale: false,
    error: null,
};

const SUDUT_PANDANG_MEMUAT: PerspectivePayload = {
    role: '',
    roleLabel: '',
    title: 'Sudut pandang instansi Anda',
    source: 'memuat',
    model: null,
    generatedAt: null,
    generatedLabel: '',
    badge: 'Sedang disusun',
    available: false,
    error: null,
    data: null,
};

const WARNA_SUMBER: Record<string, string> = {
    gemini: 'bg-[#e8f5ec] text-[#0f7a45]',
    demo: 'bg-[#f1f6ec] text-[#54685d]',
    memuat: 'bg-[#f1f6ec] text-[#54685d]',
    error: 'bg-red-50 text-red-700',
};

function MenungguGemini({ pesan, baris }: { pesan: string; baris: number }) {
    return (
        <div role="status" className="rounded-[22px] bg-[#f3f7ee] p-5">
            <p className="text-sm font-bold text-[#12261f]">{pesan}</p>
            <div
                aria-hidden="true"
                className="mt-4 space-y-3 motion-safe:animate-pulse"
            >
                {Array.from({ length: baris }, (_, i) => (
                    <div
                        key={i}
                        className="h-3.5 rounded-full bg-[#dce7d6]"
                        style={{ width: `${92 - (i % 3) * 14}%` }}
                    />
                ))}
            </div>
        </div>
    );
}

function parseIso(iso: string): Date {
    return new Date(`${iso}T12:00:00`);
}

function formatDateId(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(parseIso(iso));
}

function formatTimestamp(iso: string | null): string {
    if (!iso) {
        return '-';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return iso;
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

function ReviewStatusBadge({ review }: { review: CoordinationReviewItem }) {
    const tone =
        review.status === 'SEPAKAT'
            ? 'bg-[#e8f5ec] text-[#0f7a45]'
            : review.status === 'MINTA_PENYESUAIAN'
              ? 'bg-red-50 text-red-700'
              : 'bg-amber-50 text-amber-700';
    const Icon =
        review.status === 'SEPAKAT'
            ? CheckCircle2
            : review.status === 'MINTA_PENYESUAIAN'
              ? TriangleAlert
              : Clock3;

    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${tone}`}
        >
            <Icon className="size-3.5" />
            {review.statusLabel}
        </span>
    );
}

function ChecklistCard({
    roleLabel,
    items,
}: {
    roleLabel: string;
    items: string[];
}) {
    const [checked, setChecked] = useState<Record<string, boolean>>({});
    const done = items.filter((item) => checked[item]).length;

    return (
        <section className="rounded-[26px] border border-[#e5ebdf] bg-white p-5 shadow-[0_24px_60px_-44px_rgba(16,45,37,0.4)]">
            <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#eef6ea] text-[#0f7a45]">
                    <ListChecks className="size-5" />
                </span>
                <div>
                    <p className="text-[10px] font-bold tracking-[0.08em] text-[#7d8e84] uppercase">
                        Daftar periksa kesiapan
                    </p>
                    <h3 className="mt-0.5 text-sm font-extrabold text-[#12261f]">
                        Kesiapan {roleLabel}
                    </h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#6d7f75]">
                        Panduan internal sebelum memberi tanggapan. {done}/
                        {items.length} siap.
                    </p>
                </div>
            </div>
            <div className="mt-4 space-y-2">
                {items.map((item) => {
                    const isChecked = Boolean(checked[item]);
                    return (
                        <label
                            key={item}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border px-3 py-2.5 text-[11.5px] leading-snug font-semibold transition-colors ${
                                isChecked
                                    ? 'border-[#bfe0c5] bg-[#f1f9f3] text-[#0f7a45]'
                                    : 'border-transparent bg-[#f7f9f3] text-[#35483e]'
                            }`}
                        >
                            <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(event) =>
                                    setChecked((current) => ({
                                        ...current,
                                        [item]: event.target.checked,
                                    }))
                                }
                                className="mt-0.5 size-4 shrink-0 accent-[#0f7a45]"
                            />
                            <span>{item}</span>
                        </label>
                    );
                })}
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-[#7d8e84]">
                Templat panduan, bukan keputusan final. Tinjauan teknis dan
                kesepakatan tetap dicatat terpisah.
            </p>
        </section>
    );
}

function CoreOptionCard({
    option,
    selected,
    disabled,
    onSelect,
    eyebrow,
    title,
    description,
    children,
}: {
    option: 1 | 2;
    selected: boolean;
    disabled: boolean;
    onSelect: (option: 1 | 2) => void;
    eyebrow: string;
    title: string;
    description: string;
    children: ReactNode;
}) {
    return (
        <label
            className={`block rounded-[24px] border p-4 transition-all sm:p-5 ${
                selected
                    ? 'border-[#1bab65] bg-[#f6fbf7] shadow-[0_20px_44px_-34px_rgba(15,122,69,0.8)]'
                    : 'border-[#e8efe3] bg-[#fbfcf9]'
            } ${disabled ? 'opacity-70' : 'cursor-pointer'}`}
        >
            <input
                type="radio"
                name="rekomendasi-opsi"
                value={option}
                checked={selected}
                disabled={disabled}
                onChange={() => onSelect(option)}
                className="sr-only"
            />
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <span className="text-[10px] font-extrabold tracking-[0.1em] text-[#0f7a45] uppercase">
                        {eyebrow}
                    </span>
                    <h3 className="mt-1 text-base font-extrabold tracking-[-0.025em] text-[#12261f]">
                        {title}
                    </h3>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#566b61]">
                        {description}
                    </p>
                </div>
                <span
                    aria-hidden="true"
                    className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                        selected
                            ? 'border-[#0f7a45] bg-[#0f7a45]'
                            : 'border-[#c5d3c0] bg-white'
                    }`}
                >
                    {selected && (
                        <span className="size-1.5 rounded-full bg-white" />
                    )}
                </span>
            </div>
            <div className="mt-3.5">{children}</div>
            <span
                className={`mt-3 inline-flex items-center gap-1.5 text-[10.5px] font-bold ${
                    selected ? 'text-[#0f7a45]' : 'text-[#7d8e84]'
                }`}
            >
                {selected
                    ? `Opsi ${option} dipilih untuk pengajuan`
                    : `Pilih Opsi ${option}`}
            </span>
        </label>
    );
}

export default function RekomendasiShow({
    conflict,
    recommendation = REKOMENDASI_MEMUAT,
    perspective = SUDUT_PANDANG_MEMUAT,
    reviews,
    coordination,
    permissions,
    applyPreview,
    technicalReview,
    reviewsNotifications,
}: RekomendasiProps) {
    // Tanpa `recommendation` dan `perspective`: keduanya bisa memanggil Gemini.
    usePoll(
        JEDA_POLLING,
        {
            only: [
                'conflict',
                'coordination',
                'reviews',
                'permissions',
                'applyPreview',
                'technicalReview',
                'reviewsNotifications',
                'notifications',
            ],
        },
        { background: 'pause' },
    );

    const page = usePage<{ errors?: Record<string, string> }>();
    const pageErrors = page.props.errors ?? {};
    const [selectedOption, setSelectedOption] = useState<1 | 2>(
        coordination.option === 2 ? 2 : 1,
    );
    const [pendingAction, setPendingAction] = useState<string | null>(null);
    const [applyOpen, setApplyOpen] = useState(false);
    const [adjustOpen, setAdjustOpen] = useState(false);

    const adjustmentForm = useForm({ alasan: '' });
    const reviewForm = useForm<{ sikap: string; catatan: string }>({
        sikap: technicalReview?.sikap ?? 'MENDUKUNG',
        catatan: technicalReview?.catatan ?? '',
    });

    useEffect(() => {
        if (coordination.option === 1 || coordination.option === 2) {
            setSelectedOption(coordination.option);
        }
    }, [coordination.option]);

    useEffect(() => {
        reviewForm.setData({
            sikap: technicalReview?.sikap ?? 'MENDUKUNG',
            catatan: technicalReview?.catatan ?? '',
        });
        reviewForm.clearErrors();
    }, [conflict.id]);

    const core = recommendation.data;
    const coreReady = core !== null;
    const checklistItems = CHECKLISTS[permissions.actorRole] ?? [];
    const hasChecklist = checklistItems.length > 0;
    const selectedOptionAvailable =
        selectedOption === 1 ? Boolean(core?.opsi1) : Boolean(core?.opsi2);

    const postAction = (
        key: string,
        url: string,
        data: Record<string, string | number> = {},
        onDone?: () => void,
    ) => {
        if (pendingAction !== null) {
            return;
        }
        router.post(url, data, {
            preserveScroll: true,
            onStart: () => setPendingAction(key),
            onFinish: () => setPendingAction(null),
            onSuccess: () => onDone?.(),
        });
    };

    const submitHint = (() => {
        if (conflict.status === 'DISEPAKATI') {
            return 'Konflik sudah disepakati. Pengajuan baru tidak diperlukan.';
        }
        if (conflict.status === 'TERSELESAIKAN') {
            return 'Konflik sudah terselesaikan.';
        }
        if (coordination.active && !coordination.adjustmentPending) {
            return `Pengajuan Opsi ${coordination.option} oleh ${coordination.submittedByLabel} sedang menunggu tanggapan instansi lain.`;
        }
        if (coordination.adjustmentPending) {
            return 'Ada permintaan penyesuaian. Pilih opsi lalu ajukan ulang.';
        }
        if (!permissions.canSubmit) {
            return 'Aksi pengajuan tidak tersedia untuk peran atau status konflik ini.';
        }
        return `Opsi ${selectedOption} akan diajukan sebagai usulan koordinasi.`;
    })();

    const canClickSubmit =
        permissions.canSubmit && coreReady && selectedOptionAvailable;

    const handleSubmitAdjustment = (event: FormEvent) => {
        event.preventDefault();
        adjustmentForm.post(`/rekomendasi/${conflict.id}/minta-penyesuaian`, {
            preserveScroll: true,
            onStart: () => setPendingAction('adjust'),
            onFinish: () => setPendingAction(null),
            onSuccess: () => {
                setAdjustOpen(false);
                adjustmentForm.reset();
            },
        });
    };

    const handleSaveTechnical = (event: FormEvent) => {
        event.preventDefault();
        reviewForm.post(`/rekomendasi/${conflict.id}/tinjauan-teknis`, {
            preserveScroll: true,
            onStart: () => setPendingAction('technical'),
            onFinish: () => setPendingAction(null),
        });
    };

    const savedTechnicalStatus = technicalReview
        ? (TECHNICAL_LABEL[technicalReview.sikap] ?? technicalReview.sikap)
        : null;

    const validasi = recommendation.validasiAlgoritma;

    return (
        <>
            <Head
                title={`Rekomendasi koordinasi · ${conflict.instansiALabel} – ${conflict.instansiBLabel}`}
            />
            <div className="dashboard-canvas min-h-full">
                <div className="mx-auto flex w-full max-w-[1420px] flex-col gap-5 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href={`/konflik/${conflict.id}`}
                            className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-2 text-xs font-bold text-[#35483e] ring-1 ring-[#e4ece0] transition-colors hover:bg-white hover:text-[#0f7a45]"
                        >
                            <ArrowLeft className="size-3.5" />
                            Kembali ke detail konflik
                        </Link>
                        <Link
                            href="/rekomendasi"
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-[#566b61] transition-colors hover:text-[#0f7a45]"
                        >
                            Rekomendasi konflik lain
                            <ArrowUpRight className="size-3.5" />
                        </Link>
                    </div>

                    <section className="relative isolate overflow-hidden rounded-[32px] bg-[#0e251e] px-6 py-7 text-white shadow-[0_36px_90px_-48px_rgba(14,37,30,0.9)] sm:px-8 sm:py-9">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-28 right-[-6%] size-80 rounded-full bg-[#ccdc41] opacity-20 blur-3xl"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-36 left-1/4 size-80 rounded-full bg-[#1bab65] opacity-25 blur-3xl"
                        />
                        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                            <div className="max-w-3xl min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-white/75">
                                        <Sparkles className="size-3.5 text-[#ccdc41]" />
                                        Koordinasi lintas instansi
                                    </span>
                                    <span className="rounded-full bg-white/10 px-3 py-1 text-[10.5px] font-bold text-white/70">
                                        {permissions.actorRoleLabel}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10.5px] font-bold text-white/80">
                                        <span
                                            className={`size-1.5 rounded-full ${
                                                conflict.status === 'DISEPAKATI'
                                                    ? 'bg-[#1bab65]'
                                                    : conflict.status ===
                                                        'TERSELESAIKAN'
                                                      ? 'bg-slate-400'
                                                      : conflict.status ===
                                                          'DALAM_KOORDINASI'
                                                        ? 'bg-amber-400'
                                                        : 'bg-[#ccdc41]'
                                            }`}
                                        />
                                        {conflict.statusLabel}
                                    </span>
                                </div>
                                <RevealTitle
                                    as="h1"
                                    className="mt-4 text-[28px] leading-[1.06] font-extrabold tracking-[-0.045em] text-balance sm:text-[38px]"
                                >
                                    Rekomendasi koordinasi
                                </RevealTitle>
                                <div className="mt-3 rounded-[20px] border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur">
                                    <p className="text-[10px] font-bold tracking-[0.08em] text-white/45 uppercase">
                                        Konflik terpilih
                                    </p>
                                    <p className="mt-1 text-sm font-extrabold text-white sm:text-base">
                                        {conflict.instansiALabel}{' '}
                                        {conflict.projectA.id} –{' '}
                                        {conflict.instansiBLabel}{' '}
                                        {conflict.projectB.id} •{' '}
                                        {conflict.ruasJalan}
                                    </p>
                                    <p className="mt-1 text-[11.5px] leading-relaxed text-white/60">
                                        {conflict.rangeLabel} · jarak koridor{' '}
                                        {conflict.jarakM} m ·{' '}
                                        {conflict.ringkasanWaktu}
                                    </p>
                                </div>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white/85">
                                    <AlertTriangle className="size-4 text-[#ccdc41]" />
                                    {conflict.tingkatLabel}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        postAction(
                                            'regenerate',
                                            `/rekomendasi/${conflict.id}/buat-ulang`,
                                        )
                                    }
                                    disabled={
                                        !permissions.canRegenerate ||
                                        pendingAction !== null
                                    }
                                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#ccdc41] px-4 text-xs font-extrabold text-[#0e251e] transition-colors hover:bg-[#dce970] disabled:cursor-not-allowed disabled:opacity-55"
                                >
                                    <Sparkles className="size-4" />
                                    {pendingAction === 'regenerate'
                                        ? 'Menyusun ulang...'
                                        : 'Buat ulang rekomendasi'}
                                </button>
                            </div>
                        </div>
                    </section>

                    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
                        <main className="flex min-w-0 flex-col gap-5">
                            <section className="overflow-hidden rounded-[28px] border border-[#e5ebdf] bg-white shadow-[0_28px_70px_-48px_rgba(16,45,37,0.5)]">
                                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#edf2e8] px-5 py-5 sm:px-6">
                                    <div className="flex items-start gap-3">
                                        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#0e251e] text-[#ccdc41]">
                                            <Sparkles className="size-5" />
                                        </span>
                                        <div>
                                            <p className="text-[10px] font-bold tracking-[0.08em] text-[#7d8e84] uppercase">
                                                Usulan asisten Gemini
                                            </p>
                                            <h2 className="mt-0.5 text-xl font-extrabold tracking-[-0.03em] text-[#12261f]">
                                                Usulan koordinasi
                                            </h2>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-start gap-1.5 sm:items-end">
                                        <span
                                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10.5px] font-bold ${WARNA_SUMBER[recommendation.source]}`}
                                        >
                                            <Sparkles className="size-3.5" />
                                            {recommendation.badge}
                                        </span>
                                        {recommendation.model && (
                                            <span className="text-[10px] font-semibold text-[#7d8e84]">
                                                Model: {recommendation.model}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-4 px-5 py-5 sm:px-6">
                                    {recommendation.source === 'demo' && (
                                        <div className="flex items-start gap-2.5 rounded-[20px] border border-[#e3eadc] bg-[#f7f9f3] px-4 py-3 text-[11px] leading-relaxed text-[#566b61]">
                                            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#0f7a45]" />
                                            <p>
                                                <strong className="font-bold text-[#12261f]">
                                                    Pratinjau simulasi, bukan
                                                    keluaran Gemini.
                                                </strong>{' '}
                                                Kunci SumoPod belum
                                                dikonfigurasi di server. Opsi di
                                                bawah dihitung deterministik
                                                dari detektor konflik dan saran
                                                tanggal aman; label Gemini hanya
                                                muncul setelah panggilan nyata
                                                berhasil.
                                            </p>
                                        </div>
                                    )}

                                    {recommendation.stale && (
                                        <div className="flex items-start gap-2.5 rounded-[20px] bg-amber-50 px-4 py-3 text-[11px] leading-relaxed text-amber-800">
                                            <History className="mt-0.5 size-4 shrink-0" />
                                            <p>
                                                {recommendation.error ??
                                                    'Menampilkan rekomendasi tersimpan sebelumnya.'}
                                            </p>
                                        </div>
                                    )}

                                    {recommendation.source === 'memuat' ? (
                                        <MenungguGemini
                                            pesan="Gemini sedang menyusun usulan, biasanya 5 sampai 15 detik."
                                            baris={7}
                                        />
                                    ) : !coreReady ? (
                                        <div className="rounded-[22px] border border-red-100 bg-red-50/70 p-5">
                                            <div className="flex items-start gap-2.5">
                                                <TriangleAlert className="mt-0.5 size-5 shrink-0 text-red-600" />
                                                <div>
                                                    <h3 className="text-sm font-extrabold text-red-700">
                                                        Rekomendasi belum
                                                        tersedia
                                                    </h3>
                                                    <p className="mt-1 text-[11.5px] leading-relaxed text-red-700/80">
                                                        {recommendation.error ??
                                                            'Gemini belum dapat dihubungi. Coba buat ulang beberapa saat lagi.'}
                                                    </p>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            postAction(
                                                                'regenerate',
                                                                `/rekomendasi/${conflict.id}/buat-ulang`,
                                                            )
                                                        }
                                                        disabled={
                                                            pendingAction !==
                                                            null
                                                        }
                                                        className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0f7a45] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0c6639] disabled:opacity-55"
                                                    >
                                                        <Sparkles className="size-3.5" />
                                                        Coba buat ulang
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="rounded-[22px] bg-[#f3f7ee] px-4 py-3.5">
                                                <p className="text-[10px] font-bold tracking-[0.08em] text-[#7d8e84] uppercase">
                                                    Ringkasan
                                                </p>
                                                <p className="mt-1.5 text-[12.5px] leading-relaxed font-semibold text-[#223e33]">
                                                    {core.ringkasan}
                                                </p>
                                            </div>

                                            <div className="space-y-3">
                                                <CoreOptionCard
                                                    option={1}
                                                    selected={
                                                        selectedOption === 1
                                                    }
                                                    disabled={
                                                        !permissions.canSubmit
                                                    }
                                                    onSelect={setSelectedOption}
                                                    eyebrow="Opsi 1"
                                                    title={
                                                        core.opsi1.judul ||
                                                        'Koordinasi Dig Once'
                                                    }
                                                    description={
                                                        core.opsi1.uraian
                                                    }
                                                >
                                                    <div className="grid gap-3 sm:grid-cols-2">
                                                        <div className="rounded-[18px] bg-white p-3.5 ring-1 ring-[#e5ede0]">
                                                            <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-[0.04em] text-[#35483e] uppercase">
                                                                <ClipboardCheck className="size-3.5 text-[#0f7a45]" />
                                                                Langkah
                                                                koordinasi
                                                            </p>
                                                            <ol className="mt-2 space-y-2">
                                                                {core.opsi1.langkah.map(
                                                                    (
                                                                        step,
                                                                        index,
                                                                    ) => (
                                                                        <li
                                                                            key={`${step}-${index}`}
                                                                            className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#35483e]"
                                                                        >
                                                                            <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-[#e8f5ec] text-[9px] font-extrabold text-[#0f7a45]">
                                                                                {index +
                                                                                    1}
                                                                            </span>
                                                                            {
                                                                                step
                                                                            }
                                                                        </li>
                                                                    ),
                                                                )}
                                                            </ol>
                                                        </div>
                                                        <div className="rounded-[18px] bg-white p-3.5 ring-1 ring-[#e5ede0]">
                                                            <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-[0.04em] text-[#35483e] uppercase">
                                                                <ShieldCheck className="size-3.5 text-[#0f7a45]" />
                                                                Syarat
                                                            </p>
                                                            <ul className="mt-2 space-y-2">
                                                                {core.opsi1.syarat.map(
                                                                    (
                                                                        item,
                                                                        index,
                                                                    ) => (
                                                                        <li
                                                                            key={`${item}-${index}`}
                                                                            className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#35483e]"
                                                                        >
                                                                            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#1bab65]" />
                                                                            {
                                                                                item
                                                                            }
                                                                        </li>
                                                                    ),
                                                                )}
                                                            </ul>
                                                        </div>
                                                    </div>
                                                </CoreOptionCard>

                                                <CoreOptionCard
                                                    option={2}
                                                    selected={
                                                        selectedOption === 2
                                                    }
                                                    disabled={
                                                        !permissions.canSubmit
                                                    }
                                                    onSelect={setSelectedOption}
                                                    eyebrow="Opsi 2"
                                                    title={
                                                        core.opsi2.judul ||
                                                        'Penyesuaian jadwal'
                                                    }
                                                    description={
                                                        core.opsi2.uraian
                                                    }
                                                >
                                                    {core.opsi2.urutanKerja
                                                        .length === 0 ? (
                                                        <p className="rounded-[18px] bg-white px-3.5 py-3 text-[11.5px] leading-relaxed text-[#566b61] ring-1 ring-[#e5ede0]">
                                                            Tidak ada usulan
                                                            perubahan tanggal
                                                            proyek pada opsi
                                                            ini.
                                                        </p>
                                                    ) : (
                                                        <div className="space-y-2">
                                                            {core.opsi2.urutanKerja.map(
                                                                (item) => (
                                                                    <div
                                                                        key={`${item.instansi}-${item.mulai}-${item.selesai}`}
                                                                        className="flex flex-col gap-2 rounded-[18px] bg-white px-3.5 py-3 ring-1 ring-[#e5ede0] sm:flex-row sm:items-center sm:justify-between"
                                                                    >
                                                                        <div className="flex min-w-0 items-start gap-2.5">
                                                                            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-xl bg-[#f1f6ec] text-[#0f7a45]">
                                                                                <CalendarClock className="size-3.5" />
                                                                            </span>
                                                                            <div className="min-w-0">
                                                                                <p className="text-[11.5px] font-extrabold text-[#12261f]">
                                                                                    {labelInstansi(
                                                                                        item.instansi,
                                                                                    )}
                                                                                </p>
                                                                                {item.catatan && (
                                                                                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#6d7f75]">
                                                                                        {
                                                                                            item.catatan
                                                                                        }
                                                                                    </p>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                        <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                                                                            <span className="rounded-full bg-[#f7f9f3] px-2.5 py-1 text-[#566b61]">
                                                                                {formatDateId(
                                                                                    item.mulai,
                                                                                )}
                                                                            </span>
                                                                            <ArrowRight className="size-3 text-[#9aa9a1]" />
                                                                            <span className="rounded-full bg-[#e8f5ec] px-2.5 py-1 text-[#0f7a45]">
                                                                                {formatDateId(
                                                                                    item.selesai,
                                                                                )}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                ),
                                                            )}
                                                        </div>
                                                    )}

                                                    {validasi && (
                                                        <div
                                                            className={`mt-3 flex items-start gap-2.5 rounded-[18px] px-3.5 py-3 text-[11px] leading-relaxed ${
                                                                validasi.konflikBaru
                                                                    ? 'bg-red-50 text-red-700'
                                                                    : 'bg-[#e8f5ec] text-[#0f7a45]'
                                                            }`}
                                                        >
                                                            {validasi.konflikBaru ? (
                                                                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                                                            ) : (
                                                                <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                                                            )}
                                                            <div>
                                                                <p className="font-extrabold">
                                                                    {validasi.konflikBaru
                                                                        ? 'Jadwal usulan masih bentrok dengan:'
                                                                        : 'Jadwal usulan tidak menimbulkan konflik baru'}
                                                                </p>
                                                                {validasi.konflikBaru &&
                                                                    validasi
                                                                        .rincian
                                                                        .length >
                                                                        0 && (
                                                                        <ul className="mt-1 list-disc space-y-0.5 pl-4">
                                                                            {validasi.rincian.map(
                                                                                (
                                                                                    detail,
                                                                                    index,
                                                                                ) => (
                                                                                    <li
                                                                                        key={`${detail}-${index}`}
                                                                                    >
                                                                                        {
                                                                                            detail
                                                                                        }
                                                                                    </li>
                                                                                ),
                                                                            )}
                                                                        </ul>
                                                                    )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </CoreOptionCard>
                                            </div>

                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <Target className="size-4 text-[#0f7a45]" />
                                                    <h3 className="text-sm font-extrabold text-[#12261f]">
                                                        Pertimbangan
                                                    </h3>
                                                </div>
                                                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                                                    {core.pertimbangan.map(
                                                        (item, index) => {
                                                            const Icon =
                                                                ASPECT_ICON[
                                                                    item.aspek
                                                                ] ?? Sparkles;
                                                            return (
                                                                <div
                                                                    key={`${item.aspek}-${index}`}
                                                                    className="rounded-[20px] border border-[#e9efe4] bg-[#fbfcf9] p-3.5"
                                                                >
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0f7a45] ring-1 ring-[#e5ede0]">
                                                                            <Icon className="size-4" />
                                                                        </span>
                                                                        <p className="text-xs font-extrabold text-[#12261f]">
                                                                            {
                                                                                item.aspek
                                                                            }
                                                                        </p>
                                                                    </div>
                                                                    <p className="mt-2 text-[11.5px] leading-relaxed text-[#566b61]">
                                                                        {
                                                                            item.catatan
                                                                        }
                                                                    </p>
                                                                </div>
                                                            );
                                                        },
                                                    )}
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </section>

                            <section className="rounded-[28px] border border-[#e5ebdf] bg-white p-5 shadow-[0_24px_60px_-46px_rgba(16,45,37,0.45)] sm:p-6">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="flex items-start gap-3">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#f1f6ec] text-[#0f7a45]">
                                            <Users className="size-5" />
                                        </span>
                                        <div>
                                            <p className="text-[10px] font-bold tracking-[0.08em] text-[#7d8e84] uppercase">
                                                Sudut pandang peran
                                            </p>
                                            <h2 className="mt-0.5 text-lg font-extrabold tracking-[-0.025em] text-[#12261f]">
                                                {perspective.title}
                                            </h2>
                                        </div>
                                    </div>
                                    <span
                                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold ${WARNA_SUMBER[perspective.source]}`}
                                    >
                                        <Sparkles className="size-3.5" />
                                        {perspective.badge}
                                    </span>
                                </div>

                                {perspective.source === 'memuat' ? (
                                    <div className="mt-4">
                                        <MenungguGemini
                                            pesan="Menyusul setelah usulan koordinasi selesai."
                                            baris={4}
                                        />
                                    </div>
                                ) : !perspective.available ||
                                  perspective.data === null ? (
                                    <div className="mt-4 rounded-[20px] bg-[#f7f9f3] px-4 py-4 text-[11.5px] leading-relaxed text-[#566b61]">
                                        {perspective.error ??
                                            'Sudut pandang belum tersedia.'}
                                    </div>
                                ) : (
                                    <div className="mt-4 space-y-4">
                                        <p className="rounded-[20px] bg-[#f3f7ee] px-4 py-3.5 text-[12.5px] leading-relaxed font-semibold text-[#223e33]">
                                            {perspective.data.ringkasan}
                                        </p>
                                        <div className="grid gap-3 md:grid-cols-2">
                                            <div className="rounded-[20px] border border-[#e9efe4] bg-[#fbfcf9] p-4">
                                                <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-[0.04em] text-[#0f7a45] uppercase">
                                                    <Target className="size-3.5" />
                                                    Prioritas
                                                </p>
                                                <ul className="mt-2 space-y-2">
                                                    {perspective.data.prioritas.map(
                                                        (item, index) => (
                                                            <li
                                                                key={`${item}-${index}`}
                                                                className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#35483e]"
                                                            >
                                                                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#1bab65]" />
                                                                {item}
                                                            </li>
                                                        ),
                                                    )}
                                                </ul>
                                            </div>
                                            <div className="rounded-[20px] border border-[#f0e6dd] bg-[#fdfaf7] p-4">
                                                <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-[0.04em] text-[#b45309] uppercase">
                                                    <AlertTriangle className="size-3.5" />
                                                    Risiko
                                                </p>
                                                <ul className="mt-2 space-y-2">
                                                    {perspective.data.risiko.map(
                                                        (item, index) => (
                                                            <li
                                                                key={`${item}-${index}`}
                                                                className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#5b4634]"
                                                            >
                                                                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#e28a24]" />
                                                                {item}
                                                            </li>
                                                        ),
                                                    )}
                                                </ul>
                                            </div>
                                            <div className="rounded-[20px] border border-[#e9efe4] bg-[#fbfcf9] p-4">
                                                <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-[0.04em] text-[#35483e] uppercase">
                                                    <ClipboardCheck className="size-3.5 text-[#0f7a45]" />
                                                    Langkah untuk{' '}
                                                    {perspective.roleLabel}
                                                </p>
                                                <ol className="mt-2 space-y-2">
                                                    {perspective.data.langkahUntukPeran.map(
                                                        (item, index) => (
                                                            <li
                                                                key={`${item}-${index}`}
                                                                className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#35483e]"
                                                            >
                                                                <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-[#e8f5ec] text-[9px] font-extrabold text-[#0f7a45]">
                                                                    {index + 1}
                                                                </span>
                                                                {item}
                                                            </li>
                                                        ),
                                                    )}
                                                </ol>
                                            </div>
                                            <div className="rounded-[20px] border border-[#e9efe4] bg-[#fbfcf9] p-4">
                                                <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-[0.04em] text-[#35483e] uppercase">
                                                    <MessageCircleQuestion className="size-3.5 text-[#0f7a45]" />
                                                    Pertanyaan untuk pihak lain
                                                </p>
                                                <ul className="mt-2 space-y-2">
                                                    {perspective.data.pertanyaanUntukPihakLain.map(
                                                        (item, index) => (
                                                            <li
                                                                key={`${item}-${index}`}
                                                                className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#35483e]"
                                                            >
                                                                <span className="mt-0.5 shrink-0 font-extrabold text-[#0f7a45]">
                                                                    ?
                                                                </span>
                                                                {item}
                                                            </li>
                                                        ),
                                                    )}
                                                </ul>
                                            </div>
                                        </div>
                                        <p className="text-[10.5px] leading-relaxed text-[#7d8e84]">
                                            Sudut pandang ini bersifat
                                            pertimbangan untuk dikonfirmasi tim
                                            teknis; tidak memuat tanggal atau
                                            jadwal baru.
                                        </p>
                                    </div>
                                )}
                            </section>

                            {reviewsNotifications.length > 0 && (
                                <section className="rounded-[28px] border border-[#e5ebdf] bg-white p-5 shadow-[0_24px_60px_-46px_rgba(16,45,37,0.45)] sm:p-6">
                                    <div className="flex items-center gap-2.5">
                                        <span className="flex size-9 items-center justify-center rounded-xl bg-[#f1f6ec] text-[#0f7a45]">
                                            <Bell className="size-4" />
                                        </span>
                                        <h2 className="text-sm font-extrabold text-[#12261f]">
                                            Riwayat koordinasi
                                        </h2>
                                    </div>
                                    <ol className="mt-4 space-y-3">
                                        {reviewsNotifications.map((item) => (
                                            <li
                                                key={item.id}
                                                className="flex items-start gap-3"
                                            >
                                                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[#1bab65]" />
                                                <div className="min-w-0">
                                                    <p className="text-[11.5px] leading-relaxed font-semibold text-[#35483e]">
                                                        {item.pesan}
                                                    </p>
                                                    <p className="mt-0.5 text-[10px] text-[#7d8e84]">
                                                        {item.waktuLabel}
                                                    </p>
                                                </div>
                                            </li>
                                        ))}
                                    </ol>
                                </section>
                            )}

                            <section className="flex items-start gap-3 rounded-[24px] border border-[#dbe9d4] bg-[#f4f9f1] px-5 py-4">
                                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#0f7a45]" />
                                <div>
                                    <h2 className="text-sm font-extrabold text-[#12261f]">
                                        Keputusan tetap pada manusia
                                    </h2>
                                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#566b61]">
                                        Rekomendasi tidak otomatis mengubah
                                        jadwal atau menerbitkan izin. Setiap
                                        keputusan dicatat melalui aksi instansi,
                                        dan perubahan jadwal hanya diterapkan
                                        setelah konfirmasi pemilik proyek.
                                    </p>
                                </div>
                            </section>
                        </main>

                        <aside className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-4 xl:self-start">
                            {permissions.actorIsAdmin && (
                                <section className="rounded-[26px] border border-[#e5ebdf] bg-white p-5 shadow-[0_24px_60px_-44px_rgba(16,45,37,0.4)]">
                                    <div className="flex items-start gap-3">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#eef6ea] text-[#0f7a45]">
                                            <Users className="size-5" />
                                        </span>
                                        <div>
                                            <p className="text-[10px] font-bold tracking-[0.08em] text-[#7d8e84] uppercase">
                                                Modul Admin Pemkot
                                            </p>
                                            <h3 className="mt-0.5 text-sm font-extrabold text-[#12261f]">
                                                Ringkasan status semua pihak
                                            </h3>
                                        </div>
                                    </div>
                                    <div className="mt-4 grid grid-cols-3 gap-2">
                                        {[
                                            {
                                                label: 'Sepakat',
                                                value: reviews.filter(
                                                    (item) =>
                                                        item.status ===
                                                        'SEPAKAT',
                                                ).length,
                                                tone: 'text-[#0f7a45]',
                                            },
                                            {
                                                label: 'Menunggu',
                                                value: reviews.filter(
                                                    (item) =>
                                                        item.status ===
                                                        'MENUNGGU',
                                                ).length,
                                                tone: 'text-amber-700',
                                            },
                                            {
                                                label: 'Minta sesuaikan',
                                                value: reviews.filter(
                                                    (item) =>
                                                        item.status ===
                                                        'MINTA_PENYESUAIAN',
                                                ).length,
                                                tone: 'text-red-600',
                                            },
                                        ].map((stat) => (
                                            <div
                                                key={stat.label}
                                                className="rounded-2xl bg-[#f7f9f3] px-2.5 py-3 text-center"
                                            >
                                                <p
                                                    className={`text-2xl font-extrabold tabular-nums ${stat.tone}`}
                                                >
                                                    {stat.value}
                                                </p>
                                                <p className="mt-0.5 text-[9.5px] font-bold text-[#7d8e84]">
                                                    {stat.label}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                    <p className="mt-3 text-[10.5px] leading-relaxed text-[#6d7f75]">
                                        Sebagai fasilitator, Admin dapat
                                        mengajukan opsi koordinasi tetapi tidak
                                        dapat menyetujui atau meminta
                                        penyesuaian atas nama instansi.
                                    </p>
                                </section>
                            )}

                            <section className="rounded-[28px] border border-[#e5ebdf] bg-white p-5 shadow-[0_28px_70px_-48px_rgba(16,45,37,0.5)]">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-start gap-3">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#eef6ea] text-[#0f7a45]">
                                            <Users className="size-5" />
                                        </span>
                                        <div>
                                            <p className="text-[10px] font-bold tracking-[0.08em] text-[#7d8e84] uppercase">
                                                Panel keputusan
                                            </p>
                                            <h2 className="mt-0.5 text-base font-extrabold tracking-[-0.02em] text-[#12261f]">
                                                Tinjauan instansi
                                            </h2>
                                        </div>
                                    </div>
                                    <span className="rounded-full bg-[#f1f6ec] px-2.5 py-1 text-[10px] font-bold text-[#35483e]">
                                        {coordination.optionLabel ??
                                            'Belum diajukan'}
                                    </span>
                                </div>

                                <div className="mt-4 rounded-[20px] bg-[#f7f9f3] px-3.5 py-3">
                                    {coordination.option !== null ? (
                                        <>
                                            <p className="text-[11px] font-bold text-[#12261f]">
                                                Pengajuan aktif: Opsi{' '}
                                                {coordination.option} ·{' '}
                                                {coordination.optionLabel}
                                            </p>
                                            <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#6d7f75]">
                                                Diajukan oleh{' '}
                                                {coordination.submittedByLabel}{' '}
                                                ·{' '}
                                                {coordination.submittedAtLabel}
                                            </p>
                                            {coordination.adjustmentPending && (
                                                <p className="mt-2 rounded-xl bg-amber-50 px-2.5 py-2 text-[10.5px] leading-relaxed font-semibold text-amber-800">
                                                    Ada permintaan penyesuaian.
                                                    Pengaju perlu memilih opsi
                                                    dan mengajukan ulang.
                                                </p>
                                            )}
                                        </>
                                    ) : (
                                        <p className="text-[11px] leading-relaxed text-[#566b61]">
                                            Belum ada pengajuan. Pilih Opsi 1
                                            atau Opsi 2 lalu ajukan koordinasi.
                                        </p>
                                    )}
                                </div>

                                <div className="mt-3 space-y-2.5">
                                    {reviews.map((review) => {
                                        const isActor =
                                            !permissions.actorIsAdmin &&
                                            review.instansi ===
                                                permissions.actorInstansi;
                                        const isSubmitter =
                                            coordination.submittedBy ===
                                            review.instansi;
                                        return (
                                            <div
                                                key={review.instansi}
                                                className={`rounded-[20px] border p-3.5 ${
                                                    isActor
                                                        ? 'border-[#bfe0c5] bg-[#f5fbf6]'
                                                        : 'border-[#edf2e8] bg-[#fbfcf9]'
                                                }`}
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs font-extrabold text-[#12261f]">
                                                            {
                                                                review.instansiLabel
                                                            }
                                                        </span>
                                                        {isSubmitter && (
                                                            <span className="rounded-full bg-[#e8f5ec] px-2 py-0.5 text-[9.5px] font-bold text-[#0f7a45]">
                                                                Pengaju
                                                            </span>
                                                        )}
                                                        {isActor && (
                                                            <span className="rounded-full bg-[#eef4f8] px-2 py-0.5 text-[9.5px] font-bold text-[#2f6078]">
                                                                Instansi Anda
                                                            </span>
                                                        )}
                                                    </div>
                                                    <ReviewStatusBadge
                                                        review={review}
                                                    />
                                                </div>
                                                {review.alasan && (
                                                    <p className="mt-2 rounded-xl bg-white px-2.5 py-2 text-[11px] leading-relaxed text-[#566b61] ring-1 ring-[#e5ede0]">
                                                        <span className="font-bold text-[#35483e]">
                                                            Alasan:
                                                        </span>{' '}
                                                        {review.alasan}
                                                    </p>
                                                )}
                                                {review.waktuLabel && (
                                                    <p className="mt-1.5 text-[10px] text-[#7d8e84]">
                                                        Diperbarui{' '}
                                                        {review.waktuLabel}
                                                    </p>
                                                )}

                                                {isActor &&
                                                    (permissions.canApprove ||
                                                        permissions.canRequestAdjustment) && (
                                                        <div className="mt-3 flex flex-wrap gap-2">
                                                            {permissions.canApprove && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        postAction(
                                                                            'approve',
                                                                            `/rekomendasi/${conflict.id}/setujui`,
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        pendingAction !==
                                                                        null
                                                                    }
                                                                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0f7a45] px-3.5 text-[11px] font-bold text-white transition-colors hover:bg-[#0c6639] disabled:cursor-not-allowed disabled:opacity-55"
                                                                >
                                                                    <CheckCircle2 className="size-3.5" />
                                                                    {pendingAction ===
                                                                    'approve'
                                                                        ? 'Menyimpan...'
                                                                        : 'Setujui usulan'}
                                                                </button>
                                                            )}
                                                            {permissions.canRequestAdjustment && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        adjustmentForm.clearErrors();
                                                                        setAdjustOpen(
                                                                            true,
                                                                        );
                                                                    }}
                                                                    disabled={
                                                                        pendingAction !==
                                                                        null
                                                                    }
                                                                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 text-[11px] font-bold text-[#35483e] ring-1 ring-[#dce6d7] transition-colors hover:border-[#c5d8bf] hover:text-[#12261f] disabled:cursor-not-allowed disabled:opacity-55"
                                                                >
                                                                    <TriangleAlert className="size-3.5 text-[#e28a24]" />
                                                                    Minta
                                                                    penyesuaian
                                                                </button>
                                                            )}
                                                        </div>
                                                    )}
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="mt-4 rounded-[20px] border border-[#e5ede0] bg-[#fbfcf9] p-3.5">
                                    <p className="text-[10.5px] leading-relaxed font-semibold text-[#35483e]">
                                        {submitHint}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            postAction(
                                                'submit',
                                                `/rekomendasi/${conflict.id}/ajukan`,
                                                { option: selectedOption },
                                            )
                                        }
                                        disabled={
                                            !canClickSubmit ||
                                            pendingAction !== null
                                        }
                                        className="mt-2.5 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0f7a45] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#0c6639] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <Sparkles className="size-4" />
                                        {pendingAction === 'submit'
                                            ? 'Mengirim pengajuan...'
                                            : `Ajukan koordinasi Opsi ${selectedOption}`}
                                    </button>
                                    {coordination.active &&
                                        !coordination.adjustmentPending && (
                                            <p className="mt-2 text-center text-[10px] leading-relaxed text-[#7d8e84]">
                                                Tunggu tanggapan instansi lain
                                                sebelum mengajukan ulang.
                                            </p>
                                        )}
                                </div>

                                {applyPreview && (
                                    <div className="mt-4 rounded-[20px] border border-[#cfe4d3] bg-[#f3faf4] p-3.5">
                                        <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-[0.04em] text-[#0f7a45] uppercase">
                                            <CalendarClock className="size-3.5" />
                                            Opsi 2 disepakati
                                        </p>
                                        <p className="mt-1 text-[11.5px] font-bold text-[#12261f]">
                                            {applyPreview.projectNama}
                                        </p>
                                        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                                            <span className="rounded-full bg-white px-2.5 py-1 text-[#566b61] ring-1 ring-[#e0e9da]">
                                                {applyPreview.oldLabel}
                                            </span>
                                            <ArrowRight className="size-3 text-[#7d8e84]" />
                                            <span className="rounded-full bg-[#e8f5ec] px-2.5 py-1 text-[#0f7a45]">
                                                {applyPreview.newLabel}
                                            </span>
                                        </div>
                                        {permissions.canApplySchedule ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setApplyOpen(true)
                                                }
                                                disabled={
                                                    pendingAction !== null
                                                }
                                                className="mt-3 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0f7a45] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#0c6639] disabled:opacity-55"
                                            >
                                                <CalendarClock className="size-4" />
                                                Terapkan jadwal yang disepakati
                                            </button>
                                        ) : (
                                            <p className="mt-2 text-[10.5px] leading-relaxed text-[#566b61]">
                                                {coordination.applied.some(
                                                    (item) =>
                                                        item.oldMulai ===
                                                            applyPreview.oldMulai &&
                                                        item.newMulai ===
                                                            applyPreview.newMulai,
                                                )
                                                    ? 'Jadwal proyek Anda sudah diterapkan sesuai kesepakatan.'
                                                    : 'Jadwal proyek Anda sudah sesuai dengan usulan yang disepakati.'}
                                            </p>
                                        )}
                                        {coordination.applied.length > 0 && (
                                            <div className="mt-3 space-y-1.5 border-t border-[#dcebdd] pt-2.5">
                                                <p className="text-[10px] font-bold tracking-[0.04em] text-[#7d8e84] uppercase">
                                                    Jejak penerapan
                                                </p>
                                                {coordination.applied.map(
                                                    (item, index) => (
                                                        <p
                                                            key={`${item.appliedAt}-${index}`}
                                                            className="text-[10px] leading-relaxed text-[#566b61]"
                                                        >
                                                            {formatDateId(
                                                                item.oldMulai,
                                                            )}{' '}
                                                            –{' '}
                                                            {formatDateId(
                                                                item.oldSelesai,
                                                            )}{' '}
                                                            →{' '}
                                                            {formatDateId(
                                                                item.newMulai,
                                                            )}{' '}
                                                            –{' '}
                                                            {formatDateId(
                                                                item.newSelesai,
                                                            )}{' '}
                                                            ·{' '}
                                                            {formatTimestamp(
                                                                item.appliedAt,
                                                            )}
                                                        </p>
                                                    ),
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </section>

                            {permissions.canSaveTechnicalReview && (
                                <section className="rounded-[26px] border border-[#e5ebdf] bg-white p-5 shadow-[0_24px_60px_-44px_rgba(16,45,37,0.4)]">
                                    <div className="flex items-start gap-3">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                                            <Wrench className="size-5" />
                                        </span>
                                        <div>
                                            <p className="text-[10px] font-bold tracking-[0.08em] text-[#7d8e84] uppercase">
                                                Modul Dinas PU
                                            </p>
                                            <h3 className="mt-0.5 text-sm font-extrabold text-[#12261f]">
                                                Tinjauan teknis
                                            </h3>
                                            <p className="mt-1 text-[10.5px] leading-relaxed text-[#6d7f75]">
                                                Terpisah dari status Sepakat /
                                                Minta penyesuaian.
                                            </p>
                                        </div>
                                    </div>

                                    {savedTechnicalStatus && (
                                        <div className="mt-3 rounded-[18px] bg-[#f7f9f3] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#35483e]">
                                            <span className="font-bold">
                                                Tersimpan:
                                            </span>{' '}
                                            {savedTechnicalStatus}
                                            {technicalReview?.catatan
                                                ? ` — ${technicalReview.catatan}`
                                                : ''}
                                        </div>
                                    )}

                                    <form
                                        onSubmit={handleSaveTechnical}
                                        className="mt-3.5 space-y-3"
                                    >
                                        <div
                                            role="radiogroup"
                                            aria-label="Sikap tinjauan teknis"
                                            className="grid gap-2"
                                        >
                                            {TECHNICAL_OPTIONS.map((option) => {
                                                const active =
                                                    reviewForm.data.sikap ===
                                                    option.value;
                                                return (
                                                    <button
                                                        key={option.value}
                                                        type="button"
                                                        role="radio"
                                                        aria-checked={active}
                                                        onClick={() =>
                                                            reviewForm.setData(
                                                                'sikap',
                                                                option.value,
                                                            )
                                                        }
                                                        className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left text-[11.5px] font-bold transition-colors ${
                                                            active
                                                                ? 'border-[#1bab65] bg-[#f3faf4] text-[#0f7a45]'
                                                                : 'border-transparent bg-[#f7f9f3] text-[#35483e] hover:bg-white hover:ring-1 hover:ring-[#dfe8da]'
                                                        }`}
                                                    >
                                                        <span
                                                            className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${
                                                                active
                                                                    ? 'border-[#0f7a45]'
                                                                    : 'border-[#b9c7b3]'
                                                            }`}
                                                        >
                                                            {active && (
                                                                <span className="size-2 rounded-full bg-[#0f7a45]" />
                                                            )}
                                                        </span>
                                                        {option.label}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <label className="block">
                                            <span className="text-[10.5px] font-bold text-[#35483e]">
                                                Catatan teknis
                                            </span>
                                            <textarea
                                                value={reviewForm.data.catatan}
                                                onChange={(event) =>
                                                    reviewForm.setData(
                                                        'catatan',
                                                        event.target.value,
                                                    )
                                                }
                                                rows={3}
                                                maxLength={500}
                                                placeholder={
                                                    reviewForm.data.sikap ===
                                                    'MENDUKUNG'
                                                        ? 'Opsional — tambahkan catatan bila perlu...'
                                                        : 'Wajib diisi untuk mendukung dengan syarat atau keberatan...'
                                                }
                                                className="mt-1.5 w-full resize-none rounded-2xl border border-transparent bg-[#f2f5ed] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[#12261f] placeholder:text-[#8b9b92] focus:border-[#1bab65] focus:bg-white focus:outline-none"
                                            />
                                            {(reviewForm.errors.catatan ??
                                                pageErrors.catatan) && (
                                                <span className="mt-1 block text-[10.5px] font-semibold text-red-600">
                                                    {reviewForm.errors
                                                        .catatan ??
                                                        pageErrors.catatan}
                                                </span>
                                            )}
                                        </label>

                                        <button
                                            type="submit"
                                            disabled={
                                                pendingAction !== null ||
                                                reviewForm.processing
                                            }
                                            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0f7a45] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#0c6639] disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <Wrench className="size-4" />
                                            {pendingAction === 'technical'
                                                ? 'Menyimpan tinjauan...'
                                                : 'Simpan tinjauan teknis'}
                                        </button>
                                    </form>
                                </section>
                            )}

                            {hasChecklist && (
                                <ChecklistCard
                                    roleLabel={permissions.actorRoleLabel}
                                    items={checklistItems}
                                />
                            )}
                        </aside>
                    </div>
                </div>
            </div>

            <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
                <DialogContent className="rounded-[24px] border-[#e5ebdf] bg-white p-5 sm:max-w-md sm:p-6">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-extrabold tracking-[-0.02em] text-[#12261f]">
                            Minta penyesuaian
                        </DialogTitle>
                        <DialogDescription className="text-[11.5px] leading-relaxed text-[#6d7f75]">
                            Sampaikan alasan penyesuaian kepada instansi
                            pengaju. Alasan wajib diisi dan tercatat pada
                            tinjauan instansi.
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        onSubmit={handleSubmitAdjustment}
                        className="space-y-3"
                    >
                        <label className="block">
                            <span className="text-[10.5px] font-bold text-[#35483e]">
                                Alasan penyesuaian
                            </span>
                            <textarea
                                value={adjustmentForm.data.alasan}
                                onChange={(event) =>
                                    adjustmentForm.setData(
                                        'alasan',
                                        event.target.value,
                                    )
                                }
                                rows={4}
                                maxLength={500}
                                required
                                placeholder="Contoh: Mohon geser galian setelah pengaspalan selesai dan tinjau ulang jarak aman pipa."
                                className="mt-1.5 w-full resize-none rounded-2xl border border-transparent bg-[#f2f5ed] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[#12261f] placeholder:text-[#8b9b92] focus:border-[#1bab65] focus:bg-white focus:outline-none"
                            />
                            <span className="mt-1 flex items-center justify-between text-[10px] text-[#8b9b92]">
                                <span>Minimal 3 karakter, maksimal 500.</span>
                                <span>
                                    {adjustmentForm.data.alasan.length}/500
                                </span>
                            </span>
                            {adjustmentForm.errors.alasan && (
                                <span className="mt-1 block text-[10.5px] font-semibold text-red-600">
                                    {adjustmentForm.errors.alasan}
                                </span>
                            )}
                        </label>
                        <DialogFooter className="gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setAdjustOpen(false);
                                    adjustmentForm.reset();
                                    adjustmentForm.clearErrors();
                                }}
                                disabled={adjustmentForm.processing}
                                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-[#f5f8f1] px-4 text-xs font-bold text-[#35483e] transition-colors hover:bg-[#edf3e8] disabled:opacity-55"
                            >
                                Batalkan
                            </button>
                            <button
                                type="submit"
                                disabled={
                                    adjustmentForm.processing ||
                                    adjustmentForm.data.alasan.trim().length < 3
                                }
                                className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0f7a45] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#0c6639] disabled:cursor-not-allowed disabled:opacity-55"
                            >
                                <TriangleAlert className="size-3.5" />
                                {adjustmentForm.processing
                                    ? 'Mengirim...'
                                    : 'Kirim permintaan'}
                            </button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
                <DialogContent className="rounded-[24px] border-[#e5ebdf] bg-white p-5 sm:max-w-md sm:p-6">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-extrabold tracking-[-0.02em] text-[#12261f]">
                            Terapkan jadwal yang disepakati?
                        </DialogTitle>
                        <DialogDescription className="text-[11.5px] leading-relaxed text-[#6d7f75]">
                            Tanggal proyek Anda akan diubah sesuai kesepakatan
                            Opsi 2. Detektor konflik akan dijalankan ulang
                            setelah penyimpanan. Tindakan ini tidak berjalan
                            otomatis.
                        </DialogDescription>
                    </DialogHeader>
                    {applyPreview && (
                        <div className="rounded-[20px] bg-[#f7f9f3] p-4">
                            <p className="text-xs font-extrabold text-[#12261f]">
                                {applyPreview.projectNama}
                            </p>
                            <p className="mt-0.5 text-[10.5px] text-[#7d8e84]">
                                {labelInstansi(applyPreview.instansi)}
                            </p>
                            <div className="mt-3 space-y-2">
                                <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-3 py-2.5 ring-1 ring-[#e5ede0]">
                                    <span className="text-[10.5px] font-bold text-[#7d8e84]">
                                        Jadwal lama
                                    </span>
                                    <span className="text-[11.5px] font-bold text-[#566b61]">
                                        {applyPreview.oldLabel}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#e8f5ec] px-3 py-2.5">
                                    <span className="text-[10.5px] font-bold text-[#0f7a45]">
                                        Jadwal baru
                                    </span>
                                    <span className="text-[11.5px] font-extrabold text-[#0f7a45]">
                                        {applyPreview.newLabel}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                    <DialogFooter className="gap-2">
                        <button
                            type="button"
                            onClick={() => setApplyOpen(false)}
                            disabled={pendingAction !== null}
                            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-[#f5f8f1] px-4 text-xs font-bold text-[#35483e] transition-colors hover:bg-[#edf3e8] disabled:opacity-55"
                        >
                            Batalkan
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                postAction(
                                    'apply',
                                    `/rekomendasi/${conflict.id}/terapkan-jadwal`,
                                    {},
                                    () => setApplyOpen(false),
                                )
                            }
                            disabled={pendingAction !== null}
                            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0f7a45] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#0c6639] disabled:cursor-not-allowed disabled:opacity-55"
                        >
                            <CalendarClock className="size-4" />
                            {pendingAction === 'apply'
                                ? 'Menerapkan...'
                                : 'Ya, simpan jadwal baru'}
                        </button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
