import { lazy, Suspense, useState } from 'react';
import type { ReactNode } from 'react';
import { BatasGalatPeta } from '@/components/peta/batas-galat-peta';
import type { KeadaanProyek, ModePeta } from '@/lib/keadaan-peta';
import type { ConflictItem, ProjectItem } from '@/types/sipakainge';

const PetaMakassar = lazy(() => import('@/components/peta/peta-makassar'));

const TANPA_KONFLIK: ConflictItem[] = [];

/** Peta Makassar 3D dengan pesan memuat, pesan gagal, dan pilihan 3D atau 2D. */
export function PetaKota({
    proyek,
    konflik = TANPA_KONFLIK,
    keadaan,
    label,
    terpilih,
    onPilih,
    children,
}: {
    proyek: Pick<ProjectItem, 'id' | 'nama' | 'koridor'>[];
    konflik?: ConflictItem[];
    keadaan: Record<string, KeadaanProyek>;
    label: Record<string, string>;
    /** `null` menampilkan semua koridor sekaligus. */
    terpilih: string | null;
    onPilih: (id: string) => void;
    children?: ReactNode;
}) {
    const [mode, setMode] = useState<ModePeta>('3d');
    const [siap, setSiap] = useState(false);
    const [gagal, setGagal] = useState(false);
    const [pesan, setPesan] = useState<string | null>(null);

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
                            projects={proyek}
                            conflicts={konflik}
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
