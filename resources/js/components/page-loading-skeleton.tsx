import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { pakaiTransisi } from '@/lib/pembuka';

type SkeletonVariant = 'app' | 'auth';

const AUTH_PATH =
    /^\/(login|forgot-password|reset-password|verify-email|confirm-password)(\/|$)/;
const SHOW_DELAY = 120;
const MIN_VISIBLE = 220;

function Shimmer({ className }: { className: string }) {
    return (
        <div aria-hidden="true" className={`skeleton-shimmer ${className}`} />
    );
}

function AppRouteSkeleton() {
    return (
        <div className="flex min-h-svh w-full bg-background">
            <aside className="hidden w-64 shrink-0 flex-col gap-6 border-r border-border bg-card p-5 lg:flex">
                <div className="flex items-center gap-2.5">
                    <Shimmer className="size-9 rounded-xl" />
                    <div className="space-y-1.5">
                        <Shimmer className="h-3 w-24 rounded-full" />
                        <Shimmer className="h-2 w-16 rounded-full" />
                    </div>
                </div>

                <div className="space-y-2">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <Shimmer
                            key={index}
                            className="h-10 w-full rounded-2xl"
                        />
                    ))}
                </div>

                <div className="mt-auto flex items-center gap-2.5 rounded-2xl border border-border p-3">
                    <Shimmer className="size-9 rounded-full" />
                    <div className="flex-1 space-y-1.5">
                        <Shimmer className="h-2.5 w-24 rounded-full" />
                        <Shimmer className="h-2 w-16 rounded-full" />
                    </div>
                </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <Shimmer className="size-9 rounded-xl lg:hidden" />
                        <div className="space-y-1.5">
                            <Shimmer className="h-3 w-28 rounded-full" />
                            <Shimmer className="h-2 w-20 rounded-full" />
                        </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <Shimmer className="hidden h-9 w-40 rounded-full sm:block" />
                        <Shimmer className="size-9 rounded-full" />
                    </div>
                </header>

                <main className="flex-1 space-y-5 p-4 sm:p-6">
                    <section className="rounded-[26px] border border-border bg-card p-5 sm:p-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="space-y-2.5">
                                <Shimmer className="h-3 w-28 rounded-full" />
                                <Shimmer className="h-8 w-56 max-w-full rounded-full" />
                                <Shimmer className="h-3 w-72 max-w-full rounded-full" />
                            </div>
                            <Shimmer className="h-10 w-36 rounded-full" />
                        </div>
                    </section>

                    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div
                                key={index}
                                className="rounded-2xl border border-border bg-card p-4"
                            >
                                <Shimmer className="h-2.5 w-20 rounded-full" />
                                <Shimmer className="mt-3 h-7 w-16 rounded-full" />
                                <Shimmer className="mt-3 h-2 w-28 rounded-full" />
                            </div>
                        ))}
                    </section>

                    <section className="rounded-[26px] border border-border bg-card p-5 sm:p-6">
                        <div className="flex items-center justify-between gap-4">
                            <Shimmer className="h-4 w-36 rounded-full" />
                            <Shimmer className="h-8 w-24 rounded-full" />
                        </div>

                        <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
                            <div className="space-y-3">
                                {Array.from({ length: 4 }).map((_, index) => (
                                    <div
                                        key={index}
                                        className="flex items-center gap-3 rounded-2xl border border-border p-3"
                                    >
                                        <Shimmer className="size-9 shrink-0 rounded-xl" />
                                        <div className="flex-1 space-y-2">
                                            <Shimmer className="h-3 w-2/3 rounded-full" />
                                            <Shimmer className="h-2 w-1/3 rounded-full" />
                                        </div>
                                        <Shimmer className="h-6 w-16 shrink-0 rounded-full" />
                                    </div>
                                ))}
                            </div>

                            <div className="space-y-3 rounded-2xl border border-border p-4">
                                <Shimmer className="h-3 w-28 rounded-full" />
                                <Shimmer className="h-32 w-full rounded-2xl" />
                                <Shimmer className="h-2.5 w-full rounded-full" />
                                <Shimmer className="h-2.5 w-4/5 rounded-full" />
                                <Shimmer className="h-2.5 w-2/3 rounded-full" />
                            </div>
                        </div>
                    </section>
                </main>
            </div>
        </div>
    );
}

