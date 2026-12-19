/**
 * Uji alur demo dari awal sampai akhir (PRD Bagian 18), dua kali berturut-turut.
 *
 *   npm run uji:demo
 *
 * Memakai server PHP dan database SQLite sementara, jadi data di `.env` tidak
 * tersentuh. Gemini dipanggil sungguhan bila SECRET_SUMO_POD_API_KEY terisi.
 * PHP diambil dari PATH, atau dari variabel PHP_BIN.
 */
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import {
    closeSync,
    mkdtempSync,
    openSync,
    readFileSync,
    rmSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PHP = process.env.PHP_BIN ?? 'php';
const PUTARAN = 2;
const SANDI_SEED = '12345678';
const KORIDOR_AROEPALA = [
    [119.4566, -5.17603],
    [119.4572, -5.1763],
];

const kerja = mkdtempSync(join(tmpdir(), 'sipakainge-uji-'));
const database = join(kerja, 'uji.sqlite');
closeSync(openSync(database, 'w'));

const lingkungan = {
    ...process.env,
    APP_ENV: 'testing',
    APP_DEBUG: 'true',
    DB_CONNECTION: 'sqlite',
    DB_DATABASE: database,
    DB_URL: '',
    CACHE_STORE: 'database',
    SESSION_DRIVER: 'database',
    QUEUE_CONNECTION: 'sync',
    LOG_CHANNEL: 'stderr',
};

const proses = [];
const catatan = [];

function artisan(...argumen) {
    const hasil = spawnSync(PHP, ['artisan', ...argumen], {
        cwd: AKAR,
        env: lingkungan,
        encoding: 'utf8',
    });
    assert.equal(
        hasil.status,
        0,
        `artisan ${argumen.join(' ')} gagal:\n${hasil.stdout}${hasil.stderr}`,
    );
}

function portKosong() {
    return new Promise((selesai, gagal) => {
        const server = createServer();
        server.once('error', gagal);
        server.listen(0, '127.0.0.1', () => {
            const { port } = server.address();
            server.close(() => selesai(port));
        });
    });
}

async function jalankanServer(tambahan = {}) {
    const port = await portKosong();
    const log = join(kerja, `server-${port}.log`);
    const keluaran = openSync(log, 'w');
    catatan.push(log);
    const anak = spawn(
        PHP,
        [
            '-S',
            `127.0.0.1:${port}`,
            join(
                AKAR,
                'vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php',
            ),
        ],
        {
            cwd: join(AKAR, 'public'),
            env: {
                ...lingkungan,
                APP_URL: `http://127.0.0.1:${port}`,
                ...tambahan,
            },
            stdio: ['ignore', keluaran, keluaran],
        },
    );
    closeSync(keluaran);
    proses.push(anak);

    const url = `http://127.0.0.1:${port}`;

    for (let i = 0; i < 50; i += 1) {
        try {
            if ((await fetch(`${url}/up`)).ok) {
                return { url, log };
            }
        } catch {
            // Server belum siap.
        }

        await new Promise((lanjut) => setTimeout(lanjut, 200));
    }

    throw new Error(`Server tidak menyala:\n${readFileSync(log, 'utf8')}`);
}

/** Satu peramban dengan cookie sendiri. */
class Perangkat {
    #cookie = new Map();

    constructor(nama, url) {
        this.nama = nama;
        this.url = url;
    }

    async #minta(jalur, opsi = {}) {
        const jawaban = await fetch(this.url + jalur, {
            redirect: 'manual',
            ...opsi,
            headers: {
                Cookie: [...this.#cookie]
                    .map(([nama, nilai]) => `${nama}=${nilai}`)
                    .join('; '),
                Referer: this.url + (this.halaman ?? '/'),
                ...opsi.headers,
            },
        });

        for (const baris of jawaban.headers.getSetCookie()) {
            const [pasangan] = baris.split(';');
            const pemisah = pasangan.indexOf('=');
            this.#cookie.set(
                pasangan.slice(0, pemisah),
                pasangan.slice(pemisah + 1),
            );
        }

        return jawaban;
    }

    async status(jalur) {
        return (await this.#minta(jalur)).status;
    }

    /** Buka halaman penuh, seperti mengetik alamat di peramban. */
    async buka(jalur) {
        const jawaban = await this.#minta(jalur);
        const isi = await jawaban.text();
        assert.equal(
            jawaban.status,
            200,
            `${this.nama} membuka ${jalur}: ${jawaban.status}`,
        );
        const data = isi.match(
            /<script[^>]*data-page="app"[^>]*>([\s\S]*?)<\/script>/,
        );
        assert.ok(data, `${jalur} bukan halaman Inertia`);
        this.halaman = jalur;

        return JSON.parse(data[1]);
    }

    /** Ambil props yang menyusul, seperti yang dilakukan Inertia. */
    async susulan(jalur, halaman, nama) {
        const jawaban = await this.#minta(jalur, {
            headers: {
                'X-Inertia': 'true',
                'X-Inertia-Version': halaman.version ?? '',
                'X-Inertia-Partial-Component': halaman.component,
                'X-Inertia-Partial-Data': nama,
            },
        });
        assert.equal(jawaban.status, 200, `${this.nama} memuat ${nama}`);

        return (await jawaban.json()).props[nama];
    }

    async kirim(metode, jalur, isi = {}) {
        const jawaban = await this.#minta(jalur, {
            method: metode,
            headers: {
                'Content-Type': 'application/json',
                Accept: 'text/html',
                'X-XSRF-TOKEN': decodeURIComponent(
                    this.#cookie.get('XSRF-TOKEN') ?? '',
                ),
            },
            body: JSON.stringify(isi),
        });
        assert.ok(
            [302, 303].includes(jawaban.status),
            `${this.nama} ${metode} ${jalur}: ${jawaban.status}`,
        );

        const tujuan = new URL(jawaban.headers.get('location'), this.url);

        return this.buka(tujuan.pathname + tujuan.search);
    }

    async masuk(email) {
        await this.buka('/login');

        return this.kirim('POST', '/login', { email, password: SANDI_SEED });
    }
}

