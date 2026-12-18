import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    AlertTriangle,
    ExternalLink,
    FolderKanban,
    History,
    LayoutGrid,
    ShieldCheck,
    Sparkles,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { NavItem, User } from '@/types';

const OPERATIONAL_NAV: NavItem[] = [
    {
        title: 'Ringkasan',
        href: dashboard(),
        icon: LayoutGrid,
    },
    {
        title: 'Rencana proyek',
        href: '/proyek',
        icon: FolderKanban,
    },
    {
        title: 'Deteksi konflik',
        href: '/konflik',
        icon: AlertTriangle,
    },
    {
        title: 'Rekomendasi AI',
        href: '/rekomendasi',
        icon: Sparkles,
    },
];

const SUPER_ADMIN_NAV: NavItem[] = [
    {
        title: 'Ringkasan',
        href: '/superadmin',
        icon: LayoutGrid,
    },
    {
        title: 'Pengguna',
        href: '/superadmin/pengguna',
        icon: Users,
    },
    {
        title: 'Peran & akses',
        href: '/superadmin/peran',
        icon: ShieldCheck,
    },
    {
        title: 'Aktivitas login',
        href: '/superadmin/aktivitas-login',
        icon: History,
    },
];

export function AppSidebar() {
    const { auth } = usePage<{ auth: { user?: User | null } }>().props;
    const isSuperAdmin = auth.user?.role === 'SUPER_ADMIN';
    const navItems = isSuperAdmin ? SUPER_ADMIN_NAV : OPERATIONAL_NAV;
    const homeHref = isSuperAdmin ? '/superadmin' : dashboard();

    return (
        <Sidebar
            collapsible="icon"
            variant="sidebar"
            className="border-r border-[#e4ece0] bg-[#f6f8f1]"
        >
            <SidebarHeader className="border-b border-[#e4ece0]/80 pb-3">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={homeHref} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="pt-2">
                <NavMain items={navItems} />

                {!isSuperAdmin && (
                    <div className="mt-3 px-4 group-data-[collapsible=icon]:hidden">
                        <a
                            href="/publik"
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between border-t border-[#e4ece0] pt-3 text-xs font-semibold text-[#0f7a45] transition-colors hover:text-[#0a5a32]"
                        >
                            <span className="inline-flex items-center gap-2">
                                <Activity className="size-3.5" />
                                <span>Portal publik</span>
                            </span>
                            <ExternalLink className="size-3.5 opacity-70" />
                        </a>
                    </div>
                )}
            </SidebarContent>

            <SidebarFooter className="gap-2 border-t border-[#e4ece0]/80 pt-2">
                <div className="mx-2 flex items-center gap-2 px-2 py-1 text-[11px] font-medium text-[#566b61] group-data-[collapsible=icon]:hidden">
                    <span className="size-1.5 shrink-0 rounded-full bg-[#1bab65]" />
                    <span className="truncate">Mode demo • Data simulasi</span>
                </div>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
