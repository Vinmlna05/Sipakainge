// Nama wilayah: Perda Kota Makassar No. 3 Tahun 2015 Pasal 9. Slug lokal, bukan kode Kemendagri.
const groups = {
    Biringkanaya:
        'Bulurokeng,Sudiang,Untia,Pai,Daya,Paccerakkang,Berua,Katimbang,Bakung,Sudiang Raya,Laikang',
    Tamalanrea:
        'Bira,Parang Loe,Kapasa,Kapasa Raya,Tamalanrea,Buntusu,Tamalanrea Jaya,Tamalanrea Indah',
    Bontoala:
        'Bontoala,Bontoala Tua,Bontoala Parang,Baraya,Bunga Ejaya,Gaddong,Layang,Malimongan Baru,Parang Layang,Timongan Lompoa,Tompo Balang,Wajo Baru',
    Mariso: 'Bontorannu,Kunjung Mae,Kampung Buyang,Lette,Mariso,Mario,Mattoanging,Panambungan,Tamarunang',
    Mamajang:
        'Bonto Biraeng,Baji Mappakasunggu,Labuang Baji,Bonto Lebang,Karang Anyer,Mamajang Dalam,Mamajang Luar,Maricaya Selatan,Mandala,Parang,Pa’Batang,Sambung Jawa,Tamparang Keke',
    Makassar:
        'Bara-Baraya,Barana,Bara-Baraya Utara,Bara-Baraya Selatan,Bara-Baraya Timur,Lariang Bangi,Maccini,Maccini Gusung,Maccini Parang,Maricaya,Maricaya Baru,Maradekaya,Maradekaya Utara,Maradekaya Selatan',
    Manggala:
        'Antang,Batua,Borong,Bangkala,Manggala,Tamangapa,Biring Romang,Bitowa',
    Rappocini:
        'Buakana,Banta-Bantaeng,Balla Parang,Bonto Makkio,Gunung Sari,Minasa Upa,Karunrung,Kassi-Kassi,Mappala,Rappocini,Tidung',
    Tamalate:
        'Bongaya,Balang Baru,Barombong,Jongaya,Mangasa,Manuruki,Maccini Sombala,Parang Tambung,Bonto Duri,Pa’Baeng-Baeng,Tanjung Mardeka',
    Tallo: 'Buloa,Bunga Ejaya Beru,Kaluku Bodoa,Kalukuang,Lembo,Lakkang,La’latang,Pannampu,Rappojawa,Rappokalling,Suangga,Tallo,Tammua,Ujung Pandang Baru,Wala-walaya',
    'Ujung Pandang':
        'Bulo Gading,Baru,Lajangiru,Lae-Lae,Maloku,Losari,Mangkura,Sawerigading,Pisang Utara,Pisang Selatan',
    Panakkukang:
        'Karampuang,Karuwisi,Karuwisi Utara,Masale,Pampang,Panaikang,Pandang,Paropo,Sinrijala,Tamamaung,Tello Baru',
    Wajo: 'Butung,Ende,Malimongan,Malimongan Tua,Mampu,Melayu,Melayu Baru,Pattunuang',
    'Ujung Tanah':
        'Cambaya,Camba Berua,Gusung,Tabaringan,Totaka,Tamalabba,Ujung Tanah,Patingalloang,Patingalloang Baru',
    'Kepulauan Sangkarrang': 'Barrang Caddi,Barrang Lompo,Kodingareng',
};
export const normalize = (s) =>
    s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[^a-z0-9]/g, '');
