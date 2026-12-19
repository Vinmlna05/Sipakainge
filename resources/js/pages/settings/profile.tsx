import { Form, Head, usePage } from '@inertiajs/react';
import { useState } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import { Dialog, Isian } from '@/components/petugas/bagian';

export default function Profile() {
    const { user } = usePage().props.auth;
    const [hapus, setHapus] = useState(false);

    return (
        <>
            <Head title="Profil" />
            <Form
                {...ProfileController.update.form()}
                options={{ preserveScroll: true }}
                className="pt-form"
            >
                {({ processing, errors }) => (
                    <>
                        <Isian label="Nama" galat={errors.name}>
                            {(a) => (
                                <input
                                    {...a}
                                    name="name"
                                    required
                                    autoComplete="name"
                                    defaultValue={user.name}
                                />
                            )}
                        </Isian>
                        <Isian label="Email" galat={errors.email}>
                            {(a) => (
                                <input
                                    {...a}
                                    type="email"
                                    name="email"
                                    required
                                    autoComplete="username"
                                    defaultValue={user.email}
                                />
                            )}
                        </Isian>
                        <div className="pt-aksi">
                            <button
                                className="pt-tombol is-utama"
                                disabled={processing}
                                data-test="update-profile-button"
                            >
                                Simpan
                            </button>
                        </div>
                    </>
                )}
            </Form>

            <div className="mt-14">
                <details>
                    <summary>Hapus akun</summary>
                    <div className="pt-rinci">
                        <p>Akun yang dihapus tidak bisa dikembalikan.</p>
                        <div className="pt-aksi">
                            <button
                                type="button"
                                className="pt-tombol is-bahaya"
                                data-test="delete-user-button"
                                onClick={() => setHapus(true)}
                            >
                                Hapus akun saya
                            </button>
                        </div>
                    </div>
                </details>
            </div>

            {hapus && (
                <Dialog judul="Hapus akun ini?" onTutup={() => setHapus(false)}>
                    <Form
                        {...ProfileController.destroy.form()}
                        options={{ preserveScroll: true }}
                        className="pt-form"
                    >
                        {({ processing, errors }) => (
                            <>
                                <Isian
                                    label="Ketik kata sandi Anda"
                                    galat={errors.password}
                                >
                                    {(a) => (
                                        <input
                                            {...a}
                                            type="password"
                                            name="password"
                                            required
                                            autoComplete="current-password"
                                        />
                                    )}
                                </Isian>
                                <div className="pt-aksi">
                                    <button
                                        className="pt-tombol is-bahaya"
                                        disabled={processing}
                                        data-test="confirm-delete-user-button"
                                    >
                                        Ya, hapus
                                    </button>
                                    <button
                                        type="button"
                                        className="pt-tombol"
                                        onClick={() => setHapus(false)}
                                    >
                                        Batal
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                </Dialog>
            )}
        </>
    );
}
