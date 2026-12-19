import { useState } from 'react';
import type { ReactNode } from 'react';
import { PetaKota } from '@/components/peta/peta-kota';
import {
    JENIS_KONFLIK,
    PELAKSANAAN,
    selisihHari,
    tambahHari,
} from '@/components/petugas/data-petugas';
import { tanggalSingkat } from '@/components/publik/publik-data';
import { labelInstansi } from '@/lib/instansi';
import { warnaKonflik } from '@/lib/keadaan-peta';
import type { ConflictItem, ProjectItem } from '@/types/sipakainge';

type ProyekPetugas = Pick<
    ProjectItem,
    'id' | 'nama' | 'koridor' | 'instansi' | 'tanggalMulai' | 'tanggalSelesai'
>;

const HARI_KE_BELAKANG = -10;
const HARI_KE_DEPAN = 45;

function keadaanPada(p: ProyekPetugas, tanggal: string) {
    if (tanggal < p.tanggalMulai) return PELAKSANAAN.DIRENCANAKAN;

    return tanggal > p.tanggalSelesai
        ? PELAKSANAAN.SELESAI
        : PELAKSANAAN.SEDANG_BERJALAN;
}

/** Zona konflik digambar selama salah satu pekerjaannya belum lewat. */
function konflikPada(
    konflik: ConflictItem[],
    proyek: ProyekPetugas[],
    tanggal: string,
): ConflictItem[] {
    return konflik.filter((k) =>
        proyek.some(
            (p) =>
                (p.id === k.projectAId || p.id === k.projectBId) &&
                tanggal <= p.tanggalSelesai,
        ),
    );
}

/** Peta pekerjaan dengan penggeser tanggal (PRD 7.17). */
export function PetaPetugas({
    hariIni,
    proyek,
    konflik,
    terpilih,
    onPilih,
    children,
}: {
    hariIni: string;
    proyek: ProyekPetugas[];
    konflik: ConflictItem[];
    terpilih: string | null;
    onPilih: (id: string) => void;
    children?: ReactNode;
}) {
    const [tanggal, setTanggal] = useState(hariIni);
    const geser = selisihHari(hariIni, tanggal);

    return (
        <>
            <PetaKota
                proyek={proyek}
                konflik={konflikPada(konflik, proyek, tanggal)}
                keadaan={Object.fromEntries(
                    proyek.map((p) => {
                        const { warna, teks } = keadaanPada(p, tanggal);

                        return [p.id, { color: warna, label: teks }];
                    }),
                )}
                label={Object.fromEntries(
                    proyek.map((p) => [p.id, labelInstansi(p.instansi)]),
                )}
                terpilih={terpilih}
                onPilih={onPilih}
            >
                {children}
            </PetaKota>
            <div className="pt-peta-alat">
                <label>
                    <output>
                        {geser === 0 ? 'Hari ini' : tanggalSingkat(tanggal)}
                    </output>
                    <input
                        type="range"
                        aria-label="Lihat keadaan pada tanggal lain"
                        aria-valuetext={tanggalSingkat(tanggal)}
                        min={HARI_KE_BELAKANG}
                        max={HARI_KE_DEPAN}
                        value={geser}
                        onChange={(e) =>
                            setTanggal(
                                tambahHari(hariIni, Number(e.target.value)),
                            )
                        }
                    />
                </label>
                <ul className="pt-legenda" aria-label="Arti warna">
                    {Object.values(PELAKSANAAN).map(({ teks, warna }) => (
                        <li key={teks}>
                            <i style={{ backgroundColor: warna }} />
                            {teks}
                        </li>
                    ))}
                    {[...new Set(konflik.map((k) => k.tipe))].map((tipe) => (
                        <li key={tipe}>
                            <i
                                style={{ backgroundColor: warnaKonflik(tipe) }}
                            />
                            {JENIS_KONFLIK[tipe].teks}
                        </li>
                    ))}
                </ul>
            </div>
        </>
    );
}
