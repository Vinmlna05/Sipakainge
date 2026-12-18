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
            <span className="flex size-10 items-center justify-center rounded-2xl bg-[#eef3e8] text-[#6d7f75]">
                <Inbox className="size-4" />
            </span>
            <p className="text-sm font-semibold text-[#12261f]">{title}</p>
            <p className="max-w-xs text-xs leading-relaxed text-[#6d7f75]">
                {description}
            </p>
        </div>
    );
}

export function DashboardSkeleton({ rows = 3 }: { rows?: number }) {
    return (
        <div className="space-y-3" aria-hidden="true">
            {Array.from({ length: rows }).map((_, index) => (
                <div
                    key={index}
                    className="h-14 animate-pulse rounded-2xl bg-[#eef3e8]"
                />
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
            <p className="text-sm font-semibold text-[#12261f]">{message}</p>
            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0f7a45] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0c6639]"
                >
                    <RefreshCw className="size-3.5" />
                    Coba lagi
                </button>
            )}
        </div>
    );
}
