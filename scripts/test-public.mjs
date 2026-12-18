import assert from 'node:assert/strict';
import {
    kelurahan,
    publicProjects,
    filterProjects,
    visible,
    normalize,
} from '../public/sipakainge/data.js';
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
console.log(
    'PASS: 153 kelurahan, aturan data publik, filter, dan hasil kosong.',
);
