import type { ConflictItem } from '@/types/sipakainge';

export type ModePeta = '3d' | '2d';

/** Warna dan keterangan satu proyek pada tanggal yang sedang dilihat. */
export type KeadaanProyek = {
    color: string;
    label: string;
    muted?: boolean;
};

const WARNA_KONFLIK: Record<ConflictItem['tipe'], string> = {
    LOKASI_JADWAL: '#dc2626',
    GALI_TUTUP_GALI: '#7c3aed',
    JADWAL_BERDEKATAN: '#eab308',
};

export function warnaKonflik(tipe: ConflictItem['tipe']): string {
    return WARNA_KONFLIK[tipe];
}
