# SIPAKAINGE — Portal Warga | Hackathon 2026

Pembaruan pada proyek Laravel asli. Fokus: landing warga dengan visual kota 3D yang merespons scroll, portal publik 2D/3D ArcGIS, dan detail pekerjaan. Dashboard/login internal bawaan tidak dikembangkan pada tahap ini.

## Cara tercepat mencoba (tanpa Composer, npm, database)

Buka folder proyek di VS Code, terminal pada root (folder yang berisi `artisan`). Jalankan salah satu:

```bash
php -S localhost:8080 -t public
```

atau, jika Python tersedia:

```bash
python -m http.server 8080 --directory public
```

Buka **http://localhost:8080/sipakainge/index.html**. Ini mode preview statis; navigasi publik menggunakan query string. Login petugas tidak tersedia pada preview. Gunakan koneksi internet untuk ArcGIS. Jangan klik index.html langsung melalui file:// karena modul JavaScript membutuhkan HTTP.

## Menjalankan dalam proyek Laravel

Gunakan PHP, Composer dan Node.js sesuai versi yang didukung oleh starter kit asli (lihat composer.json/package.json). Jika proyek sudah disiapkan, cukup salin folder `public/sipakainge/`, `routes/web.php` (gabungkan jika ada perubahan lain), serta dokumentasi/tes. Tidak ada paket npm tambahan.

Jika instalasi baru:

```bash
composer install
```

Salin `.env.example` ke `.env` (PowerShell: `Copy-Item .env.example .env`; Linux/macOS: `cp .env.example .env`). Buat `database/database.sqlite` bila belum ada (PowerShell: `New-Item database/database.sqlite -ItemType File`; Linux/macOS: `touch database/database.sqlite`). Kemudian:

```bash
php artisan key:generate
php artisan migrate
npm install
npm run build
php artisan serve
```

Buka http://127.0.0.1:8000/ (landing), /publik (portal), /publik/proyek/S1 (detail). Jika autentikasi aktif, / mengarahkan ke dashboard bawaan. Portal publik tetap dapat diakses tanpa login. Untuk deployment, document root server harus menunjuk ke `public/`. Rute dan aset memakai path absolut sehingga aplikasi ditujukan untuk root domain/subdomain, bukan subfolder.

## Alur demo yang disarankan

1. Buka beranda, gulir perlahan untuk melihat perubahan sudut kota 3D.
2. Pilih **Gunung Sari** atau **Karunrung** (Rappocini). Muncul peremajaan pipa air PDAM, 35%, dengan estimasi dan penyempitan lajur.
3. Klik **Lihat di peta**. Filter wilayah terbawa. Peta 2D adalah default; pilih 3D untuk SceneView, klik koridor/penanda atau nama pekerjaan.
4. Coba cari Aroepala; buka detail; bagikan tautan; pindah ke tab Proyek/Info.
5. Pilih **Untia** untuk empty state; **Daya** untuk proyek aktif PLN 70%; **Masale** untuk proyek segera dimulai. Hapus filter di portal untuk semua lima proyek publik.
6. Jika jaringan/SDK/WebGL gagal, tampilan cadangan berlabel skema offline tetap menampilkan koridor ilustratif dan daftar proyek. Kembalikan ke 2D jika 3D gagal.

## ArcGIS

- SDK JavaScript 4.34 (CDN AMD), `MapView` dan `SceneView`. Basemap menggunakan layanan publik Esri World Imagery; SceneView menggunakan world elevation dan simbol koridor/penanda 3D. Ketersediaan layanan, akses, ketentuan lisensi/kuota, dan dukungan WebGL perangkat perlu diuji pada jaringan hackathon. Layanan publik tidak menjamin bebas biaya atau akses selamanya.
- `public/sipakainge/config.js`: opsional isi `arcgisApiKey` (kunci browser yang dibatasi referrer/scope, bukan secret server) dan `webSceneItemId` (ID WebScene publik milik tim yang mencakup Makassar). WebScene yang dilengkapi layer bangunan/mesh 3D diperlukan untuk tampilan kota realistis. Tidak ada jaminan cakupan 3D bangunan pada citra World Imagery default. Tidak ada login ArcGIS yang sengaja ditampilkan pada UI aplikasi.
- Jangan memasukkan token privat, service credential atau Gemini API key ke file client.
- ArcGIS hanya dimuat pada portal peta atau detail, bukan landing. Jika tidak tersedia, skema offline adalah diagram koordinat, bukan basemap, dan tidak boleh dipakai untuk navigasi.

## Aset dan keputusan desain

