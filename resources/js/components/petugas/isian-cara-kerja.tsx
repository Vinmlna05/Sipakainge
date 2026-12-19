import { Isian } from '@/components/petugas/bagian';
import type { CaraKerja, ProjectFormProps } from '@/types/sipakainge';

const ISIAN_GALIAN = [
    ['metode', 'Cara menggali'],
    ['posisi', 'Posisi di jalan'],
    ['pemulihan', 'Pengembalian jalan'],
] as const;

/** Cara kerja dan dokumen izin. Dinas PU dan Pemkot hanya mengisi pengaturan lalu lintas. */
export function IsianCaraKerja({
    instansi,
    bahan,
    nilai,
    dokumen,
    galat,
    onUbah,
    onDokumen,
}: {
    instansi: string;
    bahan: ProjectFormProps['caraKerjaForm'];
    nilai: CaraKerja;
    dokumen: string[];
    galat: Record<string, string | undefined>;
    onUbah: (nilai: CaraKerja) => void;
    onDokumen: (dokumen: string[]) => void;
}) {
    const utilitas = bahan.instansiUtilitas.includes(instansi);
    const menggali = utilitas && nilai.metode !== 'TANPA_GALIAN';
    const dangkal =
        menggali &&
        !!nilai.kedalaman &&
        Number(nilai.kedalaman) < bahan.kedalamanMinimal;

    const pilih = (kunci: keyof CaraKerja, label: string) => (
        <Isian key={kunci} label={label} galat={galat[`caraKerja.${kunci}`]}>
            {(a) => (
                <select
                    {...a}
                    required
                    value={nilai[kunci] ?? ''}
                    onChange={(e) =>
                        onUbah({ ...nilai, [kunci]: e.target.value })
                    }
                >
                    <option value="" disabled>
                        Pilih
                    </option>
                    {Object.entries(bahan.pilihan[kunci]).map(
                        ([kode, teks]) => (
                            <option key={kode} value={kode}>
                                {teks}
                            </option>
                        ),
                    )}
                </select>
            )}
        </Isian>
    );

    return (
        <>
            <h2 className="mt-6">Cara kerja</h2>
            <div className="pt-form__baris">
                {utilitas &&
                    ISIAN_GALIAN.map(([kunci, label]) => pilih(kunci, label))}
                {menggali && (
                    <Isian
                        label="Kedalaman (meter)"
                        galat={galat['caraKerja.kedalaman']}
                        bantuan="Aturannya paling sedikit 1,5 m"
                    >
                        {(a) => (
                            <input
                                {...a}
                                type="number"
                                required
                                min={0.1}
                                max={30}
                                step="any"
                                inputMode="decimal"
                                value={nilai.kedalaman ?? ''}
                                onChange={(e) =>
                                    onUbah({
                                        ...nilai,
                                        kedalaman: e.target.value,
                                    })
                                }
                            />
                        )}
                    </Isian>
                )}
                {pilih('lalulintas', 'Pengaturan lalu lintas')}
            </div>
            {dangkal && (
                <p className="pt-catatan is-salah" role="status">
                    Kurang dari 1,5 m. Proyek tetap bisa disimpan, tetapi Admin
                    Pemkot akan melihat peringatan ini.
                </p>
            )}

            {utilitas && (
                <fieldset>
                    <legend>Dokumen izin yang sudah ada</legend>
                    <div className="pt-centang">
                        {Object.entries(bahan.dokumen).map(([kode, teks]) => (
                            <label key={kode}>
                                <input
                                    type="checkbox"
                                    checked={dokumen.includes(kode)}
                                    onChange={(e) =>
                                        onDokumen(
                                            e.target.checked
                                                ? [...dokumen, kode]
                                                : dokumen.filter(
                                                      (d) => d !== kode,
                                                  ),
                                        )
                                    }
                                />
                                {teks}
                            </label>
                        ))}
                    </div>
                    <p className="mt-3">
                        Izin baru bisa keluar setelah semuanya ada.{' '}
                        <a
                            href="https://peraturan.go.id/files/bn713-2010.pdf"
                            target="_blank"
                            rel="noreferrer"
                            className="pt-tautan"
                        >
                            Permen PU 20/2010
                        </a>
                    </p>
                </fieldset>
            )}
        </>
    );
}
