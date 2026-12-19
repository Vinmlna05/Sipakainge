import type { ReactNode } from 'react';
import { PetaKota } from '@/components/peta/peta-kota';
import { STATUS } from '@/components/publik/publik-data';
import type { PekerjaanPublik } from '@/components/publik/publik-data';

export function PetaPublik({
    pekerjaan,
    terpilih,
    onPilih,
    children,
}: {
    pekerjaan: PekerjaanPublik[];
    terpilih: string | null;
    onPilih: (id: string) => void;
    children?: ReactNode;
}) {
    return (
        <PetaKota
            proyek={pekerjaan}
            keadaan={Object.fromEntries(
                pekerjaan.map((p) => [
                    p.id,
                    {
                        color: STATUS[p.status].warna,
                        label: STATUS[p.status].teks,
                    },
                ]),
            )}
            // Nama pendek supaya label tidak terpotong di layar HP.
            label={Object.fromEntries(
                pekerjaan.map((p) => [p.id, p.ruas.replace(/^Jl\.\s*/, '')]),
            )}
            terpilih={terpilih}
            onPilih={onPilih}
        >
            {children}
        </PetaKota>
    );
}
