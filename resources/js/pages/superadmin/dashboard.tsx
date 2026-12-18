import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Check,
    History,
    Monitor,
    Plus,
    Search,
    ShieldCheck,
    Smartphone,
    UserCheck,
    UserX,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import MetricStrip from '@/components/dashboard/metric-strip';
import InputError from '@/components/input-error';
import Pagination from '@/components/pagination';
import RevealTitle from '@/components/reveal-title';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { User, UserRoleCode } from '@/types';
import type {
    ManagedUserItem,
    SuperAdminProps,
    SuperAdminSection,
} from '@/types/sipakainge';

const SECTION_TABS: { key: SuperAdminSection; label: string; href: string }[] =
    [
        { key: 'ringkasan', label: 'Ringkasan', href: '/superadmin' },
        {
            key: 'pengguna',
            label: 'Pengguna & peran',
            href: '/superadmin/pengguna',
        },
        {
            key: 'aktivitas',
            label: 'Aktivitas login',
            href: '/superadmin/aktivitas-login',
        },
        {
            key: 'peran',
            label: 'Matriks hak akses',
            href: '/superadmin/peran',
        },
    ];

const USERS_PAGE_SIZE = 5;
const EVENTS_PAGE_SIZE = 5;

const ACCESS_MATRIX: {
    capability: string;
    masyarakat: string;
    admin: string;
    dinasPu: string;
    utilitas: string;
    superAdmin: string;
}[] = [
    {
        capability: 'Portal publik & landing warga',
        masyarakat: 'Baca berizin',
        admin: 'Pratinjau',
        dinasPu: 'Baca',
        utilitas: 'Baca',
        superAdmin: 'Tidak terkait',
    },
    {
        capability: 'Detail proyek & validasi izin',
        masyarakat: 'Tidak',
        admin: 'Semua + Izin',
        dinasPu: 'Milik sendiri',
        utilitas: 'Milik sendiri',
        superAdmin: 'Ditolak (403)',
    },
    {
        capability: 'Zona terpakai instansi lain',
        masyarakat: 'Tidak',
        admin: 'Penuh',
        dinasPu: 'Terbatas',
        utilitas: 'Terbatas',
        superAdmin: 'Ditolak (403)',
    },
    {
        capability: 'Tinjauan teknis jalan & aspal',
        masyarakat: 'Tidak',
        admin: 'Baca',
        dinasPu: 'Tulis',
        utilitas: 'Baca konflik',
        superAdmin: 'Ditolak (403)',
    },
    {
        capability: 'Kelola akun, peran & login log',
        masyarakat: 'Tidak',
        admin: 'Tidak',
        dinasPu: 'Tidak',
        utilitas: 'Tidak',
        superAdmin: 'Penuh',
    },
];

