import 'maplibre-gl/dist/maplibre-gl.css';
import type { Layer } from '@deck.gl/core';
import { PathLayer, ScatterplotLayer } from '@deck.gl/layers';
import { MapLibreOverlay } from '@deck.gl/maplibre';
import {
    LngLatBounds,
    MapLibreMap,
    Marker,
    NavigationControl,
    setWorkerUrl,
} from 'maplibre-gl';
import urlWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cahayaKota, lapisanBangunan } from '@/lib/bangunan-big';
import { warnaKonflik } from '@/lib/keadaan-peta';
import type { KeadaanProyek, ModePeta } from '@/lib/keadaan-peta';
import type { ConflictItem, ProjectItem } from '@/types/sipakainge';

setWorkerUrl(urlWorker);

const GAYA_PETA = 'https://tiles.openfreemap.org/styles/positron';
const BATAS_MAKASSAR: [[number, number], [number, number]] = [
    [119.35, -5.28],
    [119.59, -4.99],
];
const BATAS_TUNGGU = 8000;
const RADIUS_KONFLIK_M = 50;

const TEKS_PETA = {
    'CooperativeGesturesHandler.WindowsHelpText':
        'Tahan Ctrl sambil menggulir untuk memperbesar peta',
    'CooperativeGesturesHandler.MacHelpText':
        'Tahan ⌘ sambil menggulir untuk memperbesar peta',
    'CooperativeGesturesHandler.MobileHelpText':
        'Gunakan dua jari untuk menggeser peta',
    'NavigationControl.ResetBearing': 'Kembalikan arah utara',
    'NavigationControl.ZoomIn': 'Perbesar',
    'NavigationControl.ZoomOut': 'Perkecil',
};

type ProyekPeta = Pick<ProjectItem, 'id' | 'nama' | 'koridor'>;

type Props = {
    projects: ProyekPeta[];
    conflicts: ConflictItem[];
    keadaan: Record<string, KeadaanProyek>;
    label: Record<string, string>;
    mode: ModePeta;
    /** `null` menampilkan semua koridor sekaligus. */
    selectedProjectId: string | null;
    onSelectProject: (id: string) => void;
    /** Peta dasar tidak bisa dipakai sama sekali. */
    onPetaGagal: () => void;
    /** Peta jalan, tetapi bangunan BIG tidak tampil. */
    onBangunanGagal: () => void;
    onPetaSiap: () => void;
};

function warnaRgb(hex: string, alfa: number): [number, number, number, number] {
    const angka = Number.parseInt(hex.slice(1), 16);

    return [angka >> 16, (angka >> 8) & 255, angka & 255, alfa];
}

function titikTengah(koridor: [number, number][]): [number, number] {
    return koridor[Math.floor(koridor.length / 2)];
}