function hari(selisih) {
    const sekarang = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Makassar',
    }).format(new Date());
    const tanggal = new Date(`${sekarang}T00:00:00Z`);
    tanggal.setUTCDate(tanggal.getUTCDate() + selisih);

    return tanggal.toISOString().slice(0, 10);
}

function proyekIsp(mulai, selesai) {
    return {
        nama: 'Galian fiber Aroepala',
        instansi: 'ISP',
        jenisPekerjaan: 'FIBER_OPTIK',
        ruasJalan: 'Jl. Aroepala',
        kelurahan: ['Gunung Sari'],
        picNama: 'PIC Rahasia Uji',
        picKontak: '0812-0000-9999',
        tanggalMulai: hari(mulai),
        tanggalSelesai: hari(selesai),
        dampakAkses: 'PENYEMPITAN_LAJUR',
        dampakKeterangan: null,
        koridor: KORIDOR_AROEPALA,
        caraKerja: {
            metode: 'BOR_MENDATAR',
            posisi: 'LUAR_BAHU',
            kedalaman: 1.5,
            pemulihan: 'SEMULA',
            lalulintas: 'BERGANTIAN',
        },
        dokumen: [
            'SURAT_PERMOHONAN',
            'SURAT_PERNYATAAN',
            'GAMBAR_TEKNIS',
            'IZIN_USAHA',
            'JAMINAN',
        ],
    };
}

async function metrikAdmin(admin) {
    const { props } = await admin.buka('/dashboard');
    const m = props.metrics;

    return [
        m.totalProyek,
        m.sedangBerjalan,
        m.potensiKonflik,
        m.perluKoordinasi,
    ];
}

