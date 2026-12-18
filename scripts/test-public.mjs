import assert from 'node:assert/strict';
import {
    kelurahan,
    publicProjects,
    filterProjects,
    visible,
    normalize,
    setProjects,
} from '../public/sipakainge/data.js';
import { mountCity } from '../public/sipakainge/scene.js';
const hari = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const proyek = (id, ruas, kel, mulai, selesai, status, dampak) => ({
    id,
    nama: id,
    ruas,
    instansi: 'PDAM',
    kelurahanIds: [kel],
    tanggalMulai: hari(mulai),
    tanggalSelesai: hari(selesai),
    statusIzin: 'Berizin',
    statusPelaksanaan: status,
    dampak,
});
// Bentuknya sama dengan jawaban `/publik/data`.
setProjects([
    proyek(
        'S1',
        'Jl. Aroepala',
        'rappocini-gunung-sari',
        -3,
        11,
        'Sedang berjalan',
        'Penyempitan lajur',
    ),
    proyek(
        'S3',
        'Jl. Pengayoman',
        'panakkukang-masale',
        2,
        12,
        'Direncanakan',
        'Tidak ada',
    ),
    proyek(
        'S5',
        'Jl. Penghibur',
        'ujung-pandang-losari',
        -40,
        -10,
        'Selesai',
        'Tidak ada',
    ),
    proyek(
        'S7',
        'Jl. Perintis Kemerdekaan',
        'tamalanrea-tamalanrea',
        15,
        45,
        'Direncanakan',
        'Tidak ada',
    ),
    proyek(
        'S8',
        'Jl. Perintis Kemerdekaan',
        'biringkanaya-daya',
        -10,
        5,
        'Sedang berjalan',
        'Penutupan sebagian',
    ),
]);
assert.equal(kelurahan.length, 153);
assert.equal(new Set(kelurahan.map((k) => k.id)).size, 153);
assert.equal(new Set(kelurahan.map((k) => k.kecamatan)).size, 15);
assert.deepEqual(
    filterProjects()
        .map((p) => p.id)
        .sort((a, b) => a.localeCompare(b)),
    ['S1', 'S3', 'S5', 'S7', 'S8'],
);
assert.equal(filterProjects('rappocini-gunung-sari')[0].id, 'S1');
assert.equal(filterProjects('biringkanaya-untia').length, 0);
assert.equal(filterProjects('', 'Aroepala')[0].id, 'S1');
assert.equal(filterProjects('', '', 'Sedang berjalan').length, 2);
assert.equal(filterProjects('', '', 'Direncanakan').length, 2);
assert.equal(filterProjects('', '', 'Selesai').length, 1);
assert.equal(
    visible({ ...publicProjects[0], statusIzin: 'Dalam pengajuan' }),
    false,
);
assert.equal(
    visible({ ...publicProjects[0], statusIzin: 'Perlu revisi' }),
    false,
);
assert.equal(
    visible(
        {
            ...publicProjects[0],
            statusPelaksanaan: 'Selesai',
            tanggalSelesai: '2020-01-01',
        },
        '2026-12-18',
    ),
    false,
);
assert.equal(
    visible(
        {
            ...publicProjects[0],
            statusPelaksanaan: 'Direncanakan',
            tanggalMulai: '2027-02-01',
        },
        '2026-12-18',
    ),
    false,
);
assert.equal(normalize('Pa’Baeng-Baeng'), 'pabaengbaeng');
// Geometry smoke test in a mock canvas: render on scroll; reduced-motion camera is static.
let cb,
    scrollHandler,
    points = [],
    reduced = false;
const noop = () => {};
const context = {
    setTransform: noop,
    clearRect: () => {
        points = [];
    },
    save: noop,
    restore: noop,
    translate: noop,
    scale: noop,
    createRadialGradient: () => ({ addColorStop: noop }),
    beginPath: noop,
    arc: noop,
    fill: noop,
    stroke: noop,
    moveTo: (x, y) => points.push([x, y]),
    lineTo: (x, y) => points.push([x, y]),
    closePath: noop,
};
globalThis.matchMedia = () => ({
    get matches() {
        return reduced;
    },
    addEventListener: noop,
    removeEventListener: noop,
});
globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
};
globalThis.window = {
    addEventListener: (n, f) => {
        if (n === 'scroll') scrollHandler = f;
    },
    removeEventListener: noop,
};
globalThis.requestAnimationFrame = (f) => ((cb = f), 1);
globalThis.cancelAnimationFrame = noop;
globalThis.devicePixelRatio = 1;
globalThis.innerHeight = 900;
globalThis.scrollY = 0;
const stop = mountCity({
    getContext: () => context,
    getBoundingClientRect: () => ({ width: 650, height: 500 }),
});
cb();
assert.ok(points.length > 100);
assert.ok(points.flat().every(Number.isFinite));
const before = JSON.stringify(points);
scrollY = 450;
scrollHandler();
cb();
assert.notEqual(JSON.stringify(points), before);
reduced = true;
scrollHandler();
cb();
assert.equal(JSON.stringify(points), before);
stop();
console.log(
    'PASS: 153 kelurahan, seed dan aturan publik, filter, empty state data, geometri 3D berubah saat scroll, reduced motion statis.',
);
