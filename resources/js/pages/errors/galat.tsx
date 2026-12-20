import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import RevealTitle from '@/components/reveal-title';
import { Button } from '@/components/ui/button';

type Props = {
    status: number;
    homeUrl: string;
    role?: string;
};

const ISI: Record<number, { judul: string; teks: string }> = {
    403: {
        judul: 'Kamu tidak punya akses ke halaman ini',
        teks: 'Halaman ini dibatasi menurut peran akun.',
    },
    404: {
        judul: 'Halaman tidak ditemukan',
        teks: 'Alamatnya salah, atau halamannya sudah tidak ada.',
    },
    429: {
        judul: 'Terlalu banyak percobaan',
        teks: 'Tunggu satu menit, lalu coba lagi.',
    },
    503: {
        judul: 'Sedang diperbaiki',
        teks: 'Coba buka lagi beberapa saat nanti.',
    },
};

const GANGGUAN = {
    judul: 'Ada gangguan di sistem',
    teks: 'Coba lagi beberapa saat nanti.',
};

export default function Galat({ status, homeUrl, role }: Props) {
    const { judul, teks } = ISI[status] ?? GANGGUAN;

    return (
        <>
            <Head title={judul} />
            <div className="flex min-h-svh flex-col items-center justify-center bg-white px-6 py-16 text-center text-[#102d25]">
                <span className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-[#f6f8f1] text-[#0f7a45]">
                    <ShieldAlert className="size-7" />
                </span>
                <p className="text-sm font-bold tracking-widest text-[#566b61] uppercase">
                    {status}
                </p>
                <RevealTitle
                    as="h1"
                    className="mt-2 text-3xl font-extrabold tracking-tight"
                >
                    {judul}
                </RevealTitle>
                <p className="mt-2 max-w-md text-base text-[#566b61]">
                    {role
                        ? `Peran ${role} dipisahkan hak aksesnya untuk menjaga pemisahan tugas dan keamanan data.`
                        : teks}
                </p>
                <Button
                    asChild
                    className="mt-7 h-10 rounded-full bg-[#0f7a45] px-6 text-base font-semibold text-white hover:bg-[#0c6639]"
                >
                    <Link href={homeUrl}>
                        <ArrowLeft className="size-4" />
                        <span>Kembali ke beranda</span>
                    </Link>
                </Button>
            </div>
        </>
    );
}