const slug = (s) =>
    s
        .toLowerCase()
        .replace(/[’']/g, '')
        .replace(/[^a-z0-9]+/g, '-');
export const kelurahan = Object.entries(groups)
    .flatMap(([kecamatan, names]) =>
        names.split(',').map((nama) => ({
            id: slug(kecamatan) + '-' + slug(nama),
            nama,
            kecamatan,
        })),
    )
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
export const getKel = (id) => kelurahan.find((k) => k.id === id);
const day = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const fmt = (d) =>
    new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date(d + 'T12:00:00'));
// Hanya seed publik berizin; koridor dan kelurahan proyek adalah ilustrasi demo, bukan hasil survei/tracing resmi.
const make = (
    id,
    nama,
    ruas,
    instansi,
    jenis,
    kelurahanIds,
    start,
    end,
    statusPelaksanaan,
    progres,
    dampak,
    koridor,
    ringkasanWarga,
) => ({
    id,
    nama,
    ruas,
    instansi,
    jenis,
    kelurahanIds,
    tanggalMulai: day(start),
    tanggalSelesai: day(end),
    statusIzin: 'Berizin',
    statusPelaksanaan,
    progres,
    dampak,
    koridor,
    ringkasanWarga,
});
export const publicProjects = [
    make(
        'S1',
        'Peremajaan pipa air',
        'Jl. Aroepala',
        'PDAM',
        'Pipa air',
        ['rappocini-gunung-sari', 'rappocini-karunrung'],
        -3,
        11,
        'Sedang berjalan',
        35,
        'Penyempitan lajur',
        [
            [119.4464, -5.1855],
            [119.4481, -5.1858],
            [119.4497, -5.186],
        ],
        'Penggantian pipa air dilakukan bertahap. Ruang kendaraan berkurang di sekitar area pekerjaan.',
    ),
    make(
        'S3',
        'Penataan kabel listrik',
        'Jl. Pengayoman',
        'PLN',
        'Kabel listrik',
        ['panakkukang-masale'],
        2,
        12,
        'Direncanakan',
        0,
        'Tidak ada',
        [
            [119.4442, -5.1542],
            [119.4462, -5.1545],
        ],
        'Penataan jaringan listrik direncanakan berlangsung tanpa penutupan lajur pada simulasi ini.',
    ),
    make(
        'S5',
        'Pengaspalan jalan',
        'Jl. Penghibur',
        'Dinas PU',
        'Pengaspalan',
        ['ujung-pandang-losari'],
        -40,
        -10,
        'Selesai',
        100,
        'Tidak ada',
        [
            [119.407, -5.144],
            [119.4075, -5.1456],
        ],
        'Pekerjaan pengaspalan telah selesai dalam skenario demo.',
    ),
    make(
        'S7',
        'Pemasangan jaringan air',
        'Jl. Perintis Kemerdekaan',
        'PDAM',
        'Pipa air',
        ['tamalanrea-tamalanrea'],
        15,
        45,
        'Direncanakan',
        0,
        'Tidak ada',
        [
            [119.4876, -5.1286],
            [119.4899, -5.1283],
        ],
        'Jaringan pipa air direncanakan diperluas di koridor ini.',
    ),
    make(
        'S8',
        'Perbaikan jaringan listrik',
        'Jl. Perintis Kemerdekaan',
        'PLN',
        'Kabel listrik',
        ['biringkanaya-daya'],
        -10,
        5,
        'Sedang berjalan',
        70,
        'Penutupan sebagian',
        [
            [119.5125, -5.1125],
            [119.5146, -5.1119],
        ],
        'Sebagian area jalan digunakan untuk pekerjaan jaringan listrik. Warga perlu memperhatikan pengaturan akses setempat.',
    ),
];
export const labels = {
    'Sedang berjalan': { text: 'Sedang berjalan', color: '#e28a24' },
    Direncanakan: { text: 'Segera dimulai', color: '#3178cc' },
    Selesai: { text: 'Baru selesai', color: '#168b61' },
};
export const visible = (p, now = day(0)) =>
    p.statusIzin === 'Berizin' &&
    (p.statusPelaksanaan === 'Sedang berjalan' ||
        (p.statusPelaksanaan === 'Direncanakan' &&
            new Date(p.tanggalMulai) - new Date(now) <= 30 * 864e5) ||
        (p.statusPelaksanaan === 'Selesai' &&
            new Date(now) - new Date(p.tanggalSelesai) <= 14 * 864e5));
const impact = {
    'Penutupan total': 3,
    'Penutupan sebagian': 2,
    'Penyempitan lajur': 1,
    'Tidak ada': 0,
};
export const filterProjects = (kel = '', q = '', status = '') =>
    publicProjects
        .filter(
            (p) =>
                visible(p) &&
                (!kel || p.kelurahanIds.includes(kel)) &&
                (!status || p.statusPelaksanaan === status) &&
                (!q ||
                    normalize(
                        [
                            p.nama,
                            p.ruas,
                            p.instansi,
                            ...p.kelurahanIds.map(
                                (id) => getKel(id)?.nama || '',
                            ),
                        ].join(' '),
                    ).includes(normalize(q))),
        )
        .sort(
            (a, b) =>
                impact[b.dampak] - impact[a.dampak] ||
                a.tanggalSelesai.localeCompare(b.tanggalSelesai),
        );