/** Buka rekomendasi dan tunggu hasilnya, seperti pengguna di depan layar. */
async function bukaRekomendasi(perangkat, id) {
    const jalur = `/rekomendasi/${id}`;
    const mulai = performance.now();
    const halaman = await perangkat.buka(jalur);
    const tampil = performance.now() - mulai;
    const ambil = (nama) =>
        halaman.props[nama] ?? perangkat.susulan(jalur, halaman, nama);

    return {
        tampil,
        rekomendasi: await ambil('recommendation'),
        sudutPandang: await ambil('perspective'),
        total: performance.now() - mulai,
        izin: halaman.props.permissions,
    };
}

function langkah(nomor, pesan) {
    console.log(`  ${String(nomor).padStart(2)}. ${pesan}`);
}

async function putaran(server, serverKedua, adaGemini) {
    const sumber = adaGemini ? 'gemini' : 'demo';
    const perangkat = (nama, s = server) => new Perangkat(nama, s.url);

    const admin = perangkat('Admin');
    await admin.masuk('alvin@gmail.com');
    assert.deepEqual(await metrikAdmin(admin), [8, 2, 3, 6]);
    langkah(1, 'Dashboard Admin menampilkan 8 / 2 / 3 / 6');

    const isp = perangkat('ISP');
    await isp.masuk('isp@gmail.com');
    const laporan = (await isp.kirim('POST', '/proyek', proyekIsp(8, 18))).props
        .conflictReport;
    const id = laporan.savedProjectId;
    const konflik = laporan.conflicts.map((k) => k.id);
    assert.equal(id, 'S9');
    assert.equal(konflik.length, 2);
    assert.ok(laporan.conflicts.every((k) => k.tipe === 'LOKASI_JADWAL'));
    assert.ok(laporan.suggestions.length > 0);
    langkah(2, `ISP mendaftarkan ${id}, bentrok dengan 2 proyek`);

    // PDAM dan Dinas PU memakai server kedua: dua perangkat pada saat yang sama.
    const pdam = perangkat('PDAM', serverKedua);
    const pu = perangkat('Dinas PU', serverKedua);
    await pdam.masuk('pdam@gmail.com');
    await pu.masuk('pu@gmail.com');
    assert.deepEqual(await metrikAdmin(admin), [9, 2, 5, 7]);

    for (const instansi of [pdam, pu]) {
        const { props } = await instansi.buka('/dashboard');
        assert.ok(
            props.conflicts.some((k) => konflik.includes(k.id)),
            `${instansi.nama} tidak melihat peringatan`,
        );
        assert.ok(
            props.notifications.some((n) => !n.dibaca),
            `${instansi.nama} tidak mendapat notifikasi`,
        );
    }
    langkah(3, 'Admin 9 / 2 / 5 / 7; PDAM dan Dinas PU mendapat peringatan');

    const lawan = {
        [konflik.find((k) => k.includes('S1'))]: pdam,
        [konflik.find((k) => k.includes('S2'))]: pu,
    };

    for (const [k, instansi] of Object.entries(lawan)) {
        const [a, b] = await Promise.all([
            bukaRekomendasi(isp, k),
            bukaRekomendasi(instansi, k),
        ]);
        assert.equal(a.rekomendasi.source, sumber, a.rekomendasi.error);
        assert.deepEqual(
            a.rekomendasi.data,
            b.rekomendasi.data,
            'Opsi harus sama untuk semua peran',
        );
        assert.equal(a.sudutPandang.source, sumber, a.sudutPandang.error);
        assert.equal(b.sudutPandang.source, sumber, b.sudutPandang.error);
        assert.ok(
            a.rekomendasi.dasar.length > 0,
            'Saran harus menyebut sumber aturannya',
        );
        assert.ok(a.tampil < 5000, 'Halaman harus tampil sebelum Gemini');
        assert.ok(!JSON.stringify(b).includes('PIC Rahasia'));
        langkah(
            4,
            `${k}: ${a.rekomendasi.badge.split(' - ')[0]}; halaman tampil ${(a.tampil / 1000).toFixed(1)} dtk, hasil lengkap ${(a.total / 1000).toFixed(1)} dtk`,
        );
        await isp.kirim('POST', `/rekomendasi/${k}/ajukan`, { option: 1 });
    }

    const ditolak = await admin.kirim('PATCH', `/proyek/${id}/izin`, {
        statusIzin: 'BERIZIN',
    });
    assert.ok(ditolak.props.flash.error, 'Izin harus terkunci');
    langkah(5, `Izin terkunci: ${ditolak.props.flash.error}`);

    // Dinas PU meminta penyesuaian dulu, lalu ISP mengajukan ulang.
    const [konflikPdam, konflikPu] = Object.keys(lawan);
    await pu.kirim('POST', `/rekomendasi/${konflikPu}/minta-penyesuaian`, {
        alasan: 'Tunggu drainase selesai di sisi utara.',
    });
    await isp.kirim('POST', `/rekomendasi/${konflikPu}/ajukan`, { option: 1 });
    await Promise.all([
        pdam.kirim('POST', `/rekomendasi/${konflikPdam}/setujui`),
        pu.kirim('POST', `/rekomendasi/${konflikPu}/setujui`),
    ]);

    for (const k of konflik) {
        const { props } = await admin.buka(`/konflik/${k}`);
        assert.equal(props.selectedConflict.status, 'DISEPAKATI');
    }
    langkah(6, 'PDAM dan Dinas PU menyetujui; kedua konflik Disepakati');

    const warga = perangkat('Warga');
    const diPublik = async () =>
        (await warga.buka('/publik')).props.pekerjaan.some((p) => p.id === id);
    const diLanding = async () =>
        (await warga.buka('/')).props.pekerjaan.find((p) => p.id === id);
    assert.equal(await diPublik(), false);
    const izin = await admin.kirim('PATCH', `/proyek/${id}/izin`, {
        statusIzin: 'BERIZIN',
    });
    assert.equal(izin.props.flash.error, null);
    assert.equal(await diPublik(), true);
    assert.equal((await diLanding())?.berjalan, false);
    assert.equal(await warga.status(`/publik/proyek/${id}`), 200);
    assert.ok(
        !JSON.stringify([
            await warga.buka('/publik'),
            await warga.buka('/'),
        ]).includes('PIC Rahasia'),
        'Data PIC bocor ke warga',
    );
    langkah(7, `Setelah Berizin, ${id} tampil di landing dan /publik`);

    await isp.buka(`/proyek/${id}/edit`);
    await isp.kirim('PUT', `/proyek/${id}`, proyekIsp(35, 45));
    assert.deepEqual(await metrikAdmin(admin), [9, 2, 3, 6]);
    assert.equal(
        (await admin.buka(`/proyek/${id}`)).props.project.statusIzin,
        'BERIZIN',
    );
    assert.equal(await diLanding(), undefined);
    langkah(8, 'Jadwal digeser: konflik selesai, Admin kembali 9 / 2 / 3 / 6');

    for (const instansi of [pu, pdam, isp]) {
        const { conflicts } = (await instansi.buka('/konflik')).props;
        assert.ok(Array.isArray(conflicts));
    }
    await pu.buka('/rekomendasi/S1__S2');
    const tinjauan = await pu.kirim(
        'POST',
        '/rekomendasi/S1__S2/tinjauan-teknis',
        { sikap: 'MENDUKUNG', catatan: '' },
    );
    assert.equal(tinjauan.props.technicalReview.sikap, 'MENDUKUNG');
    langkah(
        9,
        'Daftar konflik tiap peran terbuka; tinjauan teknis Dinas PU tersimpan',
    );

    const superAdmin = perangkat('Super Admin');
    await superAdmin.masuk('superadmin@gmail.com');
    const { props } = await superAdmin.buka('/superadmin/aktivitas-login');
    assert.ok(props.loginEvents.some((e) => e.email === 'isp@gmail.com'));
    assert.equal(await superAdmin.status('/dashboard'), 403);
    assert.equal(await superAdmin.status('/proyek'), 403);
    const target = props.users.find((u) => u.email === 'isp2@sipakainge.id');
    const sesudah = await superAdmin.kirim(
        'PATCH',
        `/superadmin/users/${target.id}`,
        { role: 'PLN', is_active: true },
    );
    assert.equal(sesudah.props.roleAudits[0].ke, 'PLN');
    langkah(10, 'Riwayat login dan audit peran tercatat; data proyek tertutup');
}