function gerakDikurangi(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Warna peta dasar disamakan dengan warna dashboard. */
function warnaiPetaDasar(map: MapLibreMap): void {
    for (const { id, type } of map.getStyle().layers) {
        if (type === 'background') {
            map.setPaintProperty(id, 'background-color', '#e6efdf');
        } else if (id === 'water') {
            map.setPaintProperty(id, 'fill-color', '#a7ccd6');
        } else if (id.includes('building')) {
            // Diganti bangunan 3D dari BIG.
            map.setLayoutProperty(id, 'visibility', 'none');
        }
    }
}

export default function PetaMakassar({
    projects,
    conflicts,
    keadaan,
    label,
    mode,
    selectedProjectId,
    onSelectProject,
    onPetaGagal,
    onBangunanGagal,
    onPetaSiap,
}: Props) {
    const wadahRef = useRef<HTMLDivElement>(null);
    const [peta, setPeta] = useState<{
        map: MapLibreMap;
        overlay: MapLibreOverlay;
    } | null>(null);
    const [bangunanSiap, setBangunanSiap] = useState(false);
    const [wadahLabel, setWadahLabel] = useState<Record<string, HTMLElement>>(
        {},
    );

    const petaGagal = useEffectEvent(onPetaGagal);
    const petaSiap = useEffectEvent(onPetaSiap);
    const bangunanGagal = useEffectEvent(onBangunanGagal);

    const terpilih = projects.find(
        (project) => project.id === selectedProjectId,
    );
    const pusatTerpilih = terpilih ? titikTengah(terpilih.koridor) : undefined;
    const pusatAwal = useEffectEvent(
        (): [number, number] => pusatTerpilih ?? [119.45, -5.16],
    );
    const adaPilihanAwal = useEffectEvent(() => pusatTerpilih !== undefined);
    const modeAwal = useEffectEvent(() => mode);

    useEffect(() => {
        const wadah = wadahRef.current;

        if (!wadah) {
            return;
        }

        let map: MapLibreMap;

        try {
            map = new MapLibreMap({
                container: wadah,
                style: GAYA_PETA,
                center: pusatAwal(),
                zoom: adaPilihanAwal() ? 15.6 : 11.5,
                pitch: modeAwal() === '3d' ? 58 : 0,
                bearing: modeAwal() === '3d' ? -24 : 0,
                minZoom: 10,
                maxZoom: 18,
                maxPitch: 68,
                maxBounds: BATAS_MAKASSAR,
                cooperativeGestures: true,
                // Sumber data ditulis di bawah peta agar tidak menutupi koridor.
                attributionControl: false,
                locale: TEKS_PETA,
            });
        } catch {
            // WebGL tidak tersedia.
            petaGagal();

            return;
        }

        let dimuat = false;
        let dilepas = false;
        const batas = window.setTimeout(() => {
            if (!dimuat) {
                petaGagal();
            }
        }, BATAS_TUNGGU);

        map.addControl(new NavigationControl(), 'top-left');
        map.once('style.load', () => {
            dimuat = true;
            window.clearTimeout(batas);
            warnaiPetaDasar(map);

            const overlay = new MapLibreOverlay({
                interleaved: true,
                effects: [cahayaKota()],
                layers: [],
            });
            map.addControl(overlay);
            setPeta({ map, overlay });
            petaSiap();
        });
        map.getCanvas().addEventListener('webglcontextlost', () => {
            // MapLibre juga melepas WebGL saat halaman ditinggalkan.
            if (!dilepas) {
                petaGagal();
            }
        });

        return () => {
            dilepas = true;
            window.clearTimeout(batas);
            setPeta(null);
            map.remove();
        };
    }, []);

    const tampilkanBangunan = mode === '3d';
    const adaPilihan = terpilih !== undefined;

    useEffect(() => {
        // Bangunan baru dimuat saat kamera sudah dekat.
        if (!peta || bangunanSiap || !tampilkanBangunan || !adaPilihan) {
            return;
        }

        const batas = window.setTimeout(() => bangunanGagal(), BATAS_TUNGGU);

        return () => window.clearTimeout(batas);
    }, [peta, bangunanSiap, tampilkanBangunan, adaPilihan]);

    useEffect(() => {
        if (!peta) {
            return;
        }

        // Koridor tetap terlihat walau terhalang bangunan.
        const diAtasBangunan = { depthCompare: 'always' as const };
        const tebal = (project: ProyekPeta) =>
            project.id === selectedProjectId ? 9 : 6;
        const jalur = {
            data: projects,
            getPath: (project: ProyekPeta) => project.koridor,
            widthUnits: 'pixels' as const,
            capRounded: true,
            jointRounded: true,
            parameters: diAtasBangunan,
        };
        const layers: Layer[] = [
            lapisanBangunan({
                tampil: tampilkanBangunan,
                onPotonganSiap: () => setBangunanSiap(true),
            }),
            new ScatterplotLayer<ConflictItem>({
                id: 'zona-konflik',
                data: conflicts.filter((c) => c.status !== 'TERSELESAIKAN'),
                getPosition: (c) => c.center,
                getRadius: RADIUS_KONFLIK_M,
                radiusMinPixels: 14,
                stroked: true,
                lineWidthUnits: 'pixels',
                getLineWidth: 2,
                getFillColor: (c) => warnaRgb(warnaKonflik(c.tipe), 60),
                getLineColor: (c) => warnaRgb(warnaKonflik(c.tipe), 190),
                parameters: diAtasBangunan,
            }),
            new PathLayer<ProyekPeta>({
                ...jalur,
                id: 'koridor-tepi',
                getColor: [255, 255, 255, 235],
                getWidth: (project) => tebal(project) + 5,
                updateTriggers: { getWidth: selectedProjectId },
            }),
            new PathLayer<ProyekPeta>({
                ...jalur,
                id: 'koridor',
                pickable: true,
                getColor: (project) =>
                    warnaRgb(
                        keadaan[project.id].color,
                        keadaan[project.id].muted ? 130 : 255,
                    ),
                getWidth: tebal,
                onClick: ({ object }) => {
                    if (object) {
                        onSelectProject(object.id);
                    }
                },
                updateTriggers: {
                    getColor: keadaan,
                    getWidth: selectedProjectId,
                },
            }),
        ];

        peta.overlay.setProps({ layers });
    }, [
        peta,
        projects,
        conflicts,
        keadaan,
        selectedProjectId,
        tampilkanBangunan,
        onSelectProject,
    ]);

    // Label dibuat sebagai tombol HTML agar bisa dipilih lewat keyboard.
    const kunciLabel = JSON.stringify(
        projects.map(({ id, koridor }) => [id, titikTengah(koridor)]),
    );

    useEffect(() => {
        if (!peta) {
            return;
        }

        const titik = JSON.parse(kunciLabel) as [string, [number, number]][];
        const sudah: [number, number][] = [];
        const wadah: Record<string, HTMLElement> = {};
        const markers = titik.map(([id, posisi]) => {
            // Proyek di ruas yang sama ditumpuk ke atas agar tidak bertindih.
            const berdekatan = sudah.filter(
                ([bujur, lintang]) =>
                    Math.hypot(bujur - posisi[0], lintang - posisi[1]) < 0.003,
            );
            sudah.push(posisi);
            wadah[id] = document.createElement('div');

            return new Marker({
                element: wadah[id],
                anchor: 'bottom',
                offset: [0, -12 - berdekatan.length * 32],
            })
                .setLngLat(berdekatan[0] ?? posisi)
                .addTo(peta.map);
        });
        setWadahLabel(wadah);

        return () => {
            markers.forEach((marker) => marker.remove());
            setWadahLabel({});
        };
    }, [peta, kunciLabel]);

    const [lihat, setLihat] = useState(0);
    const lihatSemua = useEffectEvent(() => {
        if (!peta || projects.length === 0) {
            return;
        }

        const batas = new LngLatBounds();
        projects.forEach((project) =>
            project.koridor.forEach((titik) => batas.extend(titik)),
        );
        const sempit = peta.map.getContainer().clientWidth < 520;
        peta.map.fitBounds(batas, {
            padding: sempit
                ? { top: 130, right: 80, bottom: 30, left: 80 }
                : { top: 100, right: 110, bottom: 40, left: 110 },
            maxZoom: 15.6,
            pitch: mode === '3d' ? 25 : 0,
            bearing: 0,
            duration: gerakDikurangi() ? 0 : 1600,
        });
    });

    const [bujur, lintang] = pusatTerpilih ?? [];

    useEffect(() => {
        if (!peta) {
            return;
        }

        if (bujur === undefined || lintang === undefined) {
            lihatSemua();

            return;
        }

        peta.map.easeTo({
            center: [bujur, lintang],
            zoom: Math.max(peta.map.getZoom(), 15.6),
            pitch: mode === '3d' ? 58 : 0,
            bearing: mode === '3d' ? -24 : 0,
            duration: gerakDikurangi() ? 0 : 1400,
        });
    }, [peta, bujur, lintang, mode, kunciLabel]);

    useEffect(() => {
        if (lihat > 0) {
            lihatSemua();
        }
    }, [lihat]);

    return (
        <>
            <div
                ref={wadahRef}
                className="peta-makassar h-full w-full"
                role="region"
                aria-label="Peta Makassar dengan koridor proyek dan zona konflik"
            />
            {peta && projects.length > 1 && (
                <button
                    type="button"
                    onClick={() => setLihat((n) => n + 1)}
                    className="absolute top-16 right-4 cursor-pointer rounded-full border border-white/80 bg-white/90 px-3.5 py-1.5 text-sm font-bold text-[#12261f] shadow-[0_12px_30px_-18px_rgba(16,45,37,0.55)] backdrop-blur-md hover:bg-white"
                >
                    Seluruh kota
                </button>
            )}
            {peta && adaPilihan && tampilkanBangunan && !bangunanSiap && (
                <p
                    role="status"
                    className="absolute top-16 left-16 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#54685d]"
                >
                    Memuat bangunan…
                </p>
            )}
            {projects.map((project) => {
                const wadah = wadahLabel[project.id];

                if (!wadah) {
                    return null;
                }

                const dipilih = project.id === selectedProjectId;

                return createPortal(
                    <button
                        type="button"
                        aria-label={`Pilih ${project.id} ${project.nama}`}
                        aria-pressed={dipilih}
                        onClick={() => onSelectProject(project.id)}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full border bg-white px-2.5 py-1 text-xs font-bold whitespace-nowrap text-[#12261f] shadow-[0_8px_20px_-10px_rgba(16,45,37,0.7)] focus-visible:ring-2 focus-visible:ring-[#1bab65] focus-visible:outline-none ${
                            dipilih ? 'border-[#12261f]' : 'border-[#dce6d8]'
                        }`}
                    >
                        <span
                            className="size-2 rounded-full"
                            style={{
                                backgroundColor: keadaan[project.id].color,
                            }}
                        />
                        {label[project.id]}
                    </button>,
                    wadah,
                    project.id,
                );
            })}
        </>
    );
}
