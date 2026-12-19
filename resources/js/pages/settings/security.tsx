import { Form, Head } from '@inertiajs/react';
import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import { Isian } from '@/components/petugas/bagian';
import PasswordInput from '@/components/password-input';

const ISIAN = [
    {
        nama: 'current_password',
        label: 'Kata sandi sekarang',
        isiOtomatis: 'current-password',
    },
    {
        nama: 'password',
        label: 'Kata sandi baru',
        isiOtomatis: 'new-password',
    },
    {
        nama: 'password_confirmation',
        label: 'Ulangi kata sandi baru',
        isiOtomatis: 'new-password',
    },
] as const;

export default function Security({ passwordRules }: { passwordRules: string }) {
    return (
        <>
            <Head title="Kata sandi" />
            <Form
                {...SecurityController.update.form()}
                options={{ preserveScroll: true }}
                resetOnError
                resetOnSuccess
                className="pt-form"
            >
                {({ errors, processing }) => (
                    <>
                        {ISIAN.map(({ nama, label, isiOtomatis }) => (
                            <Isian
                                key={nama}
                                label={label}
                                galat={errors[nama]}
                            >
                                {(a) => (
                                    <PasswordInput
                                        {...a}
                                        name={nama}
                                        required
                                        autoComplete={isiOtomatis}
                                        passwordrules={
                                            isiOtomatis === 'new-password'
                                                ? passwordRules
                                                : undefined
                                        }
                                    />
                                )}
                            </Isian>
                        ))}
                        <div className="pt-aksi">
                            <button
                                className="pt-tombol is-utama"
                                disabled={processing}
                                data-test="update-password-button"
                            >
                                Simpan
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}
