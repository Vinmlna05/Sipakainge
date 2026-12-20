# SIPAKAINGE

**Mencegah jalan digali dua kali, sebelum alat berat turun.**

Di Makassar, rencana galian PDAM, PLN, ISP, dan Dinas PU berjalan di jadwal masing-masing. Akibatnya jalan yang baru diaspal bisa digali lagi. Sipakainge menyatukan rencana itu, memberi tahu instansi yang bentrok, dan menampilkan pekerjaan berizin kepada warga.

Dibuat untuk Makassar Hackathon 2026, arah E-Governance.

> Data proyek di aplikasi ini adalah **data simulasi**, bukan informasi aktual.

## Cara kerjanya

1. Instansi menggambar jalur galian di peta dan mengisi tanggalnya.
2. Sistem memeriksa bentrok lokasi dan jadwal dengan proyek lain.
3. Gemini mengusulkan dua jalan keluar: gali bersama atau geser jadwal, lengkap dengan aturan yang menjadi dasarnya.
4. Kedua instansi menyetujui atau meminta penyesuaian. Bila buntu, Gemini membaca pendapat keduanya lalu mengusulkan jalan tengah.
5. Admin Pemkot mengeluarkan izin, lalu pekerjaan tampil ke warga.

Bentrok ditentukan oleh aturan di kode, bukan oleh AI. Gemini hanya memberi usulan, dan keputusannya tetap di tangan petugas.

## Arsitektur

```mermaid
flowchart LR
    W[Warga] --> L
    P[Petugas 5 instansi dan Super Admin] --> L
    X[Aplikasi lain, misalnya Lontara+] -->|GET /api/pekerjaan| L
    L[Laravel + Inertia + React] --> D[Pemeriksa bentrok]
    L --> DB[(MySQL atau SQLite)]
    L -->|tanpa data pribadi| S[SumoPod] --> G[Gemini]
    L --> M[Peta 3D: MapLibre + deck.gl]
```

| Bagian      | Teknologi                                          |
| ----------- | -------------------------------------------------- |
| Server      | PHP 8.3+, Laravel 13, Fortify                      |
| Tampilan    | React 19, Inertia 3, TypeScript, Tailwind CSS 4    |
| AI          | Gemini lewat SumoPod                               |
| Peta        | MapLibre, deck.gl, bangunan 3D dari server sendiri |
| Pemeriksaan | Pest, Larastan, Pint, GitHub Actions               |

Letak kode utama:

- `app/Support/ConflictDetector.php`: aturan bentrok
- `app/Services/ProjectRegistry.php`: satu-satunya pintu untuk mengubah proyek
- `app/Services/GeminiRecommendationService.php`: permintaan ke Gemini dan pemeriksaan jawabannya
- `app/Services/PekerjaanPublik.php`: data yang boleh dilihat warga
- `docs/adr/`: alasan keputusan teknis, misalnya mengapa Laravel menggantikan Firebase

## Menjalankan di laptop

Perlu PHP 8.3 ke atas, Composer, dan Node.js 22. Pemasangan memakai SQLite, jadi tidak perlu menyiapkan MySQL.

```bash
git clone https://github.com/Vinmlna05/Sipakainge.git
cd Sipakainge
composer setup
php artisan db:seed
php artisan serve
```

Buka <http://localhost:8000>. Akun contoh untuk tiap peran ada di `database/seeders/AdminSeeder.php` dan `database/seeders/RoleUsersSeeder.php`. Ganti semua sandinya sebelum dipakai di luar laptop.

Untuk mengaktifkan Gemini, isi kunci SumoPod di `.env`:

```dotenv
SECRET_SUMO_POD_API_KEY=
```

Lalu susun penjelasan untuk warga dari data contoh:

```bash
php artisan warga:ringkas
```

Tanpa kunci itu aplikasi tetap berjalan. Usulan jadwal memakai perhitungan biasa dan diberi label pratinjau.

## Data untuk aplikasi lain

`GET /api/pekerjaan` mengembalikan pekerjaan yang sedang tampil ke warga dalam bentuk JSON. Tidak perlu login, hanya bisa dibaca, dan dibatasi 60 permintaan per menit.

```json
{
    "keterangan": "Data simulasi bukan informasi aktual",
    "diambil_pada": "2026-12-20T08:00:00+08:00",
    "data": [
        {
            "id": "S1",
            "pekerjaan": "Peremajaan pipa air",
            "instansi": "PDAM",
            "jalan": "Jl. Aroepala",
            "status": "berjalan",
            "progres": 35,
            "perkiraan_selesai": "2026-12-30",
            "akses_jalan": "Penyempitan lajur"
        }
    ]
}
```

Contoh di atas dipersingkat. Data aslinya juga berisi jenis pekerjaan, kelurahan, tanggal mulai, keterangan akses, penjelasan singkat, koordinat, dan tautan. Lontara+ belum tersambung; alamat ini disiapkan supaya datanya bisa diambil.

## Keamanan dan privasi

- Tiap instansi hanya melihat rincian proyeknya sendiri. Proyek instansi lain tampil sebagai zona terpakai.
- Nama dan kontak penanggung jawab tidak dikirim ke Gemini dan tidak tampil ke warga.
- Alamat IP di riwayat login disamarkan.
- Kunci API hanya ada di server.

## Pengujian

```bash
composer ci:check
npm run uji:alur
```

`composer ci:check` memeriksa format, tipe, dan seluruh tes. `npm run uji:alur` menjalankan alur lengkap enam peran di server sementara dan memakai Gemini asli bila kuncinya terisi.

## Sumber data dan karya pihak lain

| Dipakai untuk            | Sumber                                                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kondisi jalan kota, 2024 | [Satu Data Kota Makassar](https://data.makassarkota.go.id/datasektoral/8?f_kelompok=287&f_tahun=2024)                                                   |
| Batas 153 kelurahan      | Badan Informasi Geospasial (BIG)                                                                                                                        |
| Bangunan 3D              | Overture Maps, sebagian besar tingginya perkiraan; lihat `public/peta/LISENSI.md`                                                                       |
| Peta dasar               | OpenFreeMap, OpenMapTiles, OpenStreetMap                                                                                                                |
| Font                     | Satoshi dari Fontshare (ITF Free Font License), diunduh saat build karena tidak boleh disebarkan lewat repository                                       |
| Kerangka awal            | Laravel React Starter Kit                                                                                                                               |
| Gambar ilustrasi         | Dibuat dengan AI (ImageGen)                                                                                                                             |
| Logo instansi            | Milik Kementerian PU, PDAM Kota Makassar, PLN, Telkom, XL, Indosat, Smartfren, dan Pemkot Makassar; hanya sebagai penanda peran, bukan tanda kerja sama |

Daftar pustaka lengkap ada di `composer.json` dan `package.json`.

**Alat pengembangan:** dokumen kebutuhan produk (`PRD_SIPAKAINGE_v2.2.md`) awalnya disusun dengan Google Antigravity. Penulisan kode dibantu asisten AI, lalu diperiksa dengan tes otomatis.

## Batasan saat ini

- Data proyek, lokasi, dan status izin adalah simulasi. Belum tersambung ke sistem perizinan Pemkot.
- Data kondisi jalan disalin dari portal, jadi belum diperbarui otomatis.
- Prosedur galian internal PDAM, PLN, dan ISP tidak tersedia untuk umum, jadi perlu dikonfirmasi ke instansinya sebelum uji coba.
