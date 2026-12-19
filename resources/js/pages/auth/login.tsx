import { Form, Head, Link } from '@inertiajs/react';
import { ArrowLeft, Layers } from 'lucide-react';
import InputError from '@/components/input-error';
import LoginIllustration from '@/components/login-illustration';
import PasswordInput from '@/components/password-input';
import RevealTitle from '@/components/reveal-title';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { home } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    return (
        <>
            <Head title="Masuk" />

            <div className="flex min-h-svh items-center justify-center bg-white p-4 text-slate-900 sm:p-8">
                <div className="relative flex w-full max-w-[1040px] items-stretch justify-end overflow-hidden rounded-[30px] border border-slate-200/80 bg-gradient-to-br from-[#d9ec5c] via-[#7cd057] to-[#1bab65] p-4 shadow-[0_24px_70px_-16px_rgba(27,171,101,0.28)] sm:p-6 lg:min-h-[600px]">
                    <div className="pointer-events-none absolute inset-0 hidden lg:block">
                        <LoginIllustration />
                    </div>

                    <div className="relative z-10 flex w-full flex-col justify-center rounded-[24px] bg-white px-7 py-10 shadow-[0_20px_50px_rgba(12,60,39,0.16)] sm:px-10 lg:w-[410px] lg:shrink-0">
                        <Link
                            href={home()}
                            className="mx-auto mb-7 inline-flex items-center gap-2 focus:outline-none"
                        >
                            <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#ccdc41] to-[#1bab65] text-slate-950 shadow-xs">
                                <Layers className="size-4 stroke-[2.3]" />
                            </span>
                            <span className="text-lg font-bold tracking-tight text-slate-900">
                                SIPAKAINGE
                            </span>
                        </Link>

                        <RevealTitle
                            as="h1"
                            className="mb-7 text-center text-3xl font-bold tracking-tight text-slate-900"
                        >
                            Masuk
                        </RevealTitle>

                        {status && (
                            <div className="mb-5 rounded-full border border-[#1bab65]/30 bg-[#1bab65]/10 px-4 py-2 text-center text-sm font-medium text-[#117745]">
                                {status}
                            </div>
                        )}

                        <Form
                            {...store.form()}
                            resetOnSuccess={['password']}
                            className="flex flex-col gap-3.5"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <div className="grid gap-1">
                                        <Label
                                            htmlFor="email"
                                            className="sr-only"
                                        >
                                            Email
                                        </Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            name="email"
                                            required
                                            autoFocus
                                            tabIndex={1}
                                            autoComplete="email"
                                            placeholder="Email"
                                            className="h-11 rounded-full border-slate-200 bg-white px-5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-[#1bab65] focus-visible:ring-[#1bab65]/20 [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#ffffff]"
                                        />
                                        <InputError
                                            message={errors.email}
                                            className="px-3"
                                        />
                                    </div>

                                    <div className="grid gap-1">
                                        <Label
                                            htmlFor="password"
                                            className="sr-only"
                                        >
                                            Kata sandi
                                        </Label>
                                        <PasswordInput
                                            id="password"
                                            name="password"
                                            required
                                            tabIndex={2}
                                            autoComplete="current-password"
                                            placeholder="Kata sandi"
                                            className="h-11 rounded-full border-slate-200 bg-white pr-11 pl-5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-[#1bab65] focus-visible:ring-[#1bab65]/20 [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#ffffff]"
                                        />
                                        <InputError
                                            message={errors.password}
                                            className="px-3"
                                        />
                                    </div>

                                    <div className="flex items-center justify-between px-2 pt-0.5">
                                        <div className="flex items-center gap-2">
                                            <Checkbox
                                                id="remember"
                                                name="remember"
                                                tabIndex={3}
                                                className="rounded-[5px] border-slate-300 bg-white data-[state=checked]:border-[#1bab65] data-[state=checked]:bg-[#1bab65] data-[state=checked]:text-white"
                                            />
                                            <Label
                                                htmlFor="remember"
                                                className="cursor-pointer text-sm font-normal text-slate-500"
                                            >
                                                Ingat saya
                                            </Label>
                                        </div>

                                        {canResetPassword && (
                                            <Link
                                                href={request()}
                                                className="text-sm font-medium text-[#158f53] transition-colors hover:text-[#0f6b3e]"
                                                tabIndex={5}
                                            >
                                                Lupa sandi?
                                            </Link>
                                        )}
                                    </div>

                                    <Button
                                        type="submit"
                                        tabIndex={4}
                                        disabled={processing}
                                        aria-busy={processing}
                                        data-test="login-button"
                                        className="mt-2 h-11 w-full cursor-pointer rounded-full border-0 bg-gradient-to-r from-[#ccdc41] to-[#1bab65] font-semibold text-slate-950 shadow-md shadow-[#1bab65]/25 transition-all hover:brightness-[0.97] active:scale-[0.99]"
                                    >
                                        {processing ? (
                                            <>
                                                <span
                                                    aria-hidden="true"
                                                    className="skeleton-shimmer h-3.5 w-20 rounded-full"
                                                />
                                                <span className="sr-only">
                                                    Memuat…
                                                </span>
                                            </>
                                        ) : (
                                            'Masuk'
                                        )}
                                    </Button>
                                </>
                            )}
                        </Form>

                        <div className="mt-8 flex justify-center">
                            <Link
                                href={home()}
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition-colors hover:text-[#158f53]"
                            >
                                <ArrowLeft className="size-3.5" />
                                <span>Beranda</span>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
