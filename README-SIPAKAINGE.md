# SIPAKAINGE — Portal Warga | Hackathon 2026

Revisi landing memakai satu panorama Makassar di belakang tiga bagian. ScrollTrigger mengubah arah kamera, kemiringan, dan sudut pandang. Ilustrasi petugas bergerak pada lapisan tersendiri. Navigasi Beranda, Pekerjaan, dan Koordinasi tetap terlihat sepanjang panorama. WebGL memproyeksikan gambar panorama. CSS menyediakan latar cadangan, dan preferensi kurangi gerakan menampilkan versi statis.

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

Jika `.env` dan file SQLite sudah ada, gunakan file yang tersedia. Setelah itu jalankan kedua terminal di atas. Portal peta berada di `/publik`, dan contoh detail proyek berada di `/publik/proyek/S1`. Aset publik dimuat dari folder `public/`.

## Alur demo yang disarankan

1. Buka beranda dan gulir melalui Beranda, Pekerjaan, dan Koordinasi sambil memperhatikan perubahan sudut kamera. Gunakan **Pilih kelurahan** untuk langsung membuka pencarian.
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
- Aset visual berada di `public/sipakainge/images/`. ImageGen membuat panorama equirectangular pesisir Makassar (`makassar-panorama.webp`), ilustrasi transparan dua petugas survei infrastruktur (`petugas-lapangan.webp`), dan ilustrasi zona perbaikan jalan dengan ekskavator (`roadworks.webp`).
- Font Manrope dan Barlow Condensed tersedia di `public/sipakainge/fonts/` beserta lisensinya. GSAP ScrollTrigger berada di `public/sipakainge/vendor/`. `panorama.js` memproyeksikan ilustrasi ke layar, dan `landing-motion.js` menghubungkan pose kamera dan parallax petugas ke posisi gulir.
- Laravel menyajikan halaman warga sebagai modul HTML dan JavaScript dari direktori publik. Login dan dashboard menggunakan Inertia, React, dan Vite. `resources/js/pages/welcome.tsx` bawaan tidak dipakai oleh rute `/` baru.
- Picker berupa dialog pencarian dengan dukungan keyboard, URL dan penyimpanan pilihan terakhir di landing. Geolokasi belum diaktifkan karena centroid resmi per kelurahan belum tersedia. Filter wilayah kosong pada peta tidak memusat ke centroid yang belum tersedia.
- Peta publik memakai daftar + koridor + progres + dampak sesuai slide 7. Peta ditempatkan di `/publik`, bukan landing, mengikuti PRD. Tautan Lontara+ menampilkan status konsep, belum mengarah ke layanan produksi.

## Sumber data dan batasan MVP

- PRD SIPAKAINGE v2.1 Bagian 7.1–7.3 dan 13, proposal slide 7. ArcGIS menggantikan Google Maps sesuai permintaan terbaru; proposal/PRD asli belum diubah.
- 153 nama kelurahan dari daftar Pasal 9 Perda Kota Makassar No. 3 Tahun 2015, transkripsi: https://pasal.id/peraturan/perda/perda-kota-makassar-3-2015 . Jumlah 15 kecamatan/153 kelurahan juga tertera di https://peta-inklusi.makassarkota.go.id/ . ID slug internal, belum menggunakan kode resmi terbaru. Ejaan perlu direkonsiliasi dengan data wilayah terbaru sebelum produksi.
- Lima seed publik S1/S3/S5/S7/S8 mengikuti status, progres, jadwal relatif dan dampak pada PRD. **Lokasi koridor, kelurahan proyek, dan ringkasan adalah data simulasi ilustratif**; belum ditracing/validasi spasial terhadap batas resmi. Jangan digunakan untuk perjalanan. Tanggal relatif dihitung saat halaman dibuka, agar demo tidak kedaluwarsa. Proyek tidak berizin tidak dikirim ke client.
- Belum terhubung Firestore/database atau API admin, belum ada update real-time, otorisasi publik backend produksi, deteksi konflik, Gemini, super admin. Ini hanya modul warga, bukan MVP keseluruhan. Saat tim menyambungkan backend, endpoint publik harus memilih field aman dari `publicProjects` di server, menegakkan status izin/visibilitas di server, dan menggunakan ID serta koridor resmi; jangan mengirim koleksi internal ke browser. Ubah daftar ID statis pada route detail menjadi lookup publik server.
- Perlu verifikasi perangkat nyata dan live demo; tidak ada pengukuran 60 FPS atau waktu layanan warga <=10 detik.

## Pengujian

`node scripts/test-public.mjs` menguji jumlah wilayah, status izin, batas jadwal, filter, dan hasil kosong. Pengujian browser menggunakan rute Laravel melalui `php artisan serve` dengan `npm run dev` aktif. Chromium mencakup viewport desktop pendek, desktop lebar, dan HP. Peta menggunakan skema cadangan dalam pengujian.

Rujukan teknis

- https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- https://developers.arcgis.com/javascript/latest/references/core/views/MapView/
- https://developers.arcgis.com/javascript/latest/references/core/views/SceneView/
- https://developers.arcgis.com/javascript/latest/references/core/layers/TileLayer/

## Aset tambahan yang berguna (opsional)

Logo resmi SIPAKAINGE, file GLB model kota/alat berat yang punya izin pakai, WebScene publik ArcGIS kota Makassar (ID item), dataset resmi batas wilayah dan koridor proyek. Aset ZIP sudah cukup untuk menjalankan demo lokal.
