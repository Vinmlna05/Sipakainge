import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowUpRight,
    CheckCircle2,
    Compass,
    FileText,
    Layers,
} from 'lucide-react';
import RevealTitle from '@/components/reveal-title';

type Props = {
    title: string;
    description: string;
};

const NEXT_STEPS = [
    {
        icon: FileText,
        title: 'Form input terhubung',
        body: 'Field proyek, jadwal, ruas jalan, dan instansi akan tersimpan ke data sesi demo.',
    },
    {
        icon: Layers,
        title: 'Validasi otomatis',
        body: 'Irisan koridor, masa tunggu pengaspalan, dan jarak aman akan diperiksa otomatis.',
    },
    {
        icon: Compass,
        title: 'Alur lengkap',
        body: 'Detail proyek, konflik, dan rekomendasi penanganan akan saling terhubung.',
    },
];

export default function Placeholder({ title, description }: Props) {
    return (
        <>
            <Head title={title} />
            <div className="dashboard-canvas flex flex-1 flex-col">
                <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 px-4 py-7 sm:px-8 sm:py-10">
                    <Link
                        href="/dashboard"
                        className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/75 px-3.5 py-2 text-xs font-semibold text-[#35483e] transition-colors hover:bg-white hover:text-[#0f7a45]"
                    >
                        <ArrowLeft className="size-3.5" />
                        Kembali ke dashboard
                    </Link>

                    <section className="relative isolate overflow-hidden rounded-[34px] bg-[#0e251e] px-6 py-8 text-white shadow-[0_36px_90px_-48px_rgba(14,37,30,0.85)] sm:px-10 sm:py-12">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-24 right-[-8%] h-72 w-72 rounded-full bg-[#d8e45b] opacity-20 blur-3xl"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-[#1bab65] opacity-20 blur-3xl"
                        />
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 520 260"
                            className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[55%] opacity-40 sm:block"
                        >
                            <path
                                d="M 40 220 C 150 160, 210 100, 320 110 S 450 170, 540 60"
                                fill="none"
                                stroke="#d8e45b"
                                strokeOpacity="0.35"
                                strokeWidth="1.5"
                                strokeDasharray="5 7"
                            />
                            <circle
                                cx="320"
                                cy="110"
                                r="44"
                                fill="none"
                                stroke="#d8e45b"
                                strokeOpacity="0.2"
                            />
                            <circle
                                cx="320"
                                cy="110"
                                r="72"
                                fill="none"
                                stroke="#d8e45b"
                                strokeOpacity="0.1"
                            />
                            <circle cx="320" cy="110" r="5" fill="#d8e45b" />
                        </svg>

                        <div className="relative z-10 max-w-2xl">
                            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-white/70 backdrop-blur">
                                <span className="size-1.5 rounded-full bg-[#d8e45b]" />
                                Segera hadir · Tahap berikutnya
                            </span>
                            <RevealTitle
                                as="h1"
                                className="mt-5 text-[30px] leading-[1.05] font-extrabold tracking-[-0.04em] text-balance sm:text-[42px]"
                            >
                                {title}
                            </RevealTitle>
                            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/65 sm:text-[15px]">
                                {description}
                            </p>
                            <Link
                                href="/dashboard"
                                className="group mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#d8e45b] px-5 text-sm font-bold text-[#10251e] shadow-[0_18px_38px_-18px_rgba(216,228,91,0.85)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#e4ef73]"
                            >
                                <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
                                Kembali ke dashboard
                                <ArrowUpRight className="size-3.5 opacity-50" />
                            </Link>
                        </div>
                    </section>

                    <section className="dashboard-surface p-5 sm:p-6">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#0f7a45]">
                            <CheckCircle2 className="size-4" />
                            Halaman ini masih berupa placeholder demo
                        </div>
                        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#6d7f75]">
                            Semua tombol dan tautan pada dashboard sudah
                            diarahkan ke rute yang benar. Isi halaman akan
                            dilengkapi pada tahap pengembangan berikutnya.
                        </p>

                        <div className="mt-5 grid gap-3 sm:grid-cols-3">
                            {NEXT_STEPS.map((step) => {
                                const Icon = step.icon;
                                return (
                                    <div
                                        key={step.title}
                                        className="rounded-[22px] bg-[#f7f9f3] p-4"
                                    >
                                        <span className="flex size-8 items-center justify-center rounded-xl bg-[#e7f1df] text-[#0f7a45]">
                                            <Icon className="size-4" />
                                        </span>
                                        <p className="mt-3 text-xs font-bold text-[#12261f]">
                                            {step.title}
                                        </p>
                                        <p className="mt-1 text-[11px] leading-relaxed text-[#6d7f75]">
                                            {step.body}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}
