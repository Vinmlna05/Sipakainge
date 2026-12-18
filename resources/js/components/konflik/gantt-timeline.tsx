import { CalendarRange, Clock3 } from 'lucide-react';
import { useMemo } from 'react';
import type { ConflictDetailItem } from '@/types/sipakainge';

type Props = {
    conflict: ConflictDetailItem;
    today: string;
    simDate: string;
};

const DAY_MS = 86_400_000;

function parseIso(iso: string): Date {
    return new Date(`${iso}T12:00:00`);
}

function formatShort(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
    }).format(parseIso(iso));
}

function formatLong(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(parseIso(iso));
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
        (parseIso(later).getTime() - parseIso(earlier).getTime()) / DAY_MS,
    );
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

function instansiColor(instansi: string): string {
    switch (instansi) {
        case 'DINAS_PU':
            return '#e28a24';
        case 'PDAM':
            return '#0284c7';
        case 'PLN':
            return '#ca8a04';
        case 'ISP':
            return '#7c3aed';
        case 'PEMKOT':
        case 'ADMIN_PEMKOT':
            return '#0f7a45';
        default:
            return '#0f7a45';
    }
}

export default function GanttTimeline({ conflict, today, simDate }: Props) {
    const timeline = useMemo(() => {
        const allStarts = [
            conflict.projectA.tanggalMulai,
            conflict.projectB.tanggalMulai,
        ];
        const allEnds = [
            conflict.projectA.tanggalSelesai,
            conflict.projectB.tanggalSelesai,
        ];
        const rangeStart = addDays(allStarts.slice().sort()[0], -3);
        const rangeEnd = addDays(allEnds.slice().sort().slice(-1)[0], 3);
        const totalDays = Math.max(1, diffDays(rangeEnd, rangeStart) + 1);

        const pct = (date: string): number =>
            clamp((diffDays(date, rangeStart) / totalDays) * 100, 0, 100);

        const tickCount = 6;
        const ticks = Array.from({ length: tickCount }, (_, index) => {
            const offset = Math.round(
                (index / (tickCount - 1)) * (totalDays - 1),
            );
            return {
                date: addDays(rangeStart, offset),
                pct: clamp((offset / totalDays) * 100, 0, 100),
            };
        });

        const overlapStart =
            conflict.projectA.tanggalMulai >= conflict.projectB.tanggalMulai
                ? conflict.projectA.tanggalMulai
                : conflict.projectB.tanggalMulai;
        const overlapEnd =
            conflict.projectA.tanggalSelesai <= conflict.projectB.tanggalSelesai
                ? conflict.projectA.tanggalSelesai
                : conflict.projectB.tanggalSelesai;
        const hasOverlap = overlapStart <= overlapEnd;
        const overlapLeft = hasOverlap
            ? clamp(
                  (diffDays(overlapStart, rangeStart) / totalDays) * 100,
                  0,
                  100,
              )
            : 0;
        const overlapWidth = hasOverlap
            ? clamp(
                  ((diffDays(overlapEnd, overlapStart) + 1) / totalDays) * 100,
                  0.5,
                  100 - overlapLeft,
              )
            : 0;

        return {
            rangeStart,
            rangeEnd,
            totalDays,
            pct,
            ticks,
            hasOverlap,
            overlapStart,
            overlapEnd,
            overlapLeft,
            overlapWidth,
        };
    }, [conflict]);

    const agreed =
        conflict.status === 'DISEPAKATI' || conflict.status === 'TERSELESAIKAN';
    const rows = [
        { project: conflict.projectA, side: 'A' as const },
        { project: conflict.projectB, side: 'B' as const },
    ];
    const todayPct = timeline.pct(today);
    const simPct = timeline.pct(simDate);
    const simInside =
        simDate >= timeline.rangeStart && simDate <= timeline.rangeEnd;

    return (
        <section className="rounded-[28px] border border-[#e5ebdf] bg-white p-5 shadow-[0_24px_60px_-44px_rgba(16,45,37,0.4)] sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#eef4e8] text-[#0f7a45]">
                        <CalendarRange className="size-5" />
                    </span>
                    <div>
                        <h3 className="text-sm font-extrabold tracking-[-0.02em] text-[#12261f]">
                            Linimasa pekerjaan
                        </h3>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#6d7f75]">
                            Rentang {formatShort(timeline.rangeStart)} –{' '}
                            {formatShort(timeline.rangeEnd)} · segmen irisan
                            disorot
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f2f7ef] px-3 py-1.5 text-[10.5px] font-bold text-[#35483e]">
                        <Clock3 className="size-3.5 text-[#0f7a45]" />
                        {conflict.rangeLabel}
                    </span>
                </div>
            </div>

            <div className="mt-5 overflow-x-auto pb-1">
                <div className="min-w-[640px]">
                    <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-3">
                        <div aria-hidden="true" />
                        <div className="relative h-10">
                            {timeline.ticks.map((tick, index) => (
                                <span
                                    key={`${tick.date}-${index}`}
                                    className="absolute top-0 -translate-x-1/2 text-[10px] font-semibold whitespace-nowrap text-[#7d8e84]"
                                    style={{
                                        left: `${clamp(tick.pct, 4, 96)}%`,
                                    }}
                                >
                                    {formatShort(tick.date)}
                                </span>
                            ))}
                            <span
                                className="absolute bottom-0 z-10 inline-flex -translate-x-1/2 items-center rounded-full bg-[#0f7a45] px-2 py-0.5 text-[9px] font-bold whitespace-nowrap text-white shadow-sm"
                                style={{ left: `${clamp(todayPct, 6, 94)}%` }}
                            >
                                Hari ini
                            </span>
                            {simInside && simDate !== today && (
                                <span
                                    className="absolute top-4 z-10 inline-flex -translate-x-1/2 items-center rounded-full bg-[#2563eb] px-2 py-0.5 text-[9px] font-bold whitespace-nowrap text-white shadow-sm"
                                    style={{
                                        left: `${clamp(simPct, 6, 94)}%`,
                                    }}
                                >
                                    Simulasi
                                </span>
                            )}
                        </div>

                        {rows.map(({ project, side }) => {
                            const barLeft = timeline.pct(project.tanggalMulai);
                            const barRight = timeline.pct(
                                addDays(project.tanggalSelesai, 1),
                            );
                            const barWidth = Math.max(1.5, barRight - barLeft);
                            const stopped =
                                simDate > project.tanggalSelesai ||
                                simDate < project.tanggalMulai;
                            const accent = instansiColor(project.instansi);

                            return (
                                <div key={project.id} className="contents">
                                    <div className="flex flex-col justify-center rounded-2xl bg-[#f7f9f3] px-3 py-2.5">
                                        <span className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.04em] text-[#6d7f75] uppercase">
                                            <span
                                                className="flex size-4 items-center justify-center rounded-full text-[9px] font-extrabold text-white"
                                                style={{
                                                    backgroundColor: accent,
                                                }}
                                            >
                                                {side}
                                            </span>
                                            {project.instansiLabel}
                                        </span>
                                        <span
                                            className="mt-1 truncate text-[11.5px] font-bold text-[#12261f]"
                                            title={project.nama}
                                        >
                                            {project.nama}
                                        </span>
                                        <span className="mt-0.5 text-[10px] text-[#7d8e84]">
                                            {formatShort(project.tanggalMulai)}{' '}
                                            –{' '}
                                            {formatShort(
                                                project.tanggalSelesai,
                                            )}
                                        </span>
                                    </div>

                                    <div className="relative flex h-[72px] items-center overflow-hidden rounded-2xl bg-[#f5f8f1]">
                                        {timeline.ticks.map((tick, index) => (
                                            <span
                                                key={`${tick.date}-${index}`}
                                                aria-hidden="true"
                                                className="absolute inset-y-0 w-px bg-[#e5ede0]"
                                                style={{
                                                    left: `${tick.pct}%`,
                                                }}
                                            />
                                        ))}
                                        <span
                                            aria-hidden="true"
                                            className="absolute inset-y-0 z-20 w-[2px] bg-[#0f7a45]"
                                            style={{ left: `${todayPct}%` }}
                                        />
                                        {simInside && simDate !== today && (
                                            <span
                                                aria-hidden="true"
                                                className="absolute inset-y-0 z-20 w-[2px] border-l-2 border-dashed border-[#2563eb]"
                                                style={{ left: `${simPct}%` }}
                                            />
                                        )}

                                        <div
                                            className="absolute z-10 h-9 overflow-hidden rounded-full border border-white/60 shadow-[0_10px_22px_-14px_rgba(16,45,37,0.55)] transition-[filter,opacity] duration-300"
                                            style={{
                                                left: `${barLeft}%`,
                                                width: `${barWidth}%`,
                                                background:
                                                    stopped &&
                                                    simDate >
                                                        project.tanggalSelesai
                                                        ? 'repeating-linear-gradient(135deg,#cbd5e1,#cbd5e1 7px,#e2e8f0 7px,#e2e8f0 14px)'
                                                        : `linear-gradient(135deg, ${accent}, ${accent}cc)`,
                                                opacity: stopped ? 0.72 : 1,
                                            }}
                                            title={`${project.instansiLabel}: ${project.nama} (${project.tanggalMulai} s.d. ${project.tanggalSelesai})`}
                                        >
                                            <span className="flex h-full items-center justify-between gap-1 px-2.5 text-[9.5px] font-extrabold whitespace-nowrap text-white">
                                                <span className="truncate">
                                                    {project.instansiLabel}
                                                </span>
                                                {barWidth > 16 && (
                                                    <span className="hidden opacity-90 sm:inline">
                                                        {diffDays(
                                                            project.tanggalSelesai,
                                                            project.tanggalMulai,
                                                        ) + 1}{' '}
                                                        hari
                                                    </span>
                                                )}
                                            </span>
                                        </div>

                                        {timeline.hasOverlap && (
                                            <div
                                                className="absolute z-30 h-9 rounded-md border-2 border-white/80 transition-all duration-300"
                                                style={{
                                                    left: `${timeline.overlapLeft}%`,
                                                    width: `${timeline.overlapWidth}%`,
                                                    background: agreed
                                                        ? 'repeating-linear-gradient(135deg,#0f7a45,#0f7a45 6px,#189f5c 6px,#189f5c 12px)'
                                                        : 'repeating-linear-gradient(135deg,#b91c1c,#b91c1c 6px,#dc2626 6px,#dc2626 12px)',
                                                    boxShadow:
                                                        '0 0 0 3px rgba(220,38,38,0.14)',
                                                }}
                                                title={`Irisan ${formatLong(timeline.overlapStart)} – ${formatLong(timeline.overlapEnd)}`}
                                            />
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf2e8] pt-3 text-[10.5px] text-[#6d7f75]">
                <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                        <span className="h-[2px] w-4 bg-[#0f7a45]" />
                        Hari ini
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="h-0 w-4 border-t-2 border-dashed border-[#2563eb]" />
                        Tanggal simulasi
                    </span>
                    {timeline.hasOverlap && (
                        <span className="inline-flex items-center gap-1.5">
                            <span
                                className="h-2.5 w-4 rounded-sm"
                                style={{
                                    background: agreed ? '#0f7a45' : '#dc2626',
                                }}
                            />
                            Irisan {formatShort(timeline.overlapStart)} –{' '}
                            {formatShort(timeline.overlapEnd)}
                        </span>
                    )}
                </div>
                <span className="font-semibold text-[#35483e]">
                    {simDate === today
                        ? `Hari ini, ${formatLong(today)}`
                        : `Simulasi ${formatLong(simDate)}`}
                </span>
            </div>
        </section>
    );
}
