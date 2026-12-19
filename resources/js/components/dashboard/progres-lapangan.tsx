import { Link, router } from '@inertiajs/react';
import { ArrowUpRight, HardHat } from 'lucide-react';
import { useId, useState } from 'react';
import { pelaksanaan } from '@/routes/proyek';
import type { ProjectItem } from '@/types/sipakainge';

/** 100% hanya untuk proyek selesai, yang ditandai dari halaman detail. */
const PROGRES_MAKS = 99;

function tanggalPendek(iso: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
    }).format(new Date(`${iso}T12:00:00`));
}

function BarisProgres({ project }: { project: ProjectItem }) {
    const id = useId();
    const tersimpan = project.progres ?? 0;
    // null berarti belum digeser, sehingga angka terbaru dari server tampil.
    const [draf, setDraf] = useState<number | null>(null);
    const [menyimpan, setMenyimpan] = useState(false);
    const [galat, setGalat] = useState<string | null>(null);
    const [berhasil, setBerhasil] = useState(false);
    const nilai = draf ?? tersimpan;

    const simpan = () => {
        setGalat(null);
        router.patch(
            pelaksanaan(project.id).url,
            { statusPelaksanaan: 'SEDANG_BERJALAN', progres: nilai },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setMenyimpan(true),
                onFinish: () => setMenyimpan(false),
                onError: (errors) =>
                    setGalat(
                        Object.values(errors)[0] ?? 'Progres gagal disimpan.',
                    ),
                onSuccess: (page) => {
                    const ditolak = (
                        page.props.flash as { error?: string | null }
                    )?.error;

                    if (ditolak) {
                        setGalat(ditolak);

                        return;
                    }

                    setDraf(null);
                    setBerhasil(true);
                },
            },
        );
    };

    return (
        <div className="grid items-center gap-4 p-5 sm:px-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,1fr)]">
            <div className="min-w-0">
                <Link
                    href={`/proyek/${project.id}`}
                    className="inline-flex items-start gap-1 text-lg font-bold text-[#12261f] hover:text-[#0f7a45]"
                >
                    {project.nama} — {project.ruasJalan}
                    <ArrowUpRight
                        aria-hidden="true"
                        className="mt-1 size-4 shrink-0"
                    />
                </Link>
                <p className="mt-1 text-sm leading-relaxed text-[#54685d]">
                    {project.kelurahan.join(', ')} · {project.dampakLabel} ·
                    target selesai {tanggalPendek(project.tanggalSelesai)}
                </p>
            </div>

            <div>
                <div className="flex items-center justify-between text-sm">
                    <label
                        htmlFor={id}
                        className="font-semibold text-[#54685d]"
                    >
                        Progres fisik
                    </label>
                    <span className="text-base font-extrabold text-[#0f7a45] tabular-nums">
                        {nilai}%
                    </span>
                </div>
                <div className="mt-1 flex items-center gap-3">
                    <input
                        id={id}
                        type="range"
                        min={0}
                        max={PROGRES_MAKS}
                        value={nilai}
                        disabled={menyimpan}
                        onChange={(event) => {
                            setDraf(Number(event.target.value));
                            setBerhasil(false);
                        }}
                        className="dash-range h-5 min-w-0 flex-1 cursor-pointer"
                    />
                    <button
                        type="button"
                        onClick={simpan}
                        disabled={menyimpan || nilai === tersimpan}
                        className="h-9 shrink-0 cursor-pointer rounded-full bg-[#0f7a45] px-4 text-sm font-bold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
                    >
                        {menyimpan ? 'Menyimpan…' : 'Simpan'}
                    </button>
                </div>
                <p
                    aria-live="polite"
                    className={`min-h-4 text-sm ${galat ? 'font-semibold text-red-700' : 'text-[#54685d]'}`}
                >
                    {galat ??
                        (berhasil
                            ? 'Progres tersimpan.'
                            : 'Tandai selesai dari detail proyek.')}
                </p>
            </div>
        </div>
    );
}

/** Progres proyek milik instansi yang sedang berjalan, tersimpan di server. */
export default function ProgresLapangan({
    projects,
}: {
    projects: ProjectItem[];
}) {
    const berjalan = projects.filter(
        (p) => !p.isZoneOnly && p.statusPelaksanaan === 'SEDANG_BERJALAN',
    );

    if (berjalan.length === 0) {
        return null;
    }

    return (
        <section
            aria-labelledby="progres-lapangan"
            className="dashboard-surface divide-y divide-[#eef2ea]"
        >
            <h2
                id="progres-lapangan"
                className="flex items-center gap-2 px-5 py-3 text-base font-bold text-[#12261f] sm:px-6"
            >
                <HardHat aria-hidden="true" className="size-4 text-[#0f7a45]" />
                Sedang dikerjakan
            </h2>
            {berjalan.map((project) => (
                <BarisProgres key={project.id} project={project} />
            ))}
        </section>
    );
}
