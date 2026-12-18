export type Kotak = { x: number; y: number; w: number; h: number };

export type LabelPeta = {
    id: string;
    /** Titik koridor yang ditunjuk label. */
    titik: [number, number];
    w: number;
    h: number;
};

const JARAK = 4;
const BARIS_MAKS = 6;

function bertumpuk(a: Kotak, b: Kotak): boolean {
    return (
        a.x < b.x + b.w + JARAK &&
        b.x < a.x + a.w + JARAK &&
        a.y < b.y + b.h + JARAK &&
        b.y < a.y + a.h + JARAK
    );
}

/**
 * Tempatkan label peta tanpa saling menutupi. Label yang lebih dulu di daftar
 * mendapat posisi terdekat dengan titiknya; sisanya bergeser menjauh.
 */
export function tataLabel(
    labels: LabelPeta[],
    batas: Kotak,
    halangan: Kotak[] = [],
): Record<string, Kotak> {
    const terpakai = [...halangan];
    const hasil: Record<string, Kotak> = {};

    for (const { id, titik, w, h } of labels) {
        const [x, y] = titik;
        const kandidat: Kotak[] = [];

        for (let baris = 0; baris < BARIS_MAKS; baris += 1) {
            const geser = 10 + baris * (h + JARAK + 1);

            for (const ky of [y - geser - h, y + geser]) {
                for (const kx of [x + 12, x - 12 - w]) {
                    kandidat.push({
                        x: Math.min(
                            Math.max(kx, batas.x),
                            batas.x + batas.w - w,
                        ),
                        y: Math.min(
                            Math.max(ky, batas.y),
                            batas.y + batas.h - h,
                        ),
                        w,
                        h,
                    });
                }
            }
        }

        const kotak =
            kandidat.find((k) => !terpakai.some((t) => bertumpuk(k, t))) ??
            kandidat[0];
        hasil[id] = kotak;
        terpakai.push(kotak);
    }

    return hasil;
}