/** Gemini mati: hasil lama dipakai bila ada, selain itu pesan galat yang jelas. */
async function ujiCadangan() {
    const mati = await jalankanServer({
        SECRET_SUMO_POD_API_KEY: 'uji',
        SUMOPOD_CHAT_URL: 'http://127.0.0.1:9/mati',
    });
    const isp = new Perangkat('ISP', mati.url);
    await isp.masuk('isp@gmail.com');

    // Belum pernah dibuat, jadi tidak ada cadangan.
    const tanpa = await bukaRekomendasi(isp, 'S5__S6');
    assert.equal(tanpa.rekomendasi.source, 'error');
    assert.ok(tanpa.rekomendasi.error);
    assert.equal(tanpa.sudutPandang.available, false);

    // Sudah dibuat pada putaran terakhir, tetapi Gemini gagal saat dibuat ulang.
    const pdam = new Perangkat('PDAM', mati.url);
    await pdam.masuk('pdam@gmail.com');
    const ada = await bukaRekomendasi(pdam, 'S1__S2');
    assert.equal(ada.rekomendasi.source, 'gemini');
    const ulang = await pdam.kirim('POST', '/rekomendasi/S1__S2/buat-ulang');
    assert.ok(ulang.props.flash.error, 'Kegagalan harus dilaporkan');
    assert.equal(ulang.props.recommendation.source, 'gemini');
    console.log(
        '  Tanpa hasil lama: pesan galat. Dengan hasil lama: tetap tampil.',
    );
}

