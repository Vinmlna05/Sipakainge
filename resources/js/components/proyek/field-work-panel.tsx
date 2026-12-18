import { Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    Check,
    CheckSquare,
    Droplets,
    GitMerge,
    HardHat,
    MapPin,
    ShieldAlert,
    ShieldCheck,
    Square,
    Zap,
} from 'lucide-react';
import { useState } from 'react';
import { DashboardEmpty } from '@/components/dashboard/dashboard-state';
import { useSessionState } from '@/hooks/use-session-state';
import type {
    ConflictItem,
    ProjectFieldPanel,
    ProjectFieldPanelRole,
} from '@/types/sipakainge';

type Props = {
    panel: ProjectFieldPanel;
    conflicts: ConflictItem[];
    projectId: string;
};

type Stance = 'MENDUKUNG' | 'MENDUKUNG_DENGAN_SYARAT' | 'KEBERATAN';

const STANCE_LABEL: Record<Stance, string> = {
    MENDUKUNG: 'Mendukung',
    MENDUKUNG_DENGAN_SYARAT: 'Dengan syarat',
    KEBERATAN: 'Keberatan',
};

const PDAM_CHECKLIST = [
    {
        id: 'notify',
        label: 'Pemberitahuan gangguan tekanan air ke pelanggan terdampak',
    },
    {
        id: 'bypass',
        label: 'Rencana pengalihan pasokan jaringan sementara',
    },
    {
        id: 'restore',
        label: 'Standar pemadatan & pemulihan permukaan jalan bersama Dinas PU',
    },
];

const PLN_CHECKLIST = [
    {
        id: 'clearance',
        label: 'Verifikasi jarak aman galian terhadap kabel tegangan menengah',
    },
    {
        id: 'outage',
        label: 'Pemberitahuan pemeliharaan terencana kepada pelanggan',
    },
    {
        id: 'surface',
        label: 'Koordinasi penutupan lajur sebagian & pengaspalan ulang',
    },
];

const ISP_CHECKLIST = [
    {
        id: 'permit',
        label: 'Pastikan bebas masa tunggu pengaspalan 90 hari sebelum pengajuan',
    },
    {
        id: 'duct',
        label: 'Siapkan spesifikasi ducting untuk opsi gali bersama (dig once)',
    },
    {
        id: 'restoration',
        label: 'Rencana pemulihan trotoar/bahu jalan setelah penarikan kabel',
    },
];

const ROLE_META: Record<
    ProjectFieldPanelRole,
    {
        label: string;
        kicker: string;
        title: string;
        subtitle: string;
        accent: string;
        icon: typeof HardHat;
    }
> = {
    DINAS_PU: {
        label: 'Dinas PU',
        kicker: 'Pekerjaan lapangan',
        title: 'Jendela pengaspalan & tinjauan teknis',
        subtitle:
            'Jaga masa proteksi 90 hari pasca-pengaspalan dan beri tinjauan teknis atas konflik proyek ini.',
        accent: '#e28a24',
        icon: HardHat,
    },
    PDAM: {
        label: 'PDAM',
        kicker: 'Pekerjaan lapangan',
        title: 'Kontinuitas layanan air',
        subtitle:
            'Siapkan langkah agar layanan pelanggan tetap berjalan selama pekerjaan pipa berlangsung.',
        accent: '#0284c7',
        icon: Droplets,
    },
    PLN: {
        label: 'PLN',
        kicker: 'Pekerjaan lapangan',
        title: 'Keselamatan galian & jaringan listrik',
        subtitle:
            'Pantau galian pihak lain di sekitar koridor dan tuntaskan daftar periksa K3 sebelum mulai.',
        accent: '#ca8a04',
        icon: Zap,
    },
    ISP: {
        label: 'ISP',
        kicker: 'Pekerjaan lapangan',
        title: 'Peluang menumpang galian',
        subtitle:
            'Temukan ruas yang bisa digali bersama untuk menekan galian berulang dan mempercepat pemulihan jalan.',
        accent: '#7c3aed',
        icon: GitMerge,
    },
};