- Warna primer gradien `#ccdc41` → `#1bab65`; warna teks hijau gelap untuk kontras. Warna proyek mengikuti PRD (oranye berjalan, biru direncanakan, hijau selesai) — bukan warna konflik internal pada slide 7.
- Logo SVG dan model kota low-poly orisinal dibuat melalui kode. Animasi memakai proyeksi geometri 3D ke Canvas (bukan Three.js/GSAP); perubahan sudut dipicu scroll, tanpa scroll hijacking, dengan reduced-motion. Tidak ada unduhan model atau gambar luar, tidak perlu Blender. Ini sengaja menghindari ketergantungan tambahan pada prototipe.
- Portal publik terisolasi dari Inertia untuk menjaga preview ringan dan agar tidak memerlukan npm build; login/dashboard React tetap memakai stack awal. `resources/js/pages/welcome.tsx` bawaan tidak dipakai oleh rute `/` baru.
- Picker berupa dialog pencarian dengan dukungan keyboard, URL dan penyimpanan pilihan terakhir di landing. Geolokasi belum diaktifkan karena centroid resmi per kelurahan belum tersedia. Filter wilayah kosong pada peta tidak memusat ke centroid yang belum tersedia.
- Peta publik memakai daftar + koridor + progres + dampak sesuai slide 7. Peta ditempatkan di `/publik`, bukan landing, mengikuti PRD. Tautan Lontara+ menampilkan status konsep, belum mengarah ke layanan produksi.

## Sumber data dan batasan MVP

- PRD SIPAKAINGE v2.1 Bagian 7.1–7.3 dan 13, proposal slide 7. ArcGIS menggantikan Google Maps sesuai permintaan terbaru; proposal/PRD asli belum diubah.
- 153 nama kelurahan dari daftar Pasal 9 Perda Kota Makassar No. 3 Tahun 2015, transkripsi: https://pasal.id/peraturan/perda/perda-kota-makassar-3-2015 . Jumlah 15 kecamatan/153 kelurahan juga tertera di https://peta-inklusi.makassarkota.go.id/ . ID slug internal, belum menggunakan kode resmi terbaru. Ejaan perlu direkonsiliasi dengan data wilayah terbaru sebelum produksi.
- Lima seed publik S1/S3/S5/S7/S8 mengikuti status, progres, jadwal relatif dan dampak pada PRD. **Lokasi koridor, kelurahan proyek, dan ringkasan adalah data simulasi ilustratif**; belum ditracing/validasi spasial terhadap batas resmi. Jangan digunakan untuk perjalanan. Tanggal relatif dihitung saat halaman dibuka, agar demo tidak kedaluwarsa. Proyek tidak berizin tidak dikirim ke client.
- Belum terhubung Firestore/database atau API admin, belum ada update real-time, otorisasi publik backend produksi, deteksi konflik, Gemini, super admin. Ini hanya modul warga, bukan MVP keseluruhan. Saat tim menyambungkan backend, endpoint publik harus memilih field aman dari `publicProjects` di server, menegakkan status izin/visibilitas di server, dan menggunakan ID serta koridor resmi; jangan mengirim koleksi internal ke browser. Ubah daftar ID statis pada route detail menjadi lookup publik server.
- Perlu verifikasi perangkat nyata dan live demo; tidak ada pengukuran 60 FPS atau waktu layanan warga <=10 detik.

## Pengujian

`node scripts/test-public.mjs` menguji jumlah wilayah, status izin, batas jadwal, filter, dan perubahan geometri scroll/reduced-motion pada canvas mock. `node --check public/sipakainge/app.js` (juga map.js, scene.js, data.js, config.js) dan `php -l routes/web.php` untuk sintaks. Chromium pada lingkungan pembuatan memblokir navigasi HTTP lokal melalui kebijakan administrator, sehingga uji browser visual dan klik end-to-end belum selesai. Koneksi eksternal juga tidak tersedia; ArcGIS live dan instalasi Laravel lengkap tidak dapat diuji di sini.

Rujukan teknis:

- https://developers.arcgis.com/javascript/latest/references/core/views/MapView/
- https://developers.arcgis.com/javascript/latest/references/core/views/SceneView/
- https://developers.arcgis.com/javascript/latest/references/core/layers/TileLayer/

## Aset tambahan yang berguna (opsional)

Logo resmi SIPAKAINGE, file GLB model kota/alat berat yang punya izin pakai, WebScene publik ArcGIS kota Makassar (ID item), dataset resmi batas wilayah dan koridor proyek. File-file ini belum diperlukan untuk menjalankan preview statis.
