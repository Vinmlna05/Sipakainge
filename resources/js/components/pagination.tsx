import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useId, useState } from 'react';

type PaginationProps = {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    itemLabel?: string;
};

function pageItems(current: number, total: number): (number | 'ellipsis')[] {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages = [...new Set([1, total, current - 1, current, current + 1])]
        .filter((p) => p >= 1 && p <= total)
        .sort((a, b) => a - b);
    const items: (number | 'ellipsis')[] = [];

    pages.forEach((p, i) => {
        if (i > 0 && p - pages[i - 1] > 1) {
            items.push('ellipsis');
        }
        items.push(p);
    });

    return items;
}

export default function Pagination({
    page,
    pageSize,
    total,
    onPageChange,
    itemLabel = 'data',
}: PaginationProps) {
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const jumpId = useId();
    const [jump, setJump] = useState(String(safePage));

    useEffect(() => {
        setJump(String(safePage));
    }, [safePage]);

    const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
    const to = Math.min(total, safePage * pageSize);

    const goTo = (target: number) => {
        const next = Math.min(totalPages, Math.max(1, Math.trunc(target)));
        onPageChange(next);
        setJump(String(next));
    };

    const submitJump = (e: React.FormEvent) => {
        e.preventDefault();
        const parsed = Number(jump);
        if (!Number.isFinite(parsed)) {
            setJump(String(safePage));
            return;
        }
        goTo(parsed);
    };

    const btnBase =
        'inline-flex h-8 items-center justify-center gap-1 rounded-full border border-[#dce5d9] bg-white text-xs font-semibold text-[#102d25] transition-colors hover:border-[#1bab65] hover:text-[#0f7a45] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#dce5d9] disabled:hover:text-[#102d25]';

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-xs">
            <p className="text-[#566b61]">
                Menampilkan{' '}
                <span className="font-bold text-[#102d25] tabular-nums">
                    {from}–{to}
                </span>{' '}
                dari{' '}
                <span className="font-bold text-[#102d25] tabular-nums">
                    {total}
                </span>{' '}
                {itemLabel}
            </p>

            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={() => goTo(safePage - 1)}
                    disabled={safePage <= 1}
                    aria-label="Halaman sebelumnya"
                    className={`${btnBase} px-3`}
                >
                    <ChevronLeft className="size-3.5" />
                    <span className="hidden sm:inline">Sebelumnya</span>
                </button>

                <div className="flex items-center gap-1">
                    {pageItems(safePage, totalPages).map((item, idx) =>
                        item === 'ellipsis' ? (
                            <span
                                key={`ellipsis-${idx}`}
                                className="px-1 text-[#566b61]"
                            >
                                …
                            </span>
                        ) : (
                            <button
                                key={item}
                                type="button"
                                onClick={() => goTo(item)}
                                aria-label={`Halaman ${item}`}
                                aria-current={
                                    item === safePage ? 'page' : undefined
                                }
                                className={`${btnBase} w-8 tabular-nums ${
                                    item === safePage
                                        ? 'border-transparent bg-[#0f7a45] text-white hover:border-transparent hover:bg-[#0c6639] hover:text-white'
                                        : ''
                                }`}
                            >
                                {item}
                            </button>
                        ),
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => goTo(safePage + 1)}
                    disabled={safePage >= totalPages}
                    aria-label="Halaman berikutnya"
                    className={`${btnBase} px-3`}
                >
                    <span className="hidden sm:inline">Berikutnya</span>
                    <ChevronRight className="size-3.5" />
                </button>

                <form
                    onSubmit={submitJump}
                    className="flex items-center gap-1.5 rounded-full border border-[#dce5d9] bg-white py-1 pr-1 pl-2.5"
                >
                    <label
                        htmlFor={jumpId}
                        className="text-[11px] font-semibold whitespace-nowrap text-[#566b61]"
                    >
                        Ke hal.
                    </label>
                    <input
                        id={jumpId}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={totalPages}
                        value={jump}
                        onChange={(e) => setJump(e.target.value)}
                        aria-label="Lompat ke halaman"
                        className="h-6 w-11 rounded-md border border-[#dce5d9] bg-[#f6f8f1] px-1 text-center text-xs font-bold text-[#102d25] tabular-nums focus:border-[#1bab65] focus:bg-white focus:outline-none"
                    />
                    <button
                        type="submit"
                        className="h-6 rounded-md bg-[#edf4e8] px-2 text-[11px] font-bold text-[#0f7a45] transition-colors hover:bg-[#dcecd3]"
                    >
                        Pergi
                    </button>
                </form>
            </div>
        </div>
    );
}
