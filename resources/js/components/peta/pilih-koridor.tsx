import { Marker } from 'maplibre-gl';
import type { GeoJSONSource, MapLibreMap } from 'maplibre-gl';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { rentang } from '@/components/petugas/data-petugas';
import { labelInstansi } from '@/lib/instansi';
import { pasangPeta } from '@/lib/peta-dasar';
import type { ZonaTerpakai } from '@/types/sipakainge';

type Titik = [number, number];

const TITIK_MAKS = 30;
/** Lebar pita 50 m kiri dan kanan, dalam piksel pada zoom 10 di Makassar. */
const PITA_PADA_ZOOM_10 = 100 / ((78_271.517 * Math.cos(0.09)) / 2 ** 10);

function garis(koridor: Titik[]): GeoJSON.Feature {
    return {
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: koridor },
    };
}

function kumpulan(features: GeoJSON.Feature[]): GeoJSON.FeatureCollection {
    return { type: 'FeatureCollection', features };
}

function pasangLapisan(map: MapLibreMap): void {
    map.addSource('zona', { type: 'geojson', data: kumpulan([]) });
    map.addSource('koridor', { type: 'geojson', data: kumpulan([]) });
    const layout = { 'line-cap': 'round', 'line-join': 'round' } as const;

    map.addLayer({
        id: 'zona-pita',
        type: 'line',
        source: 'zona',
        layout,
        paint: {
            'line-color': '#e28a24',
            'line-opacity': 0.22,
            'line-width': [
                'interpolate',
                ['exponential', 2],
                ['zoom'],
                10,
                PITA_PADA_ZOOM_10,
                18,
                PITA_PADA_ZOOM_10 * 2 ** 8,
            ],
        },
    });
    map.addLayer({
        id: 'zona-garis',
        type: 'line',
        source: 'zona',
        layout,
        paint: { 'line-color': '#a84a08', 'line-width': 4 },
    });
    map.addLayer({
        id: 'koridor-garis',
        type: 'line',
        source: 'koridor',
        layout,
        paint: { 'line-color': '#0f7a45', 'line-width': 7 },
    });
    map.addLayer({
        id: 'koridor-titik',
        type: 'circle',
        source: 'koridor',
        paint: {
            'circle-radius': 7,
            'circle-color': '#ffffff',
            'circle-stroke-color': '#0f7a45',
            'circle-stroke-width': 4,
        },
    });
}

/** Gambar jalur pekerjaan langsung di peta: satu klik menambah satu titik. */
export default function PilihKoridor({
    titik,
    onUbah,
    zona,
    pusat,
}: {
    titik: Titik[];
    onUbah: (titik: Titik[]) => void;
    /** Jalur instansi lain, dengan pita 50 m di kiri dan kanannya. */
    zona: ZonaTerpakai[];
    /** Titik tengah ruas yang dipilih di formulir. */
    pusat?: Titik;
}) {
    const wadah = useRef<HTMLDivElement>(null);
    const [map, setMap] = useState<MapLibreMap | null>(null);
    const [gagal, setGagal] = useState(false);

    const tambah = useEffectEvent((baru: Titik) => {
        if (titik.length < TITIK_MAKS) {
            onUbah([...titik, baru]);
        }
    });
    const awal = useEffectEvent(() => titik[0] ?? pusat);

    useEffect(() => {
        if (!wadah.current) return;
        const mulai = awal();
        const lepas = pasangPeta(
            wadah.current,
            { center: mulai ?? [119.44, -5.155], zoom: mulai ? 16 : 12.5 },
            (peta) => {
                pasangLapisan(peta);
                peta.getCanvas().style.cursor = 'crosshair';
                peta.on('click', ({ lngLat }) =>
                    tambah([
                        Number(lngLat.lng.toFixed(6)),
                        Number(lngLat.lat.toFixed(6)),
                    ]),
                );
                setMap(peta);
            },
            () => setGagal(true),
        );

        return () => {
            setMap(null);
            lepas();
        };
    }, []);

    useEffect(() => {
        void map?.getSource<GeoJSONSource>('koridor')?.setData(
            kumpulan([
                garis(titik),
                ...titik.map((t): GeoJSON.Feature => ({
                    type: 'Feature',
                    properties: {},
                    geometry: { type: 'Point', coordinates: t },
                })),
            ]),
        );
    }, [map, titik]);

    useEffect(() => {
        if (!map) return;
        void map
            .getSource<GeoJSONSource>('zona')
            ?.setData(kumpulan(zona.map((z) => garis(z.koridor))));
        const penanda = zona.map((z, i) => {
            // Label yang berdekatan ditumpuk ke atas agar semuanya terbaca.
            const tumpukan = zona
                .slice(0, i)
                .filter(
                    ({ koridor: [[x, y]] }) =>
                        Math.hypot(x - z.koridor[0][0], y - z.koridor[0][1]) <
                        0.002,
                ).length;
            const el = document.createElement('div');
            el.className = 'pt-zona';
            el.textContent = `${labelInstansi(z.instansi)} ${rentang(z.tanggalMulai, z.tanggalSelesai)}`;

            return new Marker({
                element: el,
                anchor: 'bottom',
                offset: [0, -8 - tumpukan * 32],
            })
                .setLngLat(z.koridor[0])
                .addTo(map);
        });

        return () => penanda.forEach((p) => p.remove());
    }, [map, zona]);

    const [bujur, lintang] = pusat ?? [];
    const sudahAdaTitik = useEffectEvent(() => titik.length > 0);

    useEffect(() => {
        if (!map || bujur === undefined || lintang === undefined) return;
        // Jalur yang sudah digambar tidak ditinggalkan.
        if (!sudahAdaTitik()) {
            map.jumpTo({ center: [bujur, lintang], zoom: 16 });
        }
    }, [map, bujur, lintang]);

    if (gagal) {
        return (
            <p className="pt-kosong" role="status">
                Peta belum bisa dimuat. Muat ulang halaman ini.
            </p>
        );
    }

    return (
        <>
            <div className="pb-peta">
                {!map && (
                    <p className="pb-peta__pesan" role="status">
                        Memuat peta…
                    </p>
                )}
                <div
                    ref={wadah}
                    className="peta-makassar h-full w-full"
                    role="region"
                    aria-label="Peta untuk menggambar jalur pekerjaan"
                />
            </div>
            <div className="pt-aksi">
                <p role="status">
                    {titik.length === 0
                        ? 'Klik peta di awal, belokan, dan ujung pekerjaan.'
                        : `${titik.length} titik dipasang.`}
                </p>
                <button
                    type="button"
                    className="pt-tombol"
                    disabled={!map || titik.length >= TITIK_MAKS}
                    onClick={() => {
                        const { lng, lat } = map!.getCenter();
                        onUbah([
                            ...titik,
                            [Number(lng.toFixed(6)), Number(lat.toFixed(6))],
                        ]);
                    }}
                >
                    Titik di tengah peta
                </button>
                <button
                    type="button"
                    className="pt-tombol"
                    disabled={titik.length === 0}
                    onClick={() => onUbah(titik.slice(0, -1))}
                >
                    Hapus titik terakhir
                </button>
            </div>
        </>
    );
}