function formatShortDate(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
    }).format(new Date(`${iso}T12:00:00`));
}

function severityClass(severity: string): string {
    if (severity === 'TINGGI') {
        return 'bg-red-50 text-red-700';
    }
    if (severity === 'UNGU') {
        return 'bg-violet-50 text-violet-700';
    }
    return 'bg-amber-50 text-amber-700';
}

function Checklist({
    items,
    checked,
    onToggle,
}: {
    items: { id: string; label: string }[];
    checked: string[];
    onToggle: (id: string) => void;
}) {
    return (
        <div className="rounded-[22px] border border-[#e6ece0] bg-white p-1.5">
            {items.map((item) => {
                const done = checked.includes(item.id);
                return (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => onToggle(item.id)}
                        aria-pressed={done}
                        className="flex w-full cursor-pointer items-start gap-2.5 rounded-2xl px-3 py-2.5 text-left text-xs transition-colors hover:bg-[#f6f8f2]"
                    >
                        {done ? (
                            <CheckSquare className="mt-0.5 size-4 shrink-0 text-[#0f7a45]" />
                        ) : (
                            <Square className="mt-0.5 size-4 shrink-0 text-[#8b9b92]" />
                        )}
                        <span
                            className={
                                done
                                    ? 'text-[#6d7f75] line-through'
                                    : 'font-medium text-[#12261f]'
                            }
                        >
                            {item.label}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}

function PuFieldPanel({ panel }: { panel: ProjectFieldPanel }) {
    const [stances, setStances] = useSessionState<Record<string, Stance>>(
        'sipakainge.dashboard.pu.stances',
        {},
    );
    const [notes, setNotes] = useSessionState<Record<string, string>>(
        'sipakainge.dashboard.pu.notes',
        {},
    );
    const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

    return (
        <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            <div className="rounded-[24px] bg-[#f7f9f3] p-4 sm:p-5">
                <p className="text-[11px] font-semibold text-[#6d7f75]">
                    Proteksi pengaspalan
                </p>
                <h3 className="mt-0.5 text-base font-bold tracking-[-0.01em] text-[#12261f]">
                    Jendela pengaspalan
                </h3>

                {panel.pavingWindows.length === 0 ? (
                    <div className="mt-3 rounded-[20px] border border-[#e6ece0] bg-white">
                        <DashboardEmpty
                            title="Tidak ada jendela pengaspalan"
                            description="Proyek ini bukan pekerjaan pengaspalan, sehingga tidak memiliki masa proteksi 90 hari."
                        />
                    </div>
                ) : (
                    <div className="mt-3 space-y-3">
                        {panel.pavingWindows.map((win) => {
                            const elapsedPct = Math.min(
                                100,
                                Math.max(
                                    0,
                                    Math.round((win.daysElapsed / 90) * 100),
                                ),
                            );
                            const remainingDays = Math.max(
                                0,
                                90 - win.daysElapsed,
                            );

                            return (
                                <div
                                    key={win.pavingId}
                                    className="rounded-[20px] border border-[#e6ece0] bg-white p-4"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <p className="text-xs font-bold text-[#12261f]">
                                                {win.pavingId} •{' '}
                                                {win.pavingName}
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-[#6d7f75]">
                                                {win.ruasJalan} • aspal selesai{' '}
                                                {formatShortDate(win.pavingEnd)}
                                            </p>
                                        </div>
                                        <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10.5px] font-semibold text-violet-700">
                                            H+{win.daysElapsed} · sisa{' '}
                                            {remainingDays} hari
                                        </span>
                                    </div>

                                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#eef3e8]">
                                        <div
                                            className="h-full rounded-full bg-gradient-to-r from-[#f4b740] to-[#7c3aed]"
                                            style={{ width: `${elapsedPct}%` }}
                                        />
                                    </div>
                                    <div className="mt-1 flex justify-between text-[10px] font-medium text-[#8b9b92]">
                                        <span>
                                            Selesai{' '}
                                            {formatShortDate(win.pavingEnd)}
                                        </span>
                                        <span>
                                            Proteksi berakhir{' '}
                                            {formatShortDate(
                                                win.protectionEndsAt,
                                            )}
                                        </span>
                                    </div>

                                    {win.excavations.length === 0 ? (
                                        <p className="mt-3 rounded-2xl bg-[#f4f7f1] px-3 py-2.5 text-[11px] leading-relaxed text-[#6d7f75]">
                                            Belum ada galian pihak lain yang
                                            terdeteksi di sekitar ruas ini.
                                        </p>
                                    ) : (
                                        <div className="mt-3 space-y-2">
                                            {win.excavations.map((ex) => (
                                                <div
                                                    key={ex.id}
                                                    className="rounded-2xl bg-violet-50/70 px-3 py-2.5"
                                                >
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <p className="text-[11px] font-bold text-[#12261f]">
                                                            {ex.instansi} ·{' '}
                                                            {ex.jenisLabel}
                                                        </p>
                                                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                                                            {ex.status ===
                                                            'GALI_TUTUP_GALI'
                                                                ? 'Gali-tutup-gali'
                                                                : ex.status}
                                                        </span>
                                                    </div>
                                                    <p className="mt-1 text-[10.5px] leading-relaxed text-[#6d7f75]">
                                                        {formatShortDate(
                                                            ex.tanggalMulai,
                                                        )}{' '}
                                                        –{' '}
                                                        {formatShortDate(
                                                            ex.tanggalSelesai,
                                                        )}{' '}
                                                        • H+
                                                        {
                                                            ex.daysAfterPaving
                                                        }{' '}
                                                        setelah aspal • jarak{' '}
                                                        {ex.jarakM} m
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <p className="mt-3 text-[11px] leading-relaxed font-semibold text-[#7c3aed]">
                                        Pertimbangkan menunda pengaspalan atau
                                        mengoordinasikan galian sebelum masa
                                        proteksi berakhir.
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="rounded-[24px] bg-[#f7f9f3] p-4 sm:p-5">
                <p className="text-[11px] font-semibold text-[#6d7f75]">
                    Tinjauan teknis
                </p>
                <h3 className="mt-0.5 text-base font-bold tracking-[-0.01em] text-[#12261f]">
                    Konflik proyek ini
                </h3>

                {panel.technicalReviews.length === 0 ? (
                    <div className="mt-3 rounded-[20px] border border-[#e6ece0] bg-white">
                        <DashboardEmpty
                            title="Tidak ada konflik untuk ditinjau"
                            description="Proyek ini belum memiliki konflik aktif yang membutuhkan tinjauan teknis."
                        />
                    </div>
                ) : (
                    <div className="mt-3 space-y-3">
                        {panel.technicalReviews.map((conflict) => {
                            const currentStance = stances[conflict.id];
                            const currentNote = notes[conflict.id] ?? '';

                            return (
                                <div
                                    key={conflict.id}
                                    className="rounded-[20px] border border-[#e6ece0] bg-white p-4"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <Link
                                            href={`/konflik/${conflict.id}`}
                                            className="group inline-flex items-start gap-1 text-xs font-bold text-[#12261f] hover:text-[#0f7a45]"
                                        >
                                            <span>
                                                {conflict.instansiA} ×{' '}
                                                {conflict.instansiB} ·{' '}
                                                {conflict.ruasJalan}
                                            </span>
                                            <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#a4b3aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f7a45]" />
                                        </Link>
                                        <span
                                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                                                conflict.tipe ===
                                                'LOKASI_JADWAL'
                                                    ? 'bg-red-50 text-red-700'
                                                    : conflict.tipe ===
                                                        'GALI_TUTUP_GALI'
                                                      ? 'bg-violet-50 text-violet-700'
                                                      : 'bg-amber-50 text-amber-700'
                                            }`}
                                        >
                                            {conflict.tipeLabel}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-[11px] leading-relaxed text-[#6d7f75]">
                                        Jarak {conflict.jarakM} m •{' '}
                                        {conflict.ringkasanWaktu}
                                    </p>

                                    <div className="mt-3 flex flex-wrap gap-1.5">
                                        {(
                                            Object.keys(
                                                STANCE_LABEL,
                                            ) as Stance[]
                                        ).map((stanceKey) => {
                                            const active =
                                                currentStance === stanceKey;
                                            return (
                                                <button
                                                    key={stanceKey}
                                                    type="button"
                                                    aria-pressed={active}
                                                    onClick={() => {
                                                        setStances(
                                                            (
                                                                prev: Record<
                                                                    string,
                                                                    Stance
                                                                >,
                                                            ) => ({
                                                                ...prev,
                                                                [conflict.id]:
                                                                    stanceKey,
                                                            }),
                                                        );
                                                        setSavedFeedback(
                                                            conflict.id,
                                                        );
                                                    }}
                                                    className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
                                                        active
                                                            ? 'bg-[#0f7a45] text-white shadow-[0_14px_28px_-16px_rgba(15,122,69,0.9)]'
                                                            : 'border border-[#dfe8da] bg-white text-[#35483e] hover:bg-[#f4f8f0]'
                                                    }`}
                                                >
                                                    {STANCE_LABEL[stanceKey]}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div className="mt-2.5 flex items-center gap-2">
                                        <input
                                            type="text"
                                            value={currentNote}
                                            onChange={(e) =>
                                                setNotes(
                                                    (
                                                        prev: Record<
                                                            string,
                                                            string
                                                        >,
                                                    ) => ({
                                                        ...prev,
                                                        [conflict.id]:
                                                            e.target.value,
                                                    }),
                                                )
                                            }
                                            aria-label={`Catatan teknis untuk konflik ${conflict.instansiA} dan ${conflict.instansiB}`}
                                            placeholder="Catatan teknis pemulihan/pengaspalan..."
                                            className="h-9 min-w-0 flex-1 rounded-full border border-transparent bg-[#f2f5ed] px-3.5 text-xs text-[#12261f] placeholder:text-[#8b9b92] focus:border-[#1bab65] focus:bg-white focus:outline-none"
                                        />
                                        {savedFeedback === conflict.id && (
                                            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#0f7a45]">
                                                <Check className="size-3" />
                                                Tercatat
                                            </span>
                                        )}
                                    </div>

                                    <Link
                                        href={`/rekomendasi/${conflict.id}`}
                                        className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f7a45] hover:underline"
                                    >
                                        Lihat rekomendasi penanganan
                                        <ArrowUpRight className="size-3" />
                                    </Link>
                                    <p className="mt-2 text-[10px] text-[#8b9b92]">
                                        Tinjauan hanya dapat ditulis oleh Dinas
                                        PU dan tersimpan di sesi demo.
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

function NearbyZonesPanel({
    title,
    description,
    zones,
    badgeLabel,
}: {
    title: string;
    description: string;
    zones: ProjectFieldPanel['nearbyZones'];
    badgeLabel?: string;
}) {
    return (
        <div>
            <h3 className="text-sm font-bold tracking-[-0.01em] text-[#12261f]">
                {title}
            </h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#6d7f75]">
                {description}
            </p>

            {zones.length === 0 ? (
                <div className="mt-3 rounded-[20px] border border-[#e6ece0] bg-white">
                    <DashboardEmpty
                        title="Tidak ada aktivitas berdekatan"
                        description="Belum ada pekerjaan pihak lain di sekitar koridor proyek ini."
                    />
                </div>
            ) : (
                <div className="mt-3 space-y-2.5">
                    {zones.map((zone) => (
                        <div
                            key={zone.id}
                            className="rounded-[20px] border border-[#e6ece0] bg-white p-3.5"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <Link
                                    href={`/proyek/${zone.id}`}
                                    className="group inline-flex items-start gap-1 text-xs font-bold text-[#12261f] hover:text-[#0f7a45]"
                                >
                                    <span>
                                        {zone.instansi} • {zone.jenisLabel}
                                    </span>
                                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#a4b3aa] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f7a45]" />
                                </Link>
                                <span
                                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${severityClass(zone.severity)}`}
                                >
                                    {zone.jarakM} m
                                </span>
                            </div>
                            <p className="mt-1 flex items-center gap-1 text-[11px] text-[#6d7f75]">
                                <MapPin className="size-3" />
                                {zone.ruasJalan} •{' '}
                                {formatShortDate(zone.tanggalMulai)} –{' '}
                                {formatShortDate(zone.tanggalSelesai)}
                            </p>
                            <p className="mt-1.5 text-[11px] font-semibold text-[#0f7a45]">
                                {zone.relasi}
                            </p>
                            {badgeLabel && (
                                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                    <ShieldAlert className="size-3" />
                                    {badgeLabel}
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function PdamFieldPanel({ panel }: { panel: ProjectFieldPanel }) {
    const [checkedItems, setCheckedItems] = useSessionState<string[]>(
        'sipakainge.dashboard.pdam.checklist',
        ['notify'],
    );

    const toggleCheck = (id: string) => {
        setCheckedItems((prev: string[]) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );
    };

    return (
        <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            <div className="rounded-[24px] bg-[#f7f9f3] p-4 sm:p-5">
                <div className="flex items-end justify-between gap-2">
                    <div>
                        <p className="text-[11px] font-semibold text-[#6d7f75]">
                            Kesiapan layanan
                        </p>
                        <h3 className="mt-0.5 text-base font-bold tracking-[-0.01em] text-[#12261f]">
                            Daftar periksa kontinuitas
                        </h3>
                    </div>
                    <span className="text-[11px] font-bold text-[#0f7a45] tabular-nums">
                        {checkedItems.length}/{PDAM_CHECKLIST.length}
                    </span>
                </div>
                <div className="mt-3">
                    <Checklist
                        items={PDAM_CHECKLIST}
                        checked={checkedItems}
                        onToggle={toggleCheck}
                    />
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-[#6d7f75]">
                    Siapkan pemberitahuan dan pengalihan pasokan sebelum
                    penggalian dimulai agar gangguan ke pelanggan tetap
                    terkendali.
                </p>
            </div>

            <div className="rounded-[24px] bg-[#f7f9f3] p-4 sm:p-5">
                <p className="text-[11px] font-semibold text-[#6d7f75]">
                    Radius 50 m
                </p>
                <NearbyZonesPanel
                    title="Aktivitas pihak lain di sekitar pipa"
                    description="Zona terpakai dan relasi jadwal terhadap proyek pipa ini."
                    zones={panel.nearbyZones}
                />
            </div>
        </div>
    );
}

function PlnFieldPanel({ panel }: { panel: ProjectFieldPanel }) {
    const [checkedItems, setCheckedItems] = useSessionState<string[]>(
        'sipakainge.dashboard.pln.checklist',
        ['clearance', 'outage'],
    );

    const toggleCheck = (id: string) => {
        setCheckedItems((prev: string[]) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );
    };

    return (
        <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            <div className="rounded-[24px] bg-[#f7f9f3] p-4 sm:p-5">
                <div className="flex items-end justify-between gap-2">
                    <div>
                        <p className="text-[11px] font-semibold text-[#6d7f75]">
                            Sebelum mulai
                        </p>
                        <h3 className="mt-0.5 text-base font-bold tracking-[-0.01em] text-[#12261f]">
                            Daftar periksa keselamatan K3
                        </h3>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                        <ShieldCheck className="size-3.5" />
                        {checkedItems.length}/{PLN_CHECKLIST.length}
                    </span>
                </div>
                <div className="mt-3">
                    <Checklist
                        items={PLN_CHECKLIST}
                        checked={checkedItems}
                        onToggle={toggleCheck}
                    />
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-[#6d7f75]">
                    Pastikan jarak aman, pemberitahuan gangguan terencana, dan
                    rencana pemulihan permukaan jalan sudah dikonfirmasi.
                </p>
            </div>

            <div className="rounded-[24px] bg-[#f7f9f3] p-4 sm:p-5">
                <p className="text-[11px] font-semibold text-[#6d7f75]">
                    Radius aman
                </p>
                <NearbyZonesPanel
                    title="Galian pihak lain di sekitar koridor"
                    description="Pantauan keselamatan galian berdekatan dengan jaringan listrik."
                    zones={panel.nearbyZones}
                    badgeLabel="Perlu koordinasi keselamatan"
                />
            </div>
        </div>
    );
}

function IspFieldPanel({
    panel,
    conflicts,
    projectId,
}: {
    panel: ProjectFieldPanel;
    conflicts: ConflictItem[];
    projectId: string;
}) {
    const [checkedItems, setCheckedItems] = useSessionState<string[]>(
        'sipakainge.dashboard.isp.checklist',
        ['duct'],
    );
    const [alignedToTarget, setAlignedToTarget] = useSessionState<boolean>(
        'sipakainge.dashboard.isp.aligned',
        false,
    );

    const toggleCheck = (id: string) => {
        setCheckedItems((prev: string[]) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );
    };

    return (
        <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div className="rounded-[24px] bg-[#f7f9f3] p-4 sm:p-5">
                <p className="text-[11px] font-semibold text-[#6d7f75]">
                    Peluang kolaborasi
                </p>
                <h3 className="mt-0.5 text-base font-bold tracking-[-0.01em] text-[#12261f]">
                    Menumpang galian (Dig Once)
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-[#6d7f75]">
                    Galian pihak lain yang berdekatan dengan rencana fiber optik
                    proyek {projectId}.
                </p>

                {panel.digOnceOpportunities.length === 0 ? (
                    <div className="mt-3 rounded-[20px] border border-[#e6ece0] bg-white">
                        <DashboardEmpty
                            title="Belum ada peluang menumpang galian"
                            description="Tidak ada galian pihak lain dalam radius 50 m dan 30 hari ke depan yang bisa disinkronkan."
                        />
                    </div>
                ) : (
                    <div className="mt-3 space-y-3">
                        {panel.digOnceOpportunities.map((opp) => {
                            const relatedConflict = conflicts.find(
                                (conflict) =>
                                    conflict.projectAId === opp.targetId ||
                                    conflict.projectBId === opp.targetId,
                            );

                            return (
                                <div
                                    key={opp.targetId}
                                    className="rounded-[20px] border border-[#e6ece0] bg-white p-4"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <p className="text-xs font-bold text-[#12261f]">
                                            {opp.instansi} ({opp.jenisLabel}) —{' '}
                                            {opp.ruasJalan}
                                        </p>
                                        <span className="shrink-0 rounded-full bg-violet-50 px-2.5 py-1 text-[10.5px] font-semibold text-violet-700">
                                            Jarak {opp.jarakM} m
                                        </span>
                                    </div>

                                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#6d7f75]">
                                        Jadwal {opp.instansi}:{' '}
                                        {formatShortDate(opp.targetMulai)} –{' '}
                                        {formatShortDate(opp.targetSelesai)} •
                                        Jadwal ISP saat ini:{' '}
                                        {alignedToTarget ? (
                                            <strong className="text-[#0f7a45]">
                                                {formatShortDate(
                                                    opp.targetMulai,
                                                )}{' '}
                                                –{' '}
                                                {formatShortDate(
                                                    opp.targetSelesai,
                                                )}{' '}
                                                (Simulasi gali bersama{' '}
                                                {opp.instansi})
                                            </strong>
                                        ) : (
                                            `${formatShortDate(opp.ownMulai)} – ${formatShortDate(opp.ownSelesai)} (jeda ${opp.gapHari} hari)`
                                        )}
                                    </p>

                                    <div className="mt-3 flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setAlignedToTarget(
                                                    (prev: boolean) => !prev,
                                                )
                                            }
                                            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-colors ${
                                                alignedToTarget
                                                    ? 'bg-[#e5f2e8] text-[#0f7a45] hover:bg-[#dcecdf]'
                                                    : 'bg-[#0f7a45] text-white hover:bg-[#0c6639]'
                                            }`}
                                        >
                                            {alignedToTarget
                                                ? 'Kembalikan ke jadwal awal'
                                                : `Simulasikan gali bersama ${opp.instansi}`}
                                        </button>
                                        {relatedConflict && (
                                            <Link
                                                href={`/konflik/${relatedConflict.id}`}
                                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f7a45] hover:underline"
                                            >
                                                Lihat koordinasi
                                                <ArrowUpRight className="size-3" />
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="rounded-[24px] bg-[#f7f9f3] p-4 sm:p-5">
                <div className="flex items-end justify-between gap-2">
                    <div>
                        <p className="text-[11px] font-semibold text-[#6d7f75]">
                            Sebelum pengajuan
                        </p>
                        <h3 className="mt-0.5 text-base font-bold tracking-[-0.01em] text-[#12261f]">
                            Kesiapan koordinasi
                        </h3>
                    </div>
                    <span className="text-[11px] font-bold text-[#0f7a45] tabular-nums">
                        {checkedItems.length}/{ISP_CHECKLIST.length}
                    </span>
                </div>
                <div className="mt-3">
                    <Checklist
                        items={ISP_CHECKLIST}
                        checked={checkedItems}
                        onToggle={toggleCheck}
                    />
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-[#6d7f75]">
                    Keputusan teknis tetap pada manusia. Koordinasikan jadwal
                    dan kesiapan ducting sebelum mengajukan izin.
                </p>
            </div>
        </div>
    );
}

export default function FieldWorkPanel({ panel, conflicts, projectId }: Props) {
    const meta = ROLE_META[panel.role];
    const Icon = meta.icon;

    return (
        <section
            id="pekerjaan-lapangan"
            className="dashboard-surface relative overflow-hidden p-5 sm:p-6"
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ccdc41] to-[#1bab65]"
            />
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                    <span
                        className="flex size-11 shrink-0 items-center justify-center rounded-2xl"
                        style={{
                            backgroundColor: `${meta.accent}1a`,
                            color: meta.accent,
                        }}
                    >
                        <Icon className="size-5" />
                    </span>
                    <div>
                        <p className="dashboard-kicker">
                            {meta.kicker} · {meta.label}
                        </p>
                        <h2 className="mt-0.5 text-lg font-bold tracking-[-0.02em] text-[#12261f]">
                            {meta.title}
                        </h2>
                        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#6d7f75]">
                            {meta.subtitle}
                        </p>
                    </div>
                </div>
                <span className="rounded-full bg-[#f1f6ea] px-3 py-1.5 text-[10.5px] font-semibold text-[#35483e]">
                    Panel khusus {meta.label}
                </span>
            </div>

            {panel.role === 'DINAS_PU' && <PuFieldPanel panel={panel} />}
            {panel.role === 'PDAM' && <PdamFieldPanel panel={panel} />}
            {panel.role === 'PLN' && <PlnFieldPanel panel={panel} />}
            {panel.role === 'ISP' && (
                <IspFieldPanel
                    panel={panel}
                    conflicts={conflicts}
                    projectId={projectId}
                />
            )}
        </section>
    );
}
