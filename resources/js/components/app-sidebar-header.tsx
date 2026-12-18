import { router, usePage } from '@inertiajs/react';
import { Bell } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { terbaca as tandaiTerbaca } from '@/routes/notifikasi';
import type { BreadcrumbItem as BreadcrumbItemType, User } from '@/types';
import type { NotificationItem } from '@/types/sipakainge';

const ROLE_LABELS: Record<string, string> = {
    ADMIN_PEMKOT: 'Admin Pemkot',
    DINAS_PU: 'Dinas PU',
    PDAM: 'PDAM',
    PLN: 'PLN',
    ISP: 'ISP',
    SUPER_ADMIN: 'Super Admin',
};

const ROLE_DOT: Record<string, string> = {
    ADMIN_PEMKOT: 'bg-[#1bab65]',
    DINAS_PU: 'bg-amber-600',
    PDAM: 'bg-sky-600',
    PLN: 'bg-yellow-500',
    ISP: 'bg-violet-600',
    SUPER_ADMIN: 'bg-[#102d25]',
};

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const page = usePage<{
        auth: { user?: User | null };
        notifications?: NotificationItem[];
    }>();
    const role = page.props.auth?.user?.role ?? 'ADMIN_PEMKOT';
    const isSuperAdmin = role === 'SUPER_ADMIN';
    const notifications = page.props.notifications ?? [];
    const unreadCount = notifications.filter((n) => n.unread).length;

    return (
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#e4ece0] bg-white px-5 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-6">
            <div className="flex items-center gap-2.5">
                <SidebarTrigger className="-ml-1 text-[#102d25] hover:bg-[#f6f8f1]" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap text-[#102d25]">
                    <span
                        className={`size-2 rounded-full ${ROLE_DOT[role] ?? 'bg-[#1bab65]'}`}
                    />
                    <span>{ROLE_LABELS[role] ?? role}</span>
                </span>

                {!isSuperAdmin && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                type="button"
                                aria-label="Notifikasi"
                                className="relative flex size-8 cursor-pointer items-center justify-center rounded-full text-[#102d25] transition-colors hover:bg-[#f6f8f1] focus-visible:ring-2 focus-visible:ring-[#1bab65] focus-visible:outline-none"
                            >
                                <Bell className="size-4" />
                                {unreadCount > 0 && (
                                    <span className="absolute top-0.5 right-0.5 flex size-[18px] items-center justify-center rounded-full bg-[#0f7a45] text-[13px] font-bold text-white">
                                        {unreadCount}
                                    </span>
                                )}
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            align="end"
                            className="w-80 rounded-xl border border-[#dce5d9] bg-white p-2 shadow-lg"
                        >
                            <div className="flex items-center justify-between border-b border-[#e4ece0] px-2.5 py-2">
                                <span className="text-sm font-bold tracking-wide text-[#102d25]">
                                    Notifikasi
                                </span>
                                {unreadCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.post(
                                                tandaiTerbaca().url,
                                                {},
                                                {
                                                    preserveScroll: true,
                                                    preserveState: true,
                                                    async: true,
                                                    only: ['notifications'],
                                                },
                                            )
                                        }
                                        className="cursor-pointer text-xs font-semibold text-[#0f7a45] hover:underline"
                                    >
                                        Tandai terbaca
                                    </button>
                                )}
                            </div>
                            <div className="divide-y divide-[#ebf1e8]">
                                {notifications.length === 0 ? (
                                    <p className="px-2.5 py-4 text-center text-sm text-[#566b61]">
                                        Belum ada notifikasi.
                                    </p>
                                ) : (
                                    notifications.map((item) => (
                                        <div
                                            key={item.id}
                                            className={`px-2.5 py-2.5 text-sm ${
                                                item.unread
                                                    ? 'font-medium text-[#102d25]'
                                                    : 'text-[#566b61]'
                                            }`}
                                        >
                                            <p className="leading-snug">
                                                {item.pesan}
                                            </p>
                                            <span className="mt-1 block text-[13px] text-[#566b61]">
                                                {item.waktu}
                                            </span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>
        </header>
    );
}
