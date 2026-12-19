import type { Pekerjaan } from '@/components/landing/landing-data';

export const TAUTAN_ADUAN = 'https://lontaraplus.go.id/complaint';

export type StatusPublik = 'berjalan' | 'segera' | 'selesai';

/** Dikirim `PekerjaanPublik::ringkas()`. */
export type PekerjaanPublik = Pekerjaan & {
    kelurahanIds: string[];
    status: StatusPublik;
    dampakKeterangan: string | null;
    koridor: [number, number][];
};

export const STATUS: Record<StatusPublik, { teks: string; warna: string }> = {
    berjalan: { teks: 'Sedang dikerjakan', warna: '#e28a24' },
    segera: { teks: 'Segera dimulai', warna: '#3178cc' },
    selesai: { teks: 'Baru selesai', warna: '#168b61' },
};

export function tanggalSingkat(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
    }).format(new Date(`${iso}T12:00:00`));
}

/** Satu tanggal yang paling ingin diketahui warga. */
export function tanggalPenting(p: PekerjaanPublik): {
    label: string;
    tanggal: string;
} {
    if (p.status === 'segera') {
        return { label: 'Mulai', tanggal: p.mulai };
    }

    return {
        label: p.status === 'selesai' ? 'Selesai' : 'Perkiraan selesai',
        tanggal: p.selesai,
    };
}

export function cocokCari(p: PekerjaanPublik, ketikan: string): boolean {
    const rapikan = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

    return rapikan(
        [p.ruas, p.nama, p.instansi, ...p.kelurahan].join(' '),
    ).includes(rapikan(ketikan));
}