function galatServer(log) {
    return readFileSync(log, 'utf8')
        .split('\n')
        .filter((baris) => /\.(ERROR|CRITICAL)/.test(baris));
}

function periksaLog(log) {
    const galat = galatServer(log);
    assert.deepEqual(galat, [], `Ada galat di server:\n${galat.join('\n')}`);
}

try {
    const kunci = spawnSync(
        PHP,
        [
            'artisan',
            'tinker',
            '--execute=echo blank(config("services.sumopod.key")) ? "kosong" : "ada";',
        ],
        { cwd: AKAR, env: lingkungan, encoding: 'utf8' },
    );
    const adaGemini = kunci.stdout.trim() === 'ada';
    console.log(
        adaGemini
            ? 'Memakai Gemini asli.'
            : 'Kunci SumoPod kosong: memakai pratinjau simulasi.',
    );

    const server = await jalankanServer();
    const serverKedua = await jalankanServer();

    for (let i = 1; i <= PUTARAN; i += 1) {
        console.log(`Putaran ${i}`);
        artisan('migrate:fresh', '--seed', '--force');
        await putaran(server, serverKedua, adaGemini);
    }

    periksaLog(server.log);
    periksaLog(serverKedua.log);

    if (adaGemini) {
        console.log('Gemini dimatikan');
        // `S1__S2` dibuka langkah 9, tetapi hasilnya baru disusun saat diminta.
        const pdam = new Perangkat('PDAM', server.url);
        await pdam.masuk('pdam@gmail.com');
        await bukaRekomendasi(pdam, 'S1__S2');
        await ujiCadangan();
    }

    console.log(`LOLOS: ${PUTARAN} putaran tanpa error.`);
} catch (error) {
    // Log ikut terhapus bersama folder sementara, jadi tampilkan sekarang.
    for (const log of catatan) {
        for (const baris of galatServer(log)) {
            console.error(`Galat server: ${baris.slice(0, 500)}`);
        }
    }

    throw error;
} finally {
    for (const anak of proses) {
        anak.kill();
    }

    await new Promise((lanjut) => setTimeout(lanjut, 500));
    rmSync(kerja, { recursive: true, force: true, maxRetries: 5 });
}
