# SIPAKAINGE — Portal Warga | Hackathon 2026

Halaman warga terdiri atas landing (`/`), portal (`/publik`), dan detail pekerjaan (`/publik/proyek/:id`). Semuanya memakai Laravel, Inertia, dan React seperti dashboard.

## Menjalankan dengan Laravel

Buka folder yang berisi `artisan`. Untuk proyek yang sudah dipasang, jalankan perintah ini di **terminal pertama**.

```bash
npm run dev
```

Jalankan perintah ini di **terminal kedua**.

```bash
php artisan serve
```

Buka [http://localhost:8000/](http://localhost:8000/). Gunakan jendela InPrivate atau keluar dari akun bila sesi Laravel sedang masuk. Rute beranda mengarahkan pengguna yang masuk ke dashboard.

### Instalasi pertama setelah ekstrak ZIP

Gunakan PHP, Composer, dan Node.js sesuai dependensi proyek. Jalankan `composer install` dan `npm ci`. Di Windows PowerShell, buat konfigurasi dan basis data SQLite dengan perintah berikut.

```powershell
Copy-Item .env.example .env
New-Item database/database.sqlite -ItemType File
php artisan key:generate
php artisan migrate
```

Jika `.env` dan file SQLite sudah ada, gunakan file yang tersedia. Jalankan `php artisan db:seed` jika perlu menyiapkan akun peran pada basis data demo. Setelah itu jalankan kedua terminal di atas. Portal peta berada di `/publik`, dan contoh detail proyek berada di `/publik/proyek/S1`. Aset publik dimuat dari folder `public/`.

## Alur demo warga

1. Buka beranda dan pilih kelurahan **Gunung Sari**. Muncul peremajaan pipa air PDAM dengan perkiraan selesai.
2. Klik **Lihat di peta**. Kelurahan yang dipilih terbawa ke portal.
3. Kosongkan kelurahan untuk melihat kelima pekerjaan publik, lalu pilih satu penanda di peta untuk mendekat.
4. Buka detailnya, lalu bagikan tautannya.
5. Pilih kelurahan **Untia** untuk melihat keadaan kosong.

## Peta

- Portal dan dashboard memakai satu peta: MapLibre dan deck.gl, dengan bangunan 3D dari Overture Maps (disimpan di `public/peta`, sebagian besar tingginya perkiraan) dan peta dasar OpenFreeMap, OpenMapTiles, serta OpenStreetMap.
- Bila ubin bangunan gagal dimuat, peta beralih ke 2D. Ubin dibuat ulang dengan `scripts/buat-bangunan.py`. Bila peta dasar gagal dimuat, daftar pekerjaan tetap bisa dipakai.

## Aset dan keputusan desain

- Warna primer gradien `#ccdc41` → `#1bab65`; warna teks hijau gelap untuk kontras. Warna proyek mengikuti PRD (oranye berjalan, biru direncanakan, hijau selesai) — bukan warna konflik internal pada slide 7.
- Aset visual berada di `public/landing/` dan `public/sipakainge/images/`. Panorama pesisir Makassar dan zona perbaikan jalan dibuat dengan ImageGen.
- Seluruh website memakai font Satoshi (ITF Free Font License). Lisensinya melarang file font disebarkan lewat repository, jadi `npm run dev` dan `npm run build` mengunduhnya dari Fontshare ke `public/fonts/`. Saat hosting, folder itu ikut diunggah.
- Tautan Lontara+ menampilkan status konsep, belum mengarah ke layanan produksi.

## Sumber data dan batasan MVP

- PRD SIPAKAINGE v2.2 Bagian 7.1–7.3 dan 13, proposal slide 7.
- 153 nama kelurahan dari daftar Pasal 9 Perda Kota Makassar No. 3 Tahun 2015, transkripsi: https://pasal.id/peraturan/perda/perda-kota-makassar-3-2015 . Jumlah 15 kecamatan/153 kelurahan juga tertera di https://peta-inklusi.makassarkota.go.id/ . ID slug internal, belum menggunakan kode resmi terbaru. Ejaan perlu direkonsiliasi dengan data wilayah terbaru sebelum produksi.
- Lima seed publik S1/S3/S5/S7/S8 mengikuti status, progres, jadwal relatif dan dampak pada PRD. **Lokasi koridor, kelurahan proyek, dan ringkasan adalah data simulasi ilustratif**; belum ditracing/validasi spasial terhadap batas resmi. Jangan digunakan untuk perjalanan. Tanggal dihitung relatif terhadap hari seeder dijalankan. Proyek tidak berizin tidak dikirim ke client.
- Portal warga, landing, dan dashboard membaca data yang sama dari database. Halaman warga hanya menerima proyek berizin, tanpa PIC. Isi data contoh S1–S8 dengan `php artisan db:seed --class=ProjectSeeder`; proyek yang sudah ada tidak ditimpa.
- Perlu verifikasi perangkat nyata dan live demo; tidak ada pengukuran 60 FPS atau waktu layanan warga <=10 detik.

## Pengujian

`composer ci:check` menjalankan pemeriksaan format, tipe, dan seluruh tes Laravel, termasuk isi data yang boleh dilihat warga. `npm run uji:demo` menjalankan alur demo enam peran di server lokal sementara.