export default function SuperAdminDashboard({
    activeSection,
    stats,
    alerts,
    users,
    roles,
    loginEvents,
    roleAudits,
}: SuperAdminProps) {
    const { auth } = usePage<{ auth: { user?: User | null } }>().props;
    const currentUserId = auth.user?.id;

    const [userSearch, setUserSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState<string>('SEMUA');
    const [userPage, setUserPage] = useState(1);
    const [eventRoleFilter, setEventRoleFilter] = useState<string>('SEMUA');
    const [eventStatusFilter, setEventStatusFilter] = useState<string>('SEMUA');
    const [eventPage, setEventPage] = useState(1);

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [editingUser, setEditingUser] = useState<ManagedUserItem | null>(
        null,
    );
    const [editRole, setEditRole] = useState<UserRoleCode>('PDAM');
    const [editActive, setEditActive] = useState<boolean>(true);
    const [editError, setEditError] = useState<string | null>(null);
    const [savingEdit, setSavingEdit] = useState(false);

    const createForm = useForm({
        name: '',
        email: '',
        role: 'PDAM' as UserRoleCode,
        password: '',
    });

    const filteredUsers = useMemo(() => {
        const q = userSearch.trim().toLowerCase();
        return users.filter((u) => {
            if (roleFilter !== 'SEMUA' && u.role !== roleFilter) {
                return false;
            }
            if (!q) {
                return true;
            }
            return (
                u.name.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                u.roleLabel.toLowerCase().includes(q)
            );
        });
    }, [users, userSearch, roleFilter]);

    const filteredEvents = useMemo(() => {
        return loginEvents.filter((ev) => {
            if (eventRoleFilter !== 'SEMUA' && ev.role !== eventRoleFilter) {
                return false;
            }
            if (
                eventStatusFilter !== 'SEMUA' &&
                ev.status !== eventStatusFilter
            ) {
                return false;
            }
            return true;
        });
    }, [loginEvents, eventRoleFilter, eventStatusFilter]);

    const totalUserPages = Math.max(
        1,
        Math.ceil(filteredUsers.length / USERS_PAGE_SIZE),
    );
    const safeUserPage = Math.min(userPage, totalUserPages);
    const pagedUsers = useMemo(
        () =>
            filteredUsers.slice(
                (safeUserPage - 1) * USERS_PAGE_SIZE,
                safeUserPage * USERS_PAGE_SIZE,
            ),
        [filteredUsers, safeUserPage],
    );

    const totalEventPages = Math.max(
        1,
        Math.ceil(filteredEvents.length / EVENTS_PAGE_SIZE),
    );
    const safeEventPage = Math.min(eventPage, totalEventPages);
    const pagedEvents = useMemo(
        () =>
            filteredEvents.slice(
                (safeEventPage - 1) * EVENTS_PAGE_SIZE,
                safeEventPage * EVENTS_PAGE_SIZE,
            ),
        [filteredEvents, safeEventPage],
    );

    const openEditModal = (u: ManagedUserItem) => {
        setEditingUser(u);
        setEditRole(u.role);
        setEditActive(u.isActive);
        setEditError(null);
    };

    const submitCreateUser = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post('/superadmin/users', {
            preserveScroll: true,
            onSuccess: () => {
                createForm.reset();
                setShowCreateModal(false);
            },
        });
    };

    const submitEditUser = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser) {
            return;
        }
        setSavingEdit(true);
        setEditError(null);

        router.patch(
            `/superadmin/users/${editingUser.id}`,
            {
                role: editRole,
                is_active: editActive,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingUser(null);
                },
                onError: (errors) => {
                    setEditError(
                        errors.role ??
                            errors.is_active ??
                            'Gagal memperbarui pengguna.',
                    );
                },
                onFinish: () => setSavingEdit(false),
            },
        );
    };

    const showOverview = activeSection === 'ringkasan';
    const showUsers =
        activeSection === 'ringkasan' || activeSection === 'pengguna';
    const showActivity =
        activeSection === 'ringkasan' || activeSection === 'aktivitas';
    const showRoles = activeSection === 'peran';

    return (
        <>
            <Head title="Super Admin • Tata Kelola Akses" />

            <div className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-6 px-5 py-6 sm:px-8">
                {/* Header */}
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-[#0f7a45] uppercase">
                            <span className="h-[3px] w-6 rounded-full bg-gradient-to-r from-[#ccdc41] to-[#1bab65]" />
                            <span>
                                Pemisahan Tugas • Tanpa Akses Data Proyek
                            </span>
                        </div>
                        <RevealTitle
                            as="h1"
                            className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#102d25] sm:text-[28px]"
                        >
                            Tata kelola pengguna & keamanan akses
                        </RevealTitle>
                    </div>

                    <Button
                        type="button"
                        onClick={() => setShowCreateModal(true)}
                        className="h-10 cursor-pointer rounded-full bg-[#0f7a45] px-5 text-sm font-semibold text-white hover:bg-[#0c6639]"
                    >
                        <Plus className="size-4" />
                        <span>Tambah pengguna</span>
                    </Button>
                </div>

                {/* Underline Section Navigation */}
                <nav
                    aria-label="Navigasi Super Admin"
                    className="flex items-center gap-6 overflow-x-auto border-b border-[#e4ece0]"
                >
                    {SECTION_TABS.map((tab) => {
                        const active = activeSection === tab.key;
                        return (
                            <Link
                                key={tab.key}
                                href={tab.href}
                                preserveScroll
                                className={`border-b-2 pb-3 text-xs font-bold whitespace-nowrap transition-colors ${
                                    active
                                        ? 'border-[#0f7a45] text-[#0f7a45]'
                                        : 'border-transparent text-[#566b61] hover:text-[#102d25]'
                                }`}
                            >
                                {tab.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* Metric Strip */}
                <MetricStrip
                    items={[
                        {
                            label: 'Total pengguna',
                            value: stats.totalUsers,
                            hint: `${stats.activeSuperAdmins} Super Admin aktif`,
                        },
                        {
                            label: 'Akun aktif',
                            value: stats.activeUsers,
                            dotColor: '#1bab65',
                            hint: 'Dapat masuk ke sistem',
                        },
                        {
                            label: 'Akun nonaktif',
                            value: stats.inactiveUsers,
                            dotColor: '#94a3b8',
                            hint: 'Akses login diblokir',
                        },
                        {
                            label: 'Login 24 jam',
                            value: stats.logins24h,
                            dotColor:
                                stats.failedLogins24h > 0
                                    ? '#dc2626'
                                    : '#1bab65',
                            hint: `${stats.failedLogins24h} percobaan gagal`,
                        },
                    ]}
                />

                {/* Overview Alerts */}
                {showOverview && alerts.length > 0 && (
                    <section className="space-y-2">
                        <h2 className="text-xs font-bold tracking-wider text-[#566b61] uppercase">
                            Perlu perhatian
                        </h2>
                        <div className="divide-y divide-[#e4ece0] border-y border-[#e4ece0]">
                            {alerts.map((alert) => (
                                <div
                                    key={alert.id}
                                    className="flex items-start gap-3 py-3 text-xs"
                                >
                                    <AlertTriangle
                                        className={`mt-0.5 size-4 shrink-0 ${
                                            alert.severity === 'alert'
                                                ? 'text-red-600'
                                                : alert.severity === 'warn'
                                                  ? 'text-amber-600'
                                                  : 'text-[#0f7a45]'
                                        }`}
                                    />
                                    <div>
                                        <p className="font-bold text-[#102d25]">
                                            {alert.title}
                                        </p>
                                        <p className="mt-0.5 text-[#566b61]">
                                            {alert.detail}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Users & Role Management */}
                {showUsers && (
                    <section className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm font-bold text-[#102d25]">
                                    Daftar pengguna & penetapan peran
                                </h2>
                                <p className="text-xs text-[#566b61]">
                                    Perubahan peran mencabut sesi aktif target
                                    dan dicatat di audit peran
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                                <select
                                    value={roleFilter}
                                    onChange={(e) => {
                                        setRoleFilter(e.target.value);
                                        setUserPage(1);
                                    }}
                                    aria-label="Filter peran pengguna"
                                    className="h-9 rounded-full border border-[#dce5d9] bg-white px-3.5 text-xs font-semibold text-[#102d25] focus:border-[#1bab65] focus:outline-none"
                                >
                                    <option value="SEMUA">Semua peran</option>
                                    {roles.map((r) => (
                                        <option key={r.value} value={r.value}>
                                            {r.label}
                                        </option>
                                    ))}
                                </select>

                                <div className="relative w-56">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#566b61]" />
                                    <Input
                                        value={userSearch}
                                        onChange={(e) => {
                                            setUserSearch(e.target.value);
                                            setUserPage(1);
                                        }}
                                        placeholder="Cari nama atau email..."
                                        className="h-9 rounded-full border-[#dce5d9] bg-[#f6f8f1] pl-8 text-xs text-[#102d25] placeholder:text-[#566b61] focus-visible:border-[#1bab65] focus-visible:bg-white focus-visible:ring-[#1bab65]/20"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto border-t border-[#e4ece0]">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-[#e4ece0] text-[11px] font-bold tracking-wider text-[#566b61] uppercase">
                                    <tr>
                                        <th className="py-3 pr-4">Pengguna</th>
                                        <th className="px-4 py-3">Peran</th>
                                        <th className="px-4 py-3">Instansi</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">
                                            Login terakhir
                                        </th>
                                        <th className="py-3 pl-4 text-right">
                                            Kelola
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#ebf1e8]">
                                    {pagedUsers.map((u) => {
                                        const isSelf = u.id === currentUserId;
                                        return (
                                            <tr
                                                key={u.id}
                                                className="transition-colors hover:bg-[#f6f8f1]/70"
                                            >
                                                <td className="py-3.5 pr-4">
                                                    <p className="font-bold text-[#102d25]">
                                                        {u.name}{' '}
                                                        {isSelf && (
                                                            <span className="ml-1 text-[10px] font-semibold text-[#0f7a45]">
                                                                (Anda)
                                                            </span>
                                                        )}
                                                    </p>
                                                    <p className="text-[11px] text-[#566b61]">
                                                        {u.email}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3.5 font-semibold text-[#102d25]">
                                                    {u.roleLabel}
                                                </td>
                                                <td className="px-4 py-3.5 text-[#566b61]">
                                                    {u.instansi ?? '—'}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 font-semibold ${
                                                            u.isActive
                                                                ? 'text-[#0f7a45]'
                                                                : 'text-slate-500'
                                                        }`}
                                                    >
                                                        {u.isActive ? (
                                                            <UserCheck className="size-3.5" />
                                                        ) : (
                                                            <UserX className="size-3.5" />
                                                        )}
                                                        <span>
                                                            {u.isActive
                                                                ? 'Aktif'
                                                                : 'Nonaktif'}
                                                        </span>
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5 text-[#566b61]">
                                                    {u.lastLoginFormatted}
                                                </td>
                                                <td className="py-3.5 pl-4 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openEditModal(u)
                                                        }
                                                        disabled={isSelf}
                                                        className="cursor-pointer text-xs font-semibold text-[#0f7a45] hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
                                                    >
                                                        {isSelf
                                                            ? 'Terkunci'
                                                            : 'Ubah peran'}
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <Pagination
                            page={safeUserPage}
                            pageSize={USERS_PAGE_SIZE}
                            total={filteredUsers.length}
                            onPageChange={setUserPage}
                            itemLabel="pengguna"
                        />
                    </section>
                )}

                {/* Login Activity Log (Privacy Masked IP) */}
                {showActivity && (
                    <section className="grid gap-8 pt-2 lg:grid-cols-12">
                        <div className="space-y-3 lg:col-span-8">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <History className="size-4 text-[#0f7a45]" />
                                    <h2 className="text-sm font-bold text-[#102d25]">
                                        Riwayat aktivitas login
                                    </h2>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <select
                                        value={eventRoleFilter}
                                        onChange={(e) => {
                                            setEventRoleFilter(e.target.value);
                                            setEventPage(1);
                                        }}
                                        aria-label="Filter peran aktivitas login"
                                        className="h-8 rounded-full border border-[#dce5d9] bg-white px-3 text-xs font-semibold text-[#102d25] focus:border-[#1bab65] focus:outline-none"
                                    >
                                        <option value="SEMUA">
                                            Semua peran
                                        </option>
                                        {roles.map((r) => (
                                            <option
                                                key={r.value}
                                                value={r.value}
                                            >
                                                {r.label}
                                            </option>
                                        ))}
                                    </select>
                                    <select
                                        value={eventStatusFilter}
                                        onChange={(e) => {
                                            setEventStatusFilter(
                                                e.target.value,
                                            );
                                            setEventPage(1);
                                        }}
                                        aria-label="Filter status login"
                                        className="h-8 rounded-full border border-[#dce5d9] bg-white px-3 text-xs font-semibold text-[#102d25] focus:border-[#1bab65] focus:outline-none"
                                    >
                                        <option value="SEMUA">
                                            Semua status
                                        </option>
                                        <option value="BERHASIL">
                                            Berhasil
                                        </option>
                                        <option value="GAGAL">Gagal</option>
                                    </select>
                                </div>
                            </div>

                            <div className="overflow-x-auto border-t border-[#e4ece0]">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b border-[#e4ece0] text-[11px] font-bold tracking-wider text-[#566b61] uppercase">
                                        <tr>
                                            <th className="py-3 pr-4">Waktu</th>
                                            <th className="px-4 py-3">
                                                Pengguna
                                            </th>
                                            <th className="px-4 py-3">
                                                Perangkat
                                            </th>
                                            <th className="px-4 py-3">
                                                IP (disamarkan)
                                            </th>
                                            <th className="py-3 pl-4 text-right">
                                                Status
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#ebf1e8]">
                                        {pagedEvents.map((ev) => (
                                            <tr
                                                key={ev.id}
                                                className="hover:bg-[#f6f8f1]/70"
                                            >
                                                <td className="py-3 pr-4 whitespace-nowrap text-[#566b61]">
                                                    {ev.timeFormatted}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="font-bold text-[#102d25]">
                                                        {ev.email}
                                                    </p>
                                                    <p className="text-[11px] text-[#566b61]">
                                                        {ev.role} • {ev.metode}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3 text-[#102d25]">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        {ev.deviceType ===
                                                        'Mobile' ? (
                                                            <Smartphone className="size-3.5 text-[#566b61]" />
                                                        ) : (
                                                            <Monitor className="size-3.5 text-[#566b61]" />
                                                        )}
                                                        <span>
                                                            {ev.browser} •{' '}
                                                            {ev.os}
                                                        </span>
                                                        {ev.isNewDevice && (
                                                            <span className="rounded-full bg-[#edf4e8] px-2 py-0.5 text-[10px] font-bold text-[#0f7a45]">
                                                                Perangkat baru
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 font-mono text-[11px] text-[#566b61]">
                                                    {ev.ipMasked}
                                                </td>
                                                <td className="py-3 pl-4 text-right">
                                                    <span
                                                        className={`font-semibold ${
                                                            ev.status ===
                                                            'BERHASIL'
                                                                ? 'text-[#0f7a45]'
                                                                : 'text-red-600'
                                                        }`}
                                                    >
                                                        {ev.status ===
                                                        'BERHASIL'
                                                            ? 'Berhasil'
                                                            : 'Gagal'}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <Pagination
                                page={safeEventPage}
                                pageSize={EVENTS_PAGE_SIZE}
                                total={filteredEvents.length}
                                onPageChange={setEventPage}
                                itemLabel="aktivitas login"
                            />
                        </div>

                        {/* Audit Trail Perubahan Peran */}
                        <aside className="space-y-3 lg:col-span-4 lg:border-l lg:border-[#e4ece0] lg:pl-7">
                            <h2 className="border-b border-[#e4ece0] pb-2.5 text-sm font-bold text-[#102d25]">
                                Audit perubahan peran
                            </h2>
                            <div className="divide-y divide-[#ebf1e8]">
                                {roleAudits.length === 0 ? (
                                    <p className="py-4 text-xs text-[#566b61]">
                                        Belum ada perubahan tercatat.
                                    </p>
                                ) : (
                                    roleAudits.map((audit) => (
                                        <div
                                            key={audit.id}
                                            className="py-3 text-xs"
                                        >
                                            <p className="font-bold text-[#102d25]">
                                                {audit.targetName}
                                            </p>
                                            <p className="mt-0.5 text-[#566b61]">
                                                {audit.field}:{' '}
                                                <span className="font-medium text-[#102d25]">
                                                    {audit.dari} → {audit.ke}
                                                </span>
                                            </p>
                                            <p className="mt-0.5 text-[10px] text-[#566b61]">
                                                Oleh {audit.actorName} •{' '}
                                                {audit.timeFormatted}
                                            </p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </aside>
                    </section>
                )}

                {/* Roles & Read-Only Access Matrix */}
                {showRoles && (
                    <section className="space-y-6">
                        <div className="divide-y divide-[#e4ece0] border-y border-[#e4ece0]">
                            {roles.map((r) => (
                                <div
                                    key={r.value}
                                    className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-xs"
                                >
                                    <div className="max-w-2xl">
                                        <div className="flex items-center gap-2">
                                            <ShieldCheck className="size-3.5 text-[#0f7a45]" />
                                            <span className="font-bold text-[#102d25]">
                                                {r.label}
                                            </span>
                                            <span className="font-mono text-[11px] text-[#566b61]">
                                                {r.value}
                                            </span>
                                        </div>
                                        <p className="mt-0.5 text-[#566b61]">
                                            {r.description}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className="font-bold text-[#102d25] tabular-nums">
                                            {r.activeCount} aktif
                                        </span>
                                        <Link
                                            href="/superadmin/pengguna"
                                            className="font-semibold text-[#0f7a45] hover:underline"
                                        >
                                            Lihat pengguna →
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-bold text-[#102d25]">
                                    Matriks hak akses (baca saja)
                                </h2>
                                <span className="text-[11px] text-[#566b61]">
                                    Ditegakkan oleh middleware & policy server
                                </span>
                            </div>

                            <div className="overflow-x-auto border-t border-[#e4ece0]">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b border-[#e4ece0] text-[11px] font-bold tracking-wider text-[#566b61] uppercase">
                                        <tr>
                                            <th className="py-3 pr-4">
                                                Kemampuan
                                            </th>
                                            <th className="px-3 py-3">
                                                Masyarakat
                                            </th>
                                            <th className="px-3 py-3">
                                                Admin Pemkot
                                            </th>
                                            <th className="px-3 py-3">
                                                Dinas PU
                                            </th>
                                            <th className="px-3 py-3">
                                                PDAM/PLN/ISP
                                            </th>
                                            <th className="py-3 pl-3">
                                                Super Admin
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#ebf1e8]">
                                        {ACCESS_MATRIX.map((row) => (
                                            <tr key={row.capability}>
                                                <td className="py-3 pr-4 font-semibold text-[#102d25]">
                                                    {row.capability}
                                                </td>
                                                <td className="px-3 py-3 text-[#566b61]">
                                                    {row.masyarakat}
                                                </td>
                                                <td className="px-3 py-3 text-[#102d25]">
                                                    {row.admin}
                                                </td>
                                                <td className="px-3 py-3 text-[#102d25]">
                                                    {row.dinasPu}
                                                </td>
                                                <td className="px-3 py-3 text-[#102d25]">
                                                    {row.utilitas}
                                                </td>
                                                <td className="py-3 pl-3 font-semibold text-[#0f7a45]">
                                                    {row.superAdmin}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </section>
                )}
            </div>

            {/* Create User Modal */}
            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
                <DialogContent className="rounded-2xl border-[#dce5d9] bg-white text-[#102d25] sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold">
                            Tambah pengguna baru
                        </DialogTitle>
                    </DialogHeader>

                    <form
                        onSubmit={submitCreateUser}
                        className="space-y-3.5 text-xs"
                    >
                        <div className="space-y-1">
                            <Label htmlFor="new-name">Nama lengkap</Label>
                            <Input
                                id="new-name"
                                value={createForm.data.name}
                                onChange={(e) =>
                                    createForm.setData('name', e.target.value)
                                }
                                required
                                placeholder="Nama petugas"
                                className="h-10 rounded-xl border-[#dce5d9]"
                            />
                            <InputError message={createForm.errors.name} />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="new-email">Email</Label>
                            <Input
                                id="new-email"
                                type="email"
                                value={createForm.data.email}
                                onChange={(e) =>
                                    createForm.setData('email', e.target.value)
                                }
                                required
                                placeholder="nama@sipakainge.id"
                                className="h-10 rounded-xl border-[#dce5d9]"
                            />
                            <InputError message={createForm.errors.email} />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="new-role">Peran (instansi)</Label>
                            <select
                                id="new-role"
                                value={createForm.data.role}
                                onChange={(e) =>
                                    createForm.setData(
                                        'role',
                                        e.target.value as UserRoleCode,
                                    )
                                }
                                className="h-10 w-full rounded-xl border border-[#dce5d9] bg-white px-3 text-sm text-[#102d25] focus:border-[#1bab65] focus:outline-none"
                            >
                                {roles.map((r) => (
                                    <option key={r.value} value={r.value}>
                                        {r.label}
                                        {r.instansi ? ` (${r.instansi})` : ''}
                                    </option>
                                ))}
                            </select>
                            <InputError message={createForm.errors.role} />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="new-password">
                                Kata sandi awal
                            </Label>
                            <Input
                                id="new-password"
                                type="password"
                                value={createForm.data.password}
                                onChange={(e) =>
                                    createForm.setData(
                                        'password',
                                        e.target.value,
                                    )
                                }
                                required
                                minLength={8}
                                placeholder="Minimal 8 karakter"
                                className="h-10 rounded-xl border-[#dce5d9]"
                            />
                            <InputError message={createForm.errors.password} />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setShowCreateModal(false)}
                                className="rounded-full border-[#dce5d9]"
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={createForm.processing}
                                className="rounded-full bg-[#0f7a45] px-5 text-white hover:bg-[#0c6639]"
                            >
                                Simpan akun
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit Role / Active Modal */}
            <Dialog
                open={editingUser !== null}
                onOpenChange={(open) => !open && setEditingUser(null)}
            >
                <DialogContent className="rounded-2xl border-[#dce5d9] bg-white text-[#102d25] sm:max-w-md">
                    {editingUser && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="text-base font-bold">
                                    Atur peran & status akun
                                </DialogTitle>
                            </DialogHeader>

                            <form
                                onSubmit={submitEditUser}
                                className="space-y-4 text-xs"
                            >
                                <div className="border-y border-[#e4ece0] py-2.5">
                                    <p className="font-bold text-[#102d25]">
                                        {editingUser.name}
                                    </p>
                                    <p className="text-[#566b61]">
                                        {editingUser.email}
                                    </p>
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="edit-role">
                                        Peran baru
                                    </Label>
                                    <select
                                        id="edit-role"
                                        value={editRole}
                                        onChange={(e) =>
                                            setEditRole(
                                                e.target.value as UserRoleCode,
                                            )
                                        }
                                        className="h-10 w-full rounded-xl border border-[#dce5d9] bg-white px-3 text-sm text-[#102d25] focus:border-[#1bab65] focus:outline-none"
                                    >
                                        {roles.map((r) => (
                                            <option
                                                key={r.value}
                                                value={r.value}
                                            >
                                                {r.label}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="text-[11px] text-[#566b61]">
                                        Pengguna akan melihat halaman{' '}
                                        <strong>
                                            {
                                                roles.find(
                                                    (r) => r.value === editRole,
                                                )?.label
                                            }
                                        </strong>{' '}
                                        setelah login ulang.
                                    </p>
                                </div>

                                <div className="flex items-center justify-between border-t border-[#e4ece0] pt-3">
                                    <span className="font-semibold text-[#102d25]">
                                        Status akun
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setEditActive((prev) => !prev)
                                        }
                                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                                            editActive
                                                ? 'bg-[#e6f5ec] text-[#0f7a45]'
                                                : 'bg-slate-100 text-slate-600'
                                        }`}
                                    >
                                        {editActive ? (
                                            <Check className="size-3.5" />
                                        ) : (
                                            <UserX className="size-3.5" />
                                        )}
                                        <span>
                                            {editActive ? 'Aktif' : 'Nonaktif'}
                                        </span>
                                    </button>
                                </div>

                                {editError && (
                                    <p className="text-xs font-medium text-red-600">
                                        {editError}
                                    </p>
                                )}

                                <div className="flex justify-end gap-2 pt-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setEditingUser(null)}
                                        className="rounded-full border-[#dce5d9]"
                                    >
                                        Batal
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={savingEdit}
                                        className="rounded-full bg-[#0f7a45] px-5 text-white hover:bg-[#0c6639]"
                                    >
                                        Simpan perubahan
                                    </Button>
                                </div>
                            </form>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

SuperAdminDashboard.layout = {
    breadcrumbs: [
        {
            title: 'Super Admin',
            href: '/superadmin',
        },
    ],
};
