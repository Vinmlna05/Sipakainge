const LABEL: Record<string, string> = {
    PEMKOT: 'Pemkot',
    ADMIN_PEMKOT: 'Admin Pemkot',
    DINAS_PU: 'Dinas PU',
    PDAM: 'PDAM',
    PLN: 'PLN',
    ISP: 'ISP',
};

/** Nama instansi untuk dibaca manusia, misalnya `DINAS_PU` menjadi "Dinas PU". */
export function labelInstansi(kode: string): string {
    return LABEL[kode] ?? kode;
}
