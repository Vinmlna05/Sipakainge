import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

export function DashboardEmpty({
    title,
    description,
}: {
    title: string;
    description: string;
}) {
    return (
        <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-[#eef3e8] text-[#54685d]">
                <Inbox className="size-4" />
            </span>
            <p className="text-base font-semibold text-[#12261f]">{title}</p>
            <p className="max-w-xs text-sm leading-relaxed text-[#54685d]">
                {description}
            </p>
        </div>
    );
}

const SKELETON_TITLE_WIDTHS = ['w-2/3', 'w-1/2', 'w-3/5', 'w-2/5'];
const SKELETON_META_WIDTHS = ['w-1/3', 'w-2/5', 'w-1/4', 'w-1/2'];

export function DashboardSkeleton({ rows = 3 }: { rows?: number }) {
    return (
        <div className="space-y-3" role="status" aria-label="Memuat data">
            {Array.from({ length: rows }).map((_, index) => (
                <div
                    key={index}
                    className="flex items-center gap-3 rounded-2xl border border-[#e6eee0] bg-white p-3"
                >
                    <div
                        aria-hidden="true"
                        className="skeleton-shimmer size-10 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                        <div
                            aria-hidden="true"
                            className={`skeleton-shimmer h-3 rounded-full ${SKELETON_TITLE_WIDTHS[index % SKELETON_TITLE_WIDTHS.length]}`}
                        />
                        <div
                            aria-hidden="true"
                            className={`skeleton-shimmer h-2 rounded-full ${SKELETON_META_WIDTHS[index % SKELETON_META_WIDTHS.length]}`}
                        />
                    </div>
                    <div
                        aria-hidden="true"
                        className="skeleton-shimmer hidden h-6 w-16 shrink-0 rounded-full sm:block"
                    />
                </div>
            ))}
        </div>
    );
}

export function DashboardError({
    message = 'Gagal memuat data. Coba lagi.',
    onRetry,
}: {
    message?: string;
    onRetry?: () => void;
}) {
    return (
        <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                <AlertCircle className="size-4" />
            </span>
            <p className="text-base font-semibold text-[#12261f]">{message}</p>
            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0f7a45] px-3.5 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#0c6639]"
                >
                    <RefreshCw className="size-3.5" />
                    Coba lagi
                </button>
            )}
        </div>
    );
}
