import 'maplibre-gl/dist/maplibre-gl.css';
import { MapLibreMap, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import type { MapOptions } from 'maplibre-gl';
import urlWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

setWorkerUrl(urlWorker);

const GAYA_PETA = 'https://tiles.openfreemap.org/styles/positron';
const BATAS_MAKASSAR: [[number, number], [number, number]] = [
    [119.35, -5.28],
    [119.59, -4.99],
];
const BATAS_TUNGGU = 8000;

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

/** Warna peta dasar disamakan dengan warna situs. */
function warnaiPetaDasar(map: MapLibreMap): void {
    for (const { id, type } of map.getStyle().layers) {
        if (type === 'background') {
            map.setPaintProperty(id, 'background-color', '#e6efdf');
        } else if (id === 'water') {
            map.setPaintProperty(id, 'fill-color', '#a7ccd6');
        } else if (id.includes('building')) {
            // Diganti bangunan 3D dari server sendiri.
            map.setLayoutProperty(id, 'visibility', 'none');
        }
    }
}

/**
 * Pasang peta Makassar. `onGagal` terpanggil bila WebGL tidak ada atau gaya
 * peta tidak datang dalam 8 detik. Kembalian melepas petanya.
 */
export function pasangPeta(
    wadah: HTMLElement,
    opsi: Pick<MapOptions, 'center' | 'zoom' | 'pitch' | 'bearing'>,
    onSiap: (map: MapLibreMap) => void,
    onGagal: () => void,
): () => void {
    let map: MapLibreMap;

    try {
        map = new MapLibreMap({
            ...opsi,
            container: wadah,
            style: GAYA_PETA,
            minZoom: 10,
            maxZoom: 18,
            maxPitch: 68,
            maxBounds: BATAS_MAKASSAR,
            cooperativeGestures: true,
            // Sumber data ditulis di kaki halaman agar tidak menutupi koridor.
            attributionControl: false,
            locale: TEKS_PETA,
        });
    } catch {
        // WebGL tidak tersedia.
        onGagal();

        return () => undefined;
    }

    let dilepas = false;
    const batas = window.setTimeout(onGagal, BATAS_TUNGGU);

    map.addControl(new NavigationControl(), 'top-left');
    map.once('style.load', () => {
        window.clearTimeout(batas);
        warnaiPetaDasar(map);
        onSiap(map);
    });
    map.getCanvas().addEventListener('webglcontextlost', () => {
        // MapLibre juga melepas WebGL saat halaman ditinggalkan.
        if (!dilepas) {
            onGagal();
        }
    });

    return () => {
        dilepas = true;
        window.clearTimeout(batas);
        map.remove();
    };
}
