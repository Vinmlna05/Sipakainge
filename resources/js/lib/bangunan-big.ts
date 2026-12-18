import { AmbientLight, DirectionalLight, LightingEffect } from '@deck.gl/core';
import type { UpdateParameters } from '@deck.gl/core';
import { Tile3DLayer } from '@deck.gl/geo-layers';
import { SimpleMeshLayer } from '@deck.gl/mesh-layers';
import { I3SLoader } from '@loaders.gl/i3s';

const URL_BANGUNAN =
    'https://geoservices.big.go.id/rbi/rest/services/Hosted/Sulsel_Bangunan_LOD_1/SceneServer/layers/0';

type IsiPotongan = {
    attributes?: Record<string, unknown>;
    featureIds?: unknown;
} | null;

/**
 * deck.gl mengisi arah permukaan yang kosong dengan nol lalu menganggapnya
 * sah, sehingga bangunan tampak rata. Di sini arah selalu dihitung per bidang.
 */
class LapisanBangunan extends SimpleMeshLayer {
    static layerName = 'LapisanBangunan';

    updateState(params: UpdateParameters<this>): void {
        super.updateState(params);
        this.setState({ hasNormals: false });
    }
}

type Opsi = {
    tampil: boolean;
    onPotonganSiap: () => void;
};

/**
 * Data BIG membawa warna sendiri. Dengan menyisakan posisinya saja, deck.gl
 * menghitung arah tiap bidang, jadi atap dan dinding punya terang berbeda.
 */
function sisakanBentuk(isi: IsiPotongan): void {
    if (isi?.attributes?.positions) {
        isi.attributes = { positions: isi.attributes.positions };
        isi.featureIds = null;
    }
}

/** Bangunan 3D Makassar dari BIG, dimuat bertahap sesuai arah kamera. */
export function lapisanBangunan({ tampil, onPotonganSiap }: Opsi) {
    return new Tile3DLayer({
        id: 'bangunan-big',
        data: URL_BANGUNAN,
        loaders: [I3SLoader],
        visible: tampil,
        loadOptions: {
            i3s: { coordinateSystem: 'meter-offsets' },
            tileset: { maximumMemoryUsage: 256 },
        },
        _getMeshColor: () => [232, 240, 226, 255],
        _subLayerProps: {
            mesh: {
                // Bahan PBR bawaan menggambar bangunan BIG tembus pandang.
                type: LapisanBangunan,
                material: {
                    ambient: 0.5,
                    diffuse: 0.42,
                    shininess: 1,
                    specularColor: [0, 0, 0],
                },
            },
        },
        onTileLoad: (potongan) => {
            sisakanBentuk(potongan.content as IsiPotongan);
            onPotonganSiap();
        },
    });
}

export function cahayaKota(): LightingEffect {
    return new LightingEffect({
        ambient: new AmbientLight({ color: [255, 255, 255], intensity: 1 }),
        matahari: new DirectionalLight({
            color: [255, 250, 235],
            intensity: 1.5,
            direction: [-1, 2, -3],
        }),
    });
}
