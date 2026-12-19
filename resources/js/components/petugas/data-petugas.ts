import { tanggalSingkat } from '@/components/publik/publik-data';
import type { ConflictItem, ProjectItem } from '@/types/sipakainge';

/** Kode status memakai warna yang sama dengan portal warga. */
export const PELAKSANAAN: Record<
    ProjectItem['statusPelaksanaan'],
    { teks: string; kode: 'segera' | 'berjalan' | 'selesai'; warna: string }
> = {
    DIRENCANAKAN: { teks: 'Belum mulai', kode: 'segera', warna: '#3178cc' },
    SEDANG_BERJALAN: {
        teks: 'Dikerjakan',
        kode: 'berjalan',
        warna: '#e28a24',
    },
    SELESAI: { teks: 'Selesai', kode: 'selesai', warna: '#168b61' },
};

export const IZIN: Record<
    NonNullable<ProjectItem['statusIzin']>,
    { teks: string; nada: string }
> = {
    DALAM_PENGAJUAN: { teks: 'Izin diperiksa', nada: 'kuning' },
    BERIZIN: { teks: 'Berizin', nada: 'hijau' },
    PERLU_REVISI: { teks: 'Izin perlu diperbaiki', nada: 'merah' },
};

export const JENIS_KONFLIK: Record<
    ConflictItem['tipe'],
    { teks: string; nada: string }
> = {
    LOKASI_JADWAL: { teks: 'Jadwal bentrok', nada: 'merah' },
    GALI_TUTUP_GALI: { teks: 'Aspal baru digali lagi', nada: 'ungu' },
    JADWAL_BERDEKATAN: { teks: 'Jadwal berdekatan', nada: 'kuning' },
};

export const STATUS_KONFLIK: Record<ConflictItem['status'], string> = {
    BARU: 'Belum dibahas',
    DALAM_KOORDINASI: 'Sedang dibahas',
    DISEPAKATI: 'Disepakati',
    TERSELESAIKAN: 'Selesai',
};

export const TUGAS: Record<ConflictItem['tugas'][string], string> = {
    USULKAN: 'Pilih cara kerja',
    JAWAB: 'Jawab usulan',
    TERAPKAN: 'Terapkan jadwal',
};

/** `16–30 Des`, atau `24 Des – 8 Jan` bila beda bulan. */
export function rentang(mulai: string, selesai: string): string {
    if (mulai.slice(0, 7) === selesai.slice(0, 7)) {
        return `${Number(mulai.slice(8))}–${tanggalSingkat(selesai)}`;
    }

    return `${tanggalSingkat(mulai)} – ${tanggalSingkat(selesai)}`;
}

export function tambahHari(iso: string, hari: number): string {
    const tanggal = new Date(`${iso}T12:00:00Z`);
    tanggal.setUTCDate(tanggal.getUTCDate() + hari);

    return tanggal.toISOString().slice(0, 10);
}

export function selisihHari(dari: string, sampai: string): number {
    return Math.round((Date.parse(sampai) - Date.parse(dari)) / 86_400_000);
}
