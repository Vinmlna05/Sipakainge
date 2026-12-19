import { lazy, Suspense, useState } from 'react';
import type { ReactNode } from 'react';
import { BatasGalatPeta } from '@/components/dashboard/batas-galat-peta';
import { STATUS } from '@/components/publik/publik-data';
import type { PekerjaanPublik } from '@/components/publik/publik-data';
import type { ModePeta } from '@/lib/keadaan-peta';
import type { ConflictItem } from '@/types/sipakainge';

const PetaMakassar = lazy(() => import('@/components/dashboard/peta-makassar'));

/** Warga tidak melihat konflik antarinstansi. */
const TANPA_KONFLIK: ConflictItem[] = [];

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
    const [mode, setMode] = useState<ModePeta>('3d');
    const [siap, setSiap] = useState(false);
    const [gagal, setGagal] = useState(false);
    const [pesan, setPesan] = useState<string | null>(null);

    const keadaan = Object.fromEntries(
        pekerjaan.map((p) => [
            p.id,
            { color: STATUS[p.status].warna, label: STATUS[p.status].teks },
        ]),
    );
    // Nama pendek supaya label tidak terpotong di layar HP.
    const label = Object.fromEntries(
        pekerjaan.map((p) => [p.id, p.ruas.replace(/^Jl\.\s*/, '')]),
    );

    return (
        <div className="pb-peta">
            {gagal ? (
                <p className="pb-peta__pesan" role="status">
                    Peta belum bisa dimuat.
                </p>
            ) : (
                <BatasGalatPeta onGalat={() => setGagal(true)}>
                    {!siap && (
                        <p className="pb-peta__pesan" role="status">
                            Memuat peta…
                        </p>
                    )}
                    <Suspense fallback={null}>
                        <PetaMakassar
                            projects={pekerjaan}
                            conflicts={TANPA_KONFLIK}
                            keadaan={keadaan}
                            label={label}
                            mode={mode}
                            selectedProjectId={terpilih}
                            onSelectProject={onPilih}
                            onPetaSiap={() => setSiap(true)}
                            onPetaGagal={() => setGagal(true)}
                            onBangunanGagal={() => {
                                setMode('2d');
                                setPesan('Bangunan 3D belum bisa dimuat.');
                            }}
                        />
                    </Suspense>
                </BatasGalatPeta>
            )}
            {siap && !gagal && (
                <div
                    role="group"
                    aria-label="Tampilan peta"
                    className="pb-peta__mode"
                >
                    {(['3d', '2d'] as const).map((m) => (
                        <button
                            key={m}
                            type="button"
                            aria-pressed={mode === m}
                            onClick={() => {
                                setPesan(null);
                                setMode(m);
                            }}
                        >
                            {m.toUpperCase()}
                        </button>
                    ))}
                </div>
            )}
            {pesan && (
                <p className="pb-peta__kabar" role="status">
                    {pesan}
                </p>
            )}
            {children}
        </div>
    );
}
