import { Head, Link, useForm, usePage, usePoll } from '@inertiajs/react';
import { useState } from 'react';
import { Dialog, Isian, Kepala, Pilihan } from '@/components/petugas/bagian';
import {
    JENIS_KONFLIK,
    rentang,
    STATUS_KONFLIK,
} from '@/components/petugas/data-petugas';
import { useHalaman } from '@/components/petugas/halaman';
import { JEDA_POLLING } from '@/lib/polling';
import type { UserRoleCode } from '@/types/auth';
import type {
    BentrokItem,
    LoginEventItem,
    ManagedUserItem,
    RoleAuditItem,
    RoleMetadataItem,
    SuperAdminProps,
} from '@/types/sipakainge';

/** Halaman tempat tiap peringatan ditindaklanjuti. */
const TAUTAN_PERINGATAN: Record<string, string> = {
    'failed-logins': '/superadmin/aktivitas-login',
};

export default function SuperAdmin(props: SuperAdminProps) {
    switch (props.activeSection) {
        case 'pengguna':
            return <Pengguna users={props.users} roles={props.roles} />;
        case 'peran':
            return <Peran roles={props.roles} audits={props.roleAudits} />;
        case 'aktivitas':
            return <Aktivitas events={props.loginEvents} />;
        default:
            return <Ringkasan {...props} />;
    }
}

