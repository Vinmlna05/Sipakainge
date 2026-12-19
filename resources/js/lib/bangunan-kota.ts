import type { MapLibreMap } from 'maplibre-gl';

const ID = 'bangunan-kota';

/**
 * Bangunan 3D Makassar dari ubin di server sendiri (`public/peta/bangunan`),
 * dibuat oleh `scripts/buat-bangunan.py`.
 */
export function pasangBangunan(
    map: MapLibreMap,
    tampil: boolean,
    onSiap: () => void,
    onGagal: () => void,
): void {
    map.addSource(ID, {
        type: 'vector',
        tiles: [`${window.location.origin}/peta/bangunan/{z}/{x}/{y}.pbf`],
        bounds: [119.36, -5.25, 119.56, -5.04],
        minzoom: 13,
        maxzoom: 14,
    });
    map.setLight({ anchor: 'map', position: [1.3, 210, 40], intensity: 0.38 });

    // Nama jalan tetap berada di atas bangunan.
    const labelPertama = map
        .getStyle()
        .layers.find(({ type }) => type === 'symbol')?.id;
    map.addLayer(
        {
            id: ID,
            type: 'fill-extrusion',
            source: ID,
            'source-layer': 'bangunan',
            minzoom: 13,
            layout: { visibility: tampil ? 'visible' : 'none' },
            paint: {
                'fill-extrusion-color': [
                    'interpolate',
                    ['linear'],
                    ['get', 't'],
                    3,
                    '#f3f5ea',
                    12,
                    '#e3ebcf',
                    40,
                    '#c3d89a',
                ],
                'fill-extrusion-height': ['get', 't'],
                'fill-extrusion-vertical-gradient': true,
            },
        },
        labelPertama,
    );

    const periksa = () => {
        if (
            map.getZoom() < 13 ||
            map.getLayoutProperty(ID, 'visibility') !== 'visible'
        ) {
            return;
        }

        if (map.querySourceFeatures(ID, { sourceLayer: 'bangunan' }).length) {
            map.off('idle', periksa);
            onSiap();
        } else {
            onGagal();
        }
    };
    map.on('idle', periksa);
}

export function tampilkanBangunanKota(map: MapLibreMap, tampil: boolean): void {
    map.setLayoutProperty(ID, 'visibility', tampil ? 'visible' : 'none');
}