function AuthRouteSkeleton() {
    return (
        <div className="flex min-h-svh items-center justify-center bg-background p-4 sm:p-8">
            <div className="w-full max-w-[1040px] rounded-[30px] border border-border bg-gradient-to-br from-[#d9ec5c] via-[#7cd057] to-[#1bab65] p-4 sm:p-6">
                <div className="flex min-h-[520px] items-stretch justify-end overflow-hidden rounded-[24px]">
                    <div className="hidden flex-1 flex-col justify-between p-10 lg:flex">
                        <Shimmer className="h-8 w-40 rounded-full" />
                        <div className="space-y-3">
                            <Shimmer className="h-10 w-2/3 rounded-full" />
                            <Shimmer className="h-10 w-1/2 rounded-full" />
                            <Shimmer className="h-3 w-3/4 rounded-full" />
                        </div>
                        <Shimmer className="h-48 w-full rounded-3xl" />
                    </div>

                    <div className="w-full rounded-[24px] bg-card p-7 shadow-xl sm:p-10 lg:w-[410px] lg:shrink-0">
                        <Shimmer className="mx-auto size-8 rounded-xl" />
                        <Shimmer className="mx-auto mt-5 h-8 w-36 rounded-full" />
                        <div className="mt-7 space-y-4">
                            <div className="space-y-2">
                                <Shimmer className="ml-2 h-2.5 w-16 rounded-full" />
                                <Shimmer className="h-11 w-full rounded-full" />
                            </div>
                            <div className="space-y-2">
                                <Shimmer className="ml-2 h-2.5 w-20 rounded-full" />
                                <Shimmer className="h-11 w-full rounded-full" />
                            </div>
                            <div className="flex items-center justify-between px-1">
                                <Shimmer className="h-4 w-24 rounded-full" />
                                <Shimmer className="h-3 w-20 rounded-full" />
                            </div>
                            <Shimmer className="h-11 w-full rounded-full" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function PageLoadingSkeleton() {
    const [variant, setVariant] = useState<SkeletonVariant | null>(null);
    const visibleAtRef = useRef(0);
    const showTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const start = (tujuan: string) => {
            if (showTimerRef.current) {
                clearTimeout(showTimerRef.current);
            }
            if (hideTimerRef.current) {
                clearTimeout(hideTimerRef.current);
                hideTimerRef.current = null;
            }

            const nextVariant: SkeletonVariant = AUTH_PATH.test(tujuan)
                ? 'auth'
                : 'app';

            showTimerRef.current = setTimeout(() => {
                visibleAtRef.current = Date.now();
                setVariant(nextVariant);
            }, SHOW_DELAY);
        };

        const stop = () => {
            if (showTimerRef.current) {
                clearTimeout(showTimerRef.current);
                showTimerRef.current = null;
            }
            if (!visibleAtRef.current) {
                return;
            }

            const elapsed = Date.now() - visibleAtRef.current;
            const remaining = Math.max(0, MIN_VISIBLE - elapsed);

            hideTimerRef.current = setTimeout(() => {
                visibleAtRef.current = 0;
                setVariant(null);
            }, remaining);
        };

        // Polling berjalan di belakang layar dan tidak boleh menutupi halaman.
        const removeStart = router.on('start', (event) => {
            const { visit } = event.detail;

            // Halaman warga memakai transisi lingkaran.
            if (!visit.async && !pakaiTransisi(visit)) {
                start(visit.url.pathname);
            }
        });
        const removeFinish = router.on('finish', (event) => {
            if (!event.detail.visit.async) {
                stop();
            }
        });
        const removeError = router.on('error', stop);
        const removeCancel = router.on('cancel', stop);

        return () => {
            removeStart();
            removeFinish();
            removeError();
            removeCancel();
            if (showTimerRef.current) {
                clearTimeout(showTimerRef.current);
            }
            if (hideTimerRef.current) {
                clearTimeout(hideTimerRef.current);
            }
        };
    }, []);

    if (!variant) {
        return null;
    }

    return (
        <div
            role="status"
            aria-live="polite"
            aria-label="Memuat halaman"
            data-lenis-prevent
            className="page-loading-overlay fixed inset-0 z-[200] overflow-auto bg-background"
        >
            {variant === 'auth' ? <AuthRouteSkeleton /> : <AppRouteSkeleton />}
            <span className="sr-only">Memuat halaman…</span>
        </div>
    );
}