function JadwalBentrok({ bentrok }: { bentrok: BentrokItem[] }) {
    const { isi, tombol } = useHalaman(bentrok);

    return (
        <section className="pt-bagian">
            <h2>
                {bentrok.length > 0
                    ? `${bentrok.length} konflik jadwal`
                    : 'Konflik jadwal'}
            </h2>
            {isi.length > 0 ? (
                <ul>
                    {isi.map((k) => (
                        <li key={k.id} className="pb-baris">
                            <span className="pb-baris__tgl">
                                <small>{STATUS_KONFLIK[k.status]}</small>
                                {k.pihak.map((p) => p.instansi).join(' dan ')}
                            </span>
                            <span className="pb-baris__isi">
                                <b>{k.ruasJalan}</b>
                                {k.pihak.map((p, i) => (
                                    <span key={i}>
                                        {p.instansi}:{' '}
                                        {rentang(p.mulai, p.selesai)}
                                        {p.akun && `, oleh ${p.akun}`}
                                    </span>
                                ))}
                            </span>
                            <span
                                className="pb-dampak"
                                data-nada={JENIS_KONFLIK[k.tipe].nada}
                            >
                                {JENIS_KONFLIK[k.tipe].teks}
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="pt-kosong">Tidak ada jadwal yang bentrok.</p>
            )}
            {tombol}
        </section>
    );
}

function Ringkasan({ stats, alerts, bentrok }: SuperAdminProps) {
    usePoll(
        JEDA_POLLING,
        { only: ['bentrok', 'alerts', 'stats'] },
        { background: 'pause' },
    );

    return (
        <>
            <Head title="Ringkasan akun" />
            <Kepala
                angka={{ nilai: alerts.length, teks: 'hal perlu dicek' }}
                judul="Akun petugas"
            />
            <section className="pt-bagian is-putih">
                <h2>Perlu dicek</h2>
                {alerts.length > 0 ? (
                    <ul>
                        {alerts.map((a) => (
                            <li key={a.id} className="pt-catatan">
                                <b>{a.title}</b>
                                <p>{a.detail}</p>
                                <Link
                                    href={
                                        TAUTAN_PERINGATAN[a.id] ??
                                        '/superadmin/pengguna'
                                    }
                                    className="pt-tautan"
                                >
                                    Periksa
                                </Link>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="pt-kosong">Semua aman.</p>
                )}
            </section>
            <JadwalBentrok bentrok={bentrok} />
            <dl className="pb-fakta">
                <div>
                    <dt>Akun aktif</dt>
                    <dd>
                        {stats.activeUsers} dari {stats.totalUsers}
                    </dd>
                </div>
                <div>
                    <dt>Masuk 24 jam terakhir</dt>
                    <dd>{stats.logins24h}</dd>
                </div>
                <div>
                    <dt>Gagal masuk 24 jam terakhir</dt>
                    <dd>{stats.failedLogins24h}</dd>
                </div>
            </dl>
        </>
    );
}

function Pengguna({
    users,
    roles,
}: {
    users: ManagedUserItem[];
    roles: RoleMetadataItem[];
}) {
    const { auth } = usePage().props;
    const [peran, setPeran] = useState('');
    const [cari, setCari] = useState('');
    const [dialog, setDialog] = useState<ManagedUserItem | 'baru' | null>(null);

    const tampil = users.filter(
        (u) =>
            (!peran || u.role === peran) &&
            `${u.name} ${u.email}`
                .toLowerCase()
                .includes(cari.trim().toLowerCase()),
    );
    const { isi, tombol } = useHalaman(tampil, `${peran}|${cari}`);

    return (
        <>
            <Head title="Pengguna" />
            <Kepala
                angka={{ nilai: users.length, teks: 'akun terdaftar' }}
                judul="Pengguna"
            >
                <button
                    type="button"
                    className="pt-tombol is-utama"
                    onClick={() => setDialog('baru')}
                >
                    Tambah akun
                </button>
            </Kepala>
            <div className="pb-saring">
                <select
                    aria-label="Peran"
                    value={peran}
                    onChange={(e) => setPeran(e.target.value)}
                >
                    <option value="">Semua peran</option>
                    {roles.map((r) => (
                        <option key={r.value} value={r.value}>
                            {r.label}
                        </option>
                    ))}
                </select>
                <input
                    type="search"
                    aria-label="Cari nama atau email"
                    placeholder="Cari nama atau email"
                    value={cari}
                    onChange={(e) => setCari(e.target.value)}
                />
            </div>
            <section className="pt-bagian" aria-live="polite">
                {isi.length > 0 ? (
                    <ul>
                        {isi.map((u) => (
                            <li key={u.id} className="pb-baris">
                                <span className="pb-baris__tgl">
                                    <small>
                                        {u.isActive ? 'Aktif' : 'Nonaktif'}
                                    </small>
                                    {u.roleLabel}
                                </span>
                                <span className="pb-baris__isi">
                                    <b>{u.name}</b>
                                    <span>
                                        {u.email}. Terakhir masuk:{' '}
                                        {u.lastLoginFormatted}
                                    </span>
                                </span>
                                {u.id === auth.user.id ? (
                                    <span className="pb-dampak" data-nada="abu">
                                        Akun Anda
                                    </span>
                                ) : (
                                    <button
                                        type="button"
                                        className="pt-tombol"
                                        aria-label={`Ubah akun ${u.name}`}
                                        onClick={() => setDialog(u)}
                                    >
                                        Ubah
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="pt-kosong">Tidak ada akun yang cocok.</p>
                )}
                {tombol}
            </section>
            {dialog === 'baru' && (
                <TambahAkun roles={roles} onTutup={() => setDialog(null)} />
            )}
            {dialog && dialog !== 'baru' && (
                <UbahAkun
                    user={dialog}
                    roles={roles}
                    onTutup={() => setDialog(null)}
                />
            )}
        </>
    );
}

function PilihPeran({
    roles,
    nilai,
    onUbah,
    galat,
}: {
    roles: RoleMetadataItem[];
    nilai: UserRoleCode;
    onUbah: (peran: UserRoleCode) => void;
    galat?: string;
}) {
    return (
        <Isian label="Peran" galat={galat}>
            {(a) => (
                <select
                    {...a}
                    value={nilai}
                    onChange={(e) => onUbah(e.target.value as UserRoleCode)}
                >
                    {roles.map((r) => (
                        <option key={r.value} value={r.value}>
                            {r.label}
                        </option>
                    ))}
                </select>
            )}
        </Isian>
    );
}

function TambahAkun({
    roles,
    onTutup,
}: {
    roles: RoleMetadataItem[];
    onTutup: () => void;
}) {
    const form = useForm({
        name: '',
        email: '',
        role: 'PDAM' as UserRoleCode,
        password: '',
    });

    return (
        <Dialog judul="Tambah akun" onTutup={onTutup}>
            <form
                className="pt-form"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.post('/superadmin/users', {
                        preserveScroll: true,
                        onSuccess: onTutup,
                    });
                }}
            >
                <Isian label="Nama" galat={form.errors.name}>
                    {(a) => (
                        <input
                            {...a}
                            required
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                        />
                    )}
                </Isian>
                <Isian label="Email" galat={form.errors.email}>
                    {(a) => (
                        <input
                            {...a}
                            type="email"
                            required
                            value={form.data.email}
                            onChange={(e) =>
                                form.setData('email', e.target.value)
                            }
                        />
                    )}
                </Isian>
                <PilihPeran
                    roles={roles}
                    nilai={form.data.role}
                    onUbah={(role) => form.setData('role', role)}
                    galat={form.errors.role}
                />
                <Isian
                    label="Kata sandi awal"
                    galat={form.errors.password}
                    bantuan="Paling sedikit 8 karakter"
                >
                    {(a) => (
                        <input
                            {...a}
                            type="password"
                            autoComplete="new-password"
                            required
                            minLength={8}
                            value={form.data.password}
                            onChange={(e) =>
                                form.setData('password', e.target.value)
                            }
                        />
                    )}
                </Isian>
                <Simpan memproses={form.processing} onBatal={onTutup} />
            </form>
        </Dialog>
    );
}

function UbahAkun({
    user,
    roles,
    onTutup,
}: {
    user: ManagedUserItem;
    roles: RoleMetadataItem[];
    onTutup: () => void;
}) {
    const form = useForm({ role: user.role, is_active: user.isActive });

    return (
        <Dialog judul={user.name} onTutup={onTutup}>
            <form
                className="pt-form"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.patch(`/superadmin/users/${user.id}`, {
                        preserveScroll: true,
                        onSuccess: onTutup,
                    });
                }}
            >
                <PilihPeran
                    roles={roles}
                    nilai={form.data.role}
                    onUbah={(role) => form.setData('role', role)}
                    galat={form.errors.role}
                />
                <Pilihan
                    judul="Boleh masuk?"
                    nilai={form.data.is_active ? 'ya' : 'tidak'}
                    onUbah={(nilai) =>
                        form.setData('is_active', nilai === 'ya')
                    }
                    pilihan={[
                        { nilai: 'ya', teks: 'Aktif' },
                        { nilai: 'tidak', teks: 'Nonaktif' },
                    ]}
                />
                {form.errors.is_active && (
                    <p role="alert" className="pt-salah">
                        {form.errors.is_active}
                    </p>
                )}
                <Simpan memproses={form.processing} onBatal={onTutup} />
            </form>
        </Dialog>
    );
}

function Simpan({
    memproses,
    onBatal,
}: {
    memproses: boolean;
    onBatal: () => void;
}) {
    return (
        <div className="pt-aksi">
            <button className="pt-tombol is-utama" disabled={memproses}>
                Simpan
            </button>
            <button type="button" className="pt-tombol" onClick={onBatal}>
                Batal
            </button>
        </div>
    );
}

function Peran({
    roles,
    audits,
}: {
    roles: RoleMetadataItem[];
    audits: RoleAuditItem[];
}) {
    return (
        <>
            <Head title="Peran" />
            <Kepala
                angka={{ nilai: roles.length, teks: 'peran petugas' }}
                judul="Peran"
            />
            <section className="pt-bagian">
                <ul>
                    {roles.map((r) => (
                        <li key={r.value} className="pb-baris">
                            <span className="pb-baris__tgl">
                                <small>Akun aktif</small>
                                {r.activeCount}
                            </span>
                            <span className="pb-baris__isi">
                                <b>{r.label}</b>
                                <span>{r.description}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            </section>
            <section className="pt-bagian">
                <details>
                    <summary>Riwayat perubahan</summary>
                    <div className="pt-rinci">
                        {audits.length > 0 ? (
                            <dl className="pt-data">
                                {audits.map((a) => (
                                    <div key={a.id} className="contents">
                                        <dt>{a.timeFormatted}</dt>
                                        <dd>
                                            {a.targetName}: {a.dari} menjadi{' '}
                                            {a.ke}, oleh {a.actorName}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        ) : (
                            <p>Belum ada perubahan.</p>
                        )}
                    </div>
                </details>
            </section>
        </>
    );
}

function Aktivitas({ events }: { events: LoginEventItem[] }) {
    const [status, setStatus] = useState<LoginEventItem['status'] | ''>('');

    const tampil = events.filter((e) => !status || e.status === status);
    const { isi, tombol } = useHalaman(tampil, status);

    return (
        <>
            <Head title="Aktivitas login" />
            <Kepala
                angka={{
                    nilai: events.filter((e) => e.status === 'GAGAL').length,
                    teks: 'percobaan gagal',
                }}
                judul="Aktivitas login"
            />
            <div className="pb-saring">
                <div role="group" aria-label="Hasil login">
                    {(
                        [
                            ['', 'Semua'],
                            ['BERHASIL', 'Berhasil'],
                            ['GAGAL', 'Gagal'],
                        ] as const
                    ).map(([nilai, teks]) => (
                        <button
                            key={teks}
                            type="button"
                            aria-pressed={status === nilai}
                            onClick={() => setStatus(nilai)}
                        >
                            {teks}
                        </button>
                    ))}
                </div>
            </div>
            <section className="pt-bagian" aria-live="polite">
                {isi.length > 0 ? (
                    <ul>
                        {isi.map((e) => (
                            <li key={e.id} className="pb-baris">
                                <span className="pb-baris__tgl">
                                    <small>{e.timeFormatted}</small>
                                    {e.status === 'GAGAL'
                                        ? 'Gagal'
                                        : 'Berhasil'}
                                </span>
                                <span className="pb-baris__isi">
                                    <b className="break-all">{e.email}</b>
                                    <span>
                                        {e.browser} di {e.os}, IP {e.ipMasked}
                                    </span>
                                </span>
                                {e.isNewDevice && (
                                    <span className="pb-dampak">
                                        Perangkat baru
                                    </span>
                                )}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="pt-kosong">Belum ada aktivitas.</p>
                )}
                {tombol}
            </section>
        </>
    );
}
