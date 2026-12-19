# PRD — SIPAKAINGE

**Sistem Peringatan Dini & Koordinasi Cerdas Proyek Infrastruktur Kota Makassar**
Makassar Hackathon 2026 • Powered by Lontara+ x DevFest • Kategori E-Governance

| Item          | Isi                                                                                                                                                                                     |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versi         | 2.2 (pembaruan dari 2.1: Laravel + MySQL, peta 3D sebagai tampilan utama, simulasi jadwal, izin diblokir saat bentrok; lihat Bagian 0)                                                  |
| Tanggal       | 18 Desember 2026                                                                                                                                                                        |
| Fase          | Fase 1 — MVP Hackathon (working prototype untuk live demo)                                                                                                                              |
| Pembaca utama | Agent AI / tim pengembang                                                                                                                                                               |
| Sumber        | Proposal SIPAKAINGE (10 slide), spesifikasi MVP sebelumnya, dan keputusan produk terbaru, termasuk sesi tanya jawab 18 Desember 2026 (landing page warga berbasis kelurahan + parallax) |

---

## 0. Cara Membaca Dokumen Ini

- **MUST / WAJIB** = tidak boleh dilewati. **SHOULD** = sangat disarankan. **MAY** = opsional.
- **P1** = wajib agar live demo berjalan. **P2** = dikerjakan setelah P1. **P3** = terakhir, boleh minimal.
- Jika dokumen ini bertentangan dengan "Hackathon MVP Specification" sebelumnya, **dokumen ini yang berlaku**.
- Jangan membangun apa pun yang ada di **Bagian 17 (Out of Scope)**.
- Setiap halaman di Bagian 7 punya _Acceptance Criteria_ (AC). Halaman dianggap selesai bila semua AC P1-nya lolos.

### Perubahan dari spesifikasi sebelumnya

| #                | Perubahan                                                                                                                                                                                                                         | Alasan                                                                     |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 1                | Landing `/` kini **khusus warga**: pilih **kelurahan** → muncul pekerjaan yang sedang dikerjakan → penjelasan singkat → footer. Tidak ada tombol "Masuk Portal Instansi" di hero.                                                 | Keputusan produk terbaru.                                                  |
| 2                | **Animasi gulir hanya di `/`** (sejak 19 Des 2026: "dunia Makassar" berputar, lihat #22). Halaman lain tanpa animasi gulir.                                                                                                       | Keputusan produk terbaru.                                                  |
| 3                | Data proyek mendapat dimensi wilayah: `kelurahanIds[]`. Form proyek punya field "Kelurahan terdampak". Portal publik bisa difilter per kelurahan.                                                                                 | Mendukung pemilihan kelurahan di landing.                                  |
| 4                | 14 halaman diringkas menjadi **11 halaman** (edit memakai form yang sama dengan tambah; tab Proyek & Info menjadi tab di `/publik`).                                                                                              | Lebih cepat dibangun.                                                      |
| 5                | Aturan **gali-tutup-gali menjadi wajib** (sebelumnya opsional).                                                                                                                                                                   | Ini judul masalah di proposal.                                             |
| 6                | Ditambahkan: notifikasi in-app antarinstansi, role switcher mode demo, toggle 2D/3D, siklus hidup konflik, validasi balik hasil Gemini oleh algoritma.                                                                            | Menutup celah proposal vs spesifikasi.                                     |
| 7                | Seed: **PLN × ISP dijadikan "jadwal berdekatan" (kuning)** agar sama dengan mockup slide 7. Merah tetap Dinas PU × PDAM.                                                                                                          | Konsistensi slide dan demo.                                                |
| 8                | Semantik tombol "Ajukan koordinasi" didefinisikan ulang (lihat 7.11).                                                                                                                                                             | Spesifikasi lama ambigu.                                                   |
| 9 (v2.1)         | Bagian **pelaporan** (peringatan dini konflik + linimasa + rekomendasi AI + tinjauan instansi) punya **halaman berbeda untuk tiap peran** (varian di `/konflik` dan `/rekomendasi/:id`; lihat 7.10A). Halaman lain tetap bersama. | Keputusan produk terbaru.                                                  |
| 10 (v2.1)        | Peran baru **Super Admin** dengan 4 halaman: ringkasan, pengguna, peran & akses, aktivitas login (7.13–7.16). Dikeluarkan dari Out of Scope (versi minimal).                                                                      | Keputusan produk terbaru.                                                  |
| 11 (v2.1)        | Gemini: **satu rekomendasi inti per konflik** + blok "Sudut pandang {peran}" (10.1A).                                                                                                                                             | Halaman berbeda tanpa rekomendasi yang saling bertentangan.                |
| 12 (v2.2)        | **Laravel 13 + Inertia React + MySQL** menggantikan Firebase seluruhnya (login, data, hak akses, fungsi server).                                                                                                                  | Starter kit dan hosting hPanel sudah tersedia. Lihat `docs/adr/0001`.      |
| 13 (v2.2)        | **Peta 3D menjadi tampilan utama**, 2D opsional. Bangunan 3D dari Overture Maps disimpan di server sendiri, hanya area Makassar. Google Maps tidak dipakai.                                                                       | GIS 3D adalah daya tarik utama proposal. Lihat `docs/adr/0002` dan `0003`. |
| 14 (v2.2)        | **Simulasi jadwal** di peta 3D: penggeser tanggal untuk melihat pekerjaan mulai, berjalan, bentrok, dan selesai (7.17).                                                                                                           | Instansi bisa mencoba jadwal sebelum menyimpannya.                         |
| 15 (v2.2)        | **Izin `Berizin` diblokir** selama konflik merah atau ungu belum `Disepakati`/`Terselesaikan` (5.3).                                                                                                                              | Menerbitkan izin saat masih bentrok bertentangan dengan inti produk.       |
| 16 (v2.2)        | **Saran tanggal aman** dihitung algoritma; Gemini hanya menjelaskan pilihannya (9.8).                                                                                                                                             | Tanggal dari AI tidak dijamin bebas konflik.                               |
| 17 (v2.2)        | Tombol **`Terapkan jadwal yang disepakati`** untuk pemilik proyek (7.11).                                                                                                                                                         | Jadwal tidak boleh berubah otomatis.                                       |
| 18 (v2.2)        | Landing menampilkan **dua bagian terbuka**: `Sedang dikerjakan` dan `Segera dimulai`.                                                                                                                                             | Proyek demo yang baru mulai H+8 tetap terlihat warga.                      |
| 19 (v2.2)        | Gemini dipanggil lewat **SumoPod**; pembaruan data memakai **polling 5 detik**.                                                                                                                                                   | Kunci sudah tersedia; shared hosting tidak cocok untuk WebSocket.          |
| 20 (v2.2)        | Identitas visual: hijau dari angka "1" pada logo 419 Tahun Kota Makassar, font **Satoshi**, gaya ramah seperti daisyUI (8.7).                                                                                                     | Keputusan produk terbaru.                                                  |
| 21 (v2.2)        | **Kode QR** per proyek publik yang membuka halaman detailnya (7.3).                                                                                                                                                               | Warga di lokasi bisa langsung mengecek pekerjaan.                          |
| 22 (19 Des 2026) | Landing memakai gaya **"dunia Makassar"**, bukan hero parallax SVG. **Panel cek kelurahan** di tengah hero langsung menampilkan hasil; tautan login hanya di footer (7.1).                                                        | Keputusan produk terbaru.                                                  |

---

## 1. Ringkasan Produk

**SIPAKAINGE** (dari filosofi Bugis-Makassar _Sipakainge_ = saling mengingatkan) menggeser tata kelola proyek utilitas jalan dari **keluhan reaktif** menjadi **koordinasi preventif sebelum penggalian dimulai**.

Dua wajah produk dalam satu aplikasi web:

1. **Portal Warga (publik, mobile-first, tanpa login)** — landing `/` dan `/publik`. Warga memilih kelurahan, lalu melihat pekerjaan jalan yang sedang berjalan, instansi pelaksana, progres, estimasi selesai, dan dampak akses. Disiapkan sebagai konsep integrasi ke superapps **Lontara+**.
2. **Dashboard E-Governance (internal)** — untuk Pemkot/Kominfo, Dinas PU, PDAM, PLN, dan ISP. Memasukkan rencana proyek, mendeteksi konflik lokasi-jadwal secara otomatis, memberi rekomendasi koordinasi (Gemini), dan mengelola tinjauan antarinstansi.

**Satu kalimat:** instansi saling diingatkan sebelum bentrok, warga diberi tahu sebelum terdampak.

---

## 2. Masalah, Tujuan, dan Ukuran Keberhasilan

### 2.1 Masalah (dari proposal)

- Rencana galian ISP, PDAM, PLN, dan Dinas PU berjalan di sistem dan jadwal terpisah (silo data) → siklus **gali-tutup-gali**.
- Dampak: kemacetan, omzet UMKM turun, pengaspalan ulang membebani anggaran, warga tidak tahu jadwal/instansi/estimasi selesai.
- Pengecekan bentrok manual lewat rapat sulit akurat saat volume proyek naik.

### 2.2 Tujuan MVP

1. Satu tempat untuk menyatukan rencana proyek lintas instansi.
2. Deteksi otomatis konflik lokasi + jadwal (deterministik) dengan peringatan dini.
3. Rekomendasi koordinasi berbasis Gemini yang tetap diputuskan manusia.
4. Warga bisa mengecek pekerjaan jalan **di kelurahannya** dalam ≤ 10 detik tanpa login.

### 2.3 Bukan tujuan MVP

Perizinan resmi, integrasi API produksi Lontara+/Satu Data, analitik KPI, aplikasi native (lihat Bagian 17).

### 2.4 Ukuran keberhasilan

- **Untuk hackathon:** _Definition of Done_ di Bagian 18 lolos tanpa error pada perangkat demo.
- **KPI proposal (slide 9) adalah TARGET pasca-pilot, bukan hasil MVP.** Jangan ditampilkan sebagai capaian di UI. Target tersebut: penurunan 40–60% penggalian ulang, sinkronisasi ≥ 50% pekerjaan berdekatan, penurunan 25–35% hari penutupan lajur, 100% proyek berizin terpublikasi.

---

## 3. Pengguna dan Peran (RBAC)

| Peran (`role`)                   | Kunci `instansi` | Deskripsi                                                                    | Masuk lewat                     |
| -------------------------------- | ---------------- | ---------------------------------------------------------------------------- | ------------------------------- |
| **Masyarakat**                   | —                | Warga (komuter, pelaku UMKM). Baca saja.                                     | `/` dan `/publik` (tanpa login) |
| **Admin Pemkot / Dinas Kominfo** | `PEMKOT`         | Koordinator lintas instansi, validator status izin (simulasi)                | `/login`                        |
| **Dinas PU**                     | `DINAS_PU`       | Jalan & drainase; peninjau teknis                                            | `/login`                        |
| **PDAM**                         | `PDAM`           | Pipa air                                                                     | `/login`                        |
| **PLN**                          | `PLN`            | Kabel listrik                                                                | `/login`                        |
| **ISP**                          | `ISP`            | Fiber optik                                                                  | `/login`                        |
| **Super Admin**                  | —                | Pengelola akun, peran, dan keamanan akses sistem (bukan operator koordinasi) | `/login`                        |

### 3.1 Matriks hak akses

| Kemampuan                                       | Masyarakat | Admin                           | Dinas PU                                    | PDAM / PLN / ISP                            |
| ----------------------------------------------- | ---------- | ------------------------------- | ------------------------------------------- | ------------------------------------------- |
| Landing `/`                                     | ✔          | ✘ (redirect ke `/dashboard`)    | ✘ (redirect)                                | ✘ (redirect)                                |
| Portal publik `/publik`                         | ✔          | ✔ (pratinjau)                   | ✔                                           | ✔                                           |
| Lihat proyek `Berizin` di portal publik         | ✔          | ✔                               | ✔                                           | ✔                                           |
| Lihat detail semua proyek                       | ✘          | ✔                               | hanya milik sendiri                         | hanya milik sendiri                         |
| Lihat proyek instansi lain                      | ✘          | ✔ (detail)                      | sebagai **zona terpakai** + rentang tanggal | sebagai **zona terpakai** + rentang tanggal |
| Tambah proyek                                   | ✘          | ✔ (atas nama instansi mana pun) | ✔ (milik sendiri)                           | ✔ (milik sendiri)                           |
| Edit proyek                                     | ✘          | ✔ semua                         | milik sendiri                               | milik sendiri                               |
| Ubah **status izin**                            | ✘          | ✔                               | ✘                                           | ✘                                           |
| Ubah status pelaksanaan & progres               | ✘          | ✔                               | milik sendiri                               | milik sendiri                               |
| Lihat konflik                                   | ✘          | semua                           | yang melibatkan Dinas PU                    | yang melibatkan instansinya                 |
| Ajukan koordinasi / Setujui / Minta penyesuaian | ✘          | Ajukan sebagai fasilitator saja | baris instansinya                           | baris instansinya                           |
| Lihat kontak PIC pihak lawan                    | ✘          | ✔                               | hanya dalam konflik yang melibatkannya      | hanya dalam konflik yang melibatkannya      |

**Catatan:** warga **hanya** membaca data berstatus `Berizin`. Warga tidak pernah melihat konflik, rekomendasi Gemini, tinjauan instansi, atau kontak PIC.

### 3.2 Super Admin vs Admin Pemkot (v2.1)

Kode peran: `SUPER_ADMIN`, `ADMIN_PEMKOT`, `DINAS_PU`, `PDAM`, `PLN`, `ISP` (instansi Admin Pemkot = `PEMKOT`; Super Admin tidak punya instansi).

| Aspek                                                 | Admin Pemkot                             | Super Admin                                      |
| ----------------------------------------------------- | ---------------------------------------- | ------------------------------------------------ |
| Fungsi                                                | Koordinasi lintas instansi (operasional) | Administrasi sistem: akun, peran, keamanan akses |
| Validasi izin, ajukan koordinasi                      | ✔                                        | ✘                                                |
| Lihat detail proyek, konflik, PIC, rekomendasi Gemini | ✔                                        | ✘                                                |
| Kelola pengguna dan peran                             | ✘                                        | ✔                                                |
| Lihat aktivitas login                                 | ✘                                        | ✔                                                |
| Halaman setelah login                                 | `/dashboard`                             | `/superadmin`                                    |

Alasan pemisahan: **pemisahan tugas** (_separation of duties_). Yang bisa mengatur siapa boleh melihat data tidak otomatis ikut membaca data itu.

---

## 4. Prinsip Produk dan Aturan Keras

1. **Algoritma mendeteksi, AI menalar.** Deteksi konflik (jarak koridor + irisan tanggal) **100% kode deterministik**. Gemini **tidak boleh** menentukan ada/tidaknya konflik. Gemini hanya menyusun narasi rekomendasi dan ringkasan bahasa awam.
2. **Manusia di atas sistem.** AI tidak mengubah jadwal dan tidak menerbitkan izin. Label **`Keputusan tetap pada manusia`** selalu tampil di `/rekomendasi`.
3. **AI mengusulkan, algoritma memverifikasi, manusia memutuskan.** Jadwal usulan Gemini harus dijalankan ulang melalui detektor sebelum ditampilkan sebagai "tidak menimbulkan konflik baru".
4. **Warga hanya melihat yang berizin.** Proyek `Dalam pengajuan` / `Perlu revisi` tidak pernah muncul di landing maupun portal publik.
5. **Data pribadi tidak dikirim ke Gemini** (nama/kontak PIC, email, ID pengguna). Permintaan ke Gemini melewati SumoPod, jadi larangan ini berlaku juga untuk SumoPod.
6. **Kunci API Gemini (SumoPod) tidak boleh ada di client.**
7. **Selalu berlabel simulasi:** `Mode demo • Data simulasi` (sidebar internal) dan `Data simulasi bukan informasi aktual` (panel cek kelurahan di landing & portal publik).
8. **Peta 3D adalah tampilan utama, tetapi tidak boleh menjadi titik gagal (v2.2).** Bila bangunan 3D gagal dimuat, peta otomatis pindah ke 2D dan semua fungsi tetap berjalan.
9. **Animasi gulir hanya di `/`**, wajib menghormati `prefers-reduced-motion`, dan tidak boleh mengganggu fungsi pemilih kelurahan.
10. **Satu sumber rekomendasi, banyak sudut pandang (v2.1).** Halaman laporan tiap peran berbeda penyajiannya, tetapi fakta konflik dan Opsi 1/Opsi 2 Gemini **identik** untuk semua peran.
11. **Pemisahan tugas (v2.1).** Super Admin mengelola akun, peran, dan akses, tetapi tidak membaca atau mengoperasikan data proyek. Perubahan peran hanya lewat **server** (policy Laravel), dan setiap perubahan dicatat.
12. **Data login adalah data pribadi (v2.1).** IP dan perangkat disamarkan di UI, hanya terlihat Super Admin, disimpan terbatas (30 hari), dan tidak pernah dikirim ke Gemini.

---

## 5. Cara Kerja Aplikasi (End-to-End)

### 5.1 Alur besar

```
 INSTANSI (PDAM / PLN / ISP / Dinas PU)              ADMIN PEMKOT                 WARGA
 ───────────────────────────────────────             ───────────                 ─────
 1. Login (Mode Demo)
 2. Tambah rencana proyek
    (koridor di peta + tanggal + kelurahan)
 3. [Simpan & cek konflik] ──► DETEKTOR (kode deterministik)
                                  │ ada konflik? ──► catat konflik + kirim notifikasi
                                  │                  ke instansi terkait + admin
                                  ▼
 4. Instansi lain menerima lonceng/toast ──► buka /konflik (peta zona merah + Gantt)
 5. /rekomendasi ──► GEMINI (server) menyusun Opsi 1 / Opsi 2 / Pertimbangan
                       └─► detektor memverifikasi jadwal usulan
 6. Instansi: Ajukan koordinasi → pihak lain: Setujui / Minta penyesuaian
 7. Pemilik proyek menerapkan jadwal yang disepakati (atau Edit) ──► detektor jalan lagi
                                  └─► konflik hilang → TERSELESAIKAN, metrik dashboard turun
                                                          │
                                       Admin: Status izin → Berizin (terkunci selama
                                       konflik merah/ungu belum disepakati)
                                                          │
                                                          ▼
                                       Proyek + ringkasan Gemini terbit ke data publik ──► 8. Warga buka `/`,
                                                                                            pilih kelurahan,
                                                                                            lihat "Sedang dikerjakan"
                                                                                            dan "Segera dimulai"
```

### 5.2 Skenario per aktor

**Warga (komuter / pelaku UMKM)**

1. Membuka `/` di ponsel → melihat panel cek kelurahan dengan contoh hasil.
2. Mengetik atau memilih **kelurahan** → halaman menggulir ke bagian "Sedang dikerjakan di Kel. X".
3. Melihat kartu proyek: nama, ruas jalan, instansi, progres %, estimasi selesai, dampak akses.
4. Membuka detail (`/publik/proyek/:id`) atau "Lihat di peta" (`/publik?kel=…`).
5. Bila ada masalah di lokasi → tombol rujukan ke kanal aduan **Lontara+** (tautan ke `https://lontaraplus.go.id/complaint`).

**Penyedia utilitas (mis. PDAM)**

1. Login → `/dashboard` → `+ Rencana proyek`.
2. Mengisi form + menarik koridor di peta → **Simpan & cek konflik**.
3. Bila bentrok: panel hasil + notifikasi → `/konflik` → `/rekomendasi`.
4. **Ajukan koordinasi** → menunggu tanggapan instansi lain.
5. Setelah sepakat: **Terapkan jadwal yang disepakati** atau **Edit** jadwal → konflik otomatis `Terselesaikan`.
6. Memperbarui status pelaksanaan dan progres saat proyek berjalan.

**Dinas PU** — menerima notifikasi konflik, memberi tinjauan teknis (alasan/catatan), **Setujui** atau **Minta penyesuaian**; juga melihat jadwal utilitas lain sebagai zona terpakai.

**Admin Pemkot** — memantau semua proyek dan konflik, **memvalidasi Status izin** (`Dalam pengajuan` → `Berizin` / `Perlu revisi`), memicu terbitnya proyek ke portal warga, dan mengajukan koordinasi sebagai fasilitator.

**Super Admin (v2.1)** — mengelola akun: menambah pengguna, menetapkan atau mengubah peran dan instansi, menonaktifkan akun, serta memantau riwayat login (siapa, kapan, dari perangkat apa). Tidak ikut berkoordinasi dan tidak melihat data proyek.

**Halaman laporan tiap peran berbeda (v2.1).** Saat membuka `/konflik` dan `/rekomendasi/:id`, Dinas PU melihat laporan teknis jalan dan drainase, PDAM laporan jaringan air, PLN laporan jaringan listrik, ISP laporan jaringan fiber optik, dan Admin Pemkot laporan koordinasi kota. Faktanya sama, sorotan dan modulnya berbeda (7.10A).

### 5.3 Siklus hidup proyek

| Dimensi            | Nilai (urut)                                             | Diubah oleh     |
| ------------------ | -------------------------------------------------------- | --------------- |
| Status izin        | `Dalam pengajuan` (default) → `Berizin` / `Perlu revisi` | **Admin** saja  |
| Status pelaksanaan | `Direncanakan` → `Sedang berjalan` → `Selesai`           | Pemilik / Admin |
| Progres fisik      | 0–100 (integer)                                          | Pemilik / Admin |

Proyek **tampil ke warga** bila `statusIzin = Berizin` **dan** tidak (`Selesai` lebih dari 14 hari lalu).

**Aturan penerbitan izin (v2.2, MUST):**

1. Admin tidak bisa memilih `Berizin` selama proyek punya konflik `LOKASI_JADWAL` (merah) atau `GALI_TUTUP_GALI` (ungu) yang belum `Disepakati` atau `Terselesaikan`. Tombol nonaktif dengan alasan dan tautan ke konfliknya. Server juga menolaknya.
2. Konflik `JADWAL_BERDEKATAN` (kuning) hanya memunculkan peringatan.
3. Bila **pemilik atau Admin mengubah** jadwal/koridor proyek `Berizin` sehingga muncul konflik merah atau ungu yang belum disepakati, izinnya kembali ke `Dalam pengajuan` dan proyek hilang dari halaman warga. Form memperingatkan hal ini sebelum disimpan.
4. Izin yang sudah terbit **tidak** dicabut karena proyek **milik pihak lain** yang datang belakangan. Contoh: S1 tetap `Berizin` ketika S2 didaftarkan.

### 5.4 Siklus hidup konflik

| Status             | Arti                                             | Pemicu                                                  |
| ------------------ | ------------------------------------------------ | ------------------------------------------------------- |
| `Baru`             | Terdeteksi, belum ada tindakan                   | Detektor menemukan pasangan proyek bentrok              |
| `Dalam koordinasi` | Salah satu pihak sudah **Ajukan koordinasi**     | Tombol Ajukan koordinasi                                |
| `Disepakati`       | Semua instansi pihak konflik berstatus `Sepakat` | Persetujuan terakhir                                    |
| `Terselesaikan`    | Detektor tidak lagi menemukan konflik itu        | Jadwal/koridor diubah, atau salah satu proyek `Selesai` |

Bila konflik muncul lagi setelah `Terselesaikan` (jadwal diubah kembali), status kembali ke `Baru`.

**Identitas konflik deterministik:** pasangan dua ID proyek yang diurutkan (`project_a_id` < `project_b_id`, indeks unik). Satu pasangan proyek = satu konflik (tidak ada duplikat).

**Kesepakatan berlaku untuk jadwal yang disepakati (v2.2).** Bila jadwal atau koridor diubah di luar `Terapkan jadwal yang disepakati` dan konfliknya masih merah/ungu, status kembali ke `Baru` dan persetujuan lama dihapus.

### 5.5 Aliran data ke portal warga

Data warga dibaca dari tabel `projects` yang sama, tetapi **hanya** lewat scope `visibleToPublic()` dan `PublicProjectResource` yang memuat field publik saja. Dengan begitu tidak ada salinan data yang bisa berbeda. Landing dan `/publik` tidak boleh memakai query atau resource internal.

---

## 6. Peta Situs dan Akses Rute

**15 halaman (dua di antaranya, `/konflik` dan `/rekomendasi`, punya lima varian per peran), 18 rute.**

| #   | Rute                                 | Halaman                                                                     | Akses                                                               | Prioritas                     |
| --- | ------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------- |
| 1   | `/`                                  | Landing Warga (pilih kelurahan, hasil langsung)                             | Publik. Pengguna internal yang sedang login → redirect `/dashboard` | P1 (versi lengkap P2)         |
| 2   | `/publik` (`?kel=…`)                 | Portal Publik satu halaman                                                  | Semua                                                               | P1                            |
| 3   | `/publik/proyek/:id`                 | Detail Pekerjaan Jalan                                                      | Semua                                                               | P2                            |
| 4   | `/login`                             | Masuk + Mode Demo                                                           | Tamu                                                                | P1                            |
| 5   | `/dashboard`                         | Ringkasan                                                                   | Internal                                                            | P1                            |
| 6   | `/proyek`                            | Daftar rencana proyek                                                       | Internal                                                            | P2                            |
| 7   | `/proyek/tambah`                     | Tambah proyek                                                               | Internal                                                            | P1                            |
| 8   | `/proyek/:id`                        | Detail, validasi izin, update progres                                       | Admin & pemilik; pihak konflik (tampilan terbatas)                  | P2                            |
| 9   | `/proyek/:id/edit`                   | Edit proyek (form yang sama dengan #7)                                      | Admin & pemilik                                                     | P2                            |
| 10  | `/konflik` dan `/konflik/:konflikId` | Laporan peringatan dini konflik, **varian per peran** (7.10A)               | Peran operasional (terfilter)                                       | P1 (versi dasar), P2 (varian) |
| 11  | `/rekomendasi/:konflikId`            | Rekomendasi koordinasi AI & tinjauan instansi, **varian per peran** (7.10A) | Peran operasional (terfilter)                                       | P1 (versi dasar), P2 (varian) |
| 12  | `/403`                               | Akses ditolak                                                               | Semua                                                               | P3                            |
| 13  | `*`                                  | 404                                                                         | Semua                                                               | P3                            |
| 14  | `/rekomendasi` (tanpa ID)            | Redirect ke konflik aktif teratas, atau tampilkan pemilih konflik           | Peran operasional                                                   | P3                            |
| 15  | `/superadmin`                        | Ringkasan Super Admin                                                       | Super Admin                                                         | P2                            |
| 16  | `/superadmin/pengguna`               | Kelola pengguna dan peran                                                   | Super Admin                                                         | P2                            |
| 17  | `/superadmin/peran`                  | Peran dan matriks hak akses                                                 | Super Admin                                                         | P2 (baca saja)                |
| 18  | `/superadmin/aktivitas-login`        | Riwayat login (dan sesi aktif)                                              | Super Admin                                                         | P2 (riwayat), P3 (sesi aktif) |

**Guard rute:** belum login ke rute internal → `/login?next=<rute>`. Peran tidak berhak → `/403`. ID tidak ada → 404.

**Aturan Super Admin (v2.1):** rute `/superadmin/*` hanya untuk `SUPER_ADMIN`. Sebaliknya, `SUPER_ADMIN` yang membuka rute operasional (`/dashboard`, `/proyek*`, `/konflik*`, `/rekomendasi*`) mendapat `/403`. Halaman awal setelah login: `SUPER_ADMIN` → `/superadmin`, peran lain → `/dashboard`.

**Rute `/konflik` dan `/rekomendasi` memakai satu URL untuk semua peran;** komponen halamannya dipilih dari `role` pengguna di server (lihat 7.10A).

---

## 7. Spesifikasi Halaman

Format tiap halaman: **Tujuan • Akses • Isi • Perilaku • State • AC**.

---

### 7.1 `/` — Landing Warga

**Tujuan:** pintu masuk tunggal untuk warga. Dalam ≤ 10 detik warga tahu pekerjaan jalan apa yang sedang berjalan di kelurahannya.

**Akses:** publik. Pengguna internal yang sudah login dialihkan ke `/dashboard` (Super Admin ke `/superadmin`) sehingga landing benar-benar khusus warga. **Tidak ada** tombol/tautan login di top bar maupun hero. Satu tautan teks kecil "Petugas instansi" di footer menuju `/login` (lihat Pertanyaan Terbuka #2).

**Urutan bagian dari atas ke bawah**

| Bagian                           | Isi                                                                                                                                      |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| A. Navigasi                      | Desktop: tautan bagian halaman dan `Peta`. Setelah hero, logo kecil dan tombol menu bulat tetap di atas. Tanpa tautan login.             |
| B. Hero "dunia"                  | Slogan dan logo di kiri; **panel cek kelurahan** di tengah: judul, pemilih, pilihan cepat, dan **hasilnya langsung di panel yang sama**. |
| C. Kabar jalan                   | Tiga pekerjaan teratas dan tautan ke `/publik`.                                                                                          |
| D. Tentang, koordinasi, instansi | Arti Sipakainge, empat langkah kerja, dan pita lima instansi.                                                                            |
| E. Footer                        | `Data simulasi bukan informasi aktual`, identitas acara, tautan `Peta publik` dan `Petugas instansi`.                                    |

**Teks siap pakai (boleh disesuaikan nadanya)**

- Slogan: `Sebelum jalan digali, kita saling mengingatkan!`
- Judul panel: `Cek pekerjaan jalan di kelurahanmu`
- Subjudul: `Lihat siapa yang mengerjakan dan kapan selesai.`
- Placeholder pemilih: `Ketik nama kelurahan…`
- Label di bawah pemilih: `Data simulasi bukan informasi aktual`
- Sebelum memilih: contoh hasil dari kelurahan yang punya pekerjaan, dengan label `Contoh`
- Judul hasil: `Kel. {Kelurahan}` + `Kec. {Kecamatan}`
- Hasil kosong: `Tidak ada pekerjaan jalan berizin yang sedang berjalan di Kel. {Kelurahan}.`
- Tautan di hasil kosong: `Lihat seluruh Makassar` (ke `/publik`)

#### 7.1.1 Komponen `KelurahanPicker`

- **Data:** tabel `kelurahan` yang diisi dari layanan batas desa/kelurahan BIG: kode wilayah, nama, kecamatan, titik tengah, dan poligon. Saat dicek 18 Desember 2026, layanan itu memuat **152 kelurahan di 15 kecamatan**. Landing hanya menerima kode, nama, dan kecamatan agar ringan. **Semua** kelurahan harus bisa dipilih, termasuk yang tidak punya proyek (menghasilkan empty state).
- **ID:** kode wilayah resmi dari BIG (contoh: `73.71.06.1008`).
- **Keadaan sementara:** sebelum tabel `kelurahan` ada, landing memakai 153 nama dari Perda Kota Makassar No. 3 Tahun 2015 dengan ID slug (`rappocini-gunung-sari`) yang sama dengan `/publik`.
- **Bentuk:** combobox dengan pencarian (pola ARIA combobox). Opsi ditulis `Kelurahan — Kec. Kecamatan`. Pencarian tidak peka huruf besar/kecil dan abaikan tanda baca. Urutan hasil: awalan nama > mengandung nama > cocok kecamatan. Daftar terbuka di bawah kolom, juga pada ponsel.
- **Setelah memilih:** (1) simpan ke URL `?kel=<id>` dan `localStorage` (`sipakainge.kel`, dibungkus try/catch); (2) hasil di bawah pemilih langsung berganti tanpa berpindah halaman atau menggulir; (3) perubahan diumumkan lewat `aria-live`.
- **Pilihan cepat:** maksimal empat kelurahan yang sedang punya pekerjaan.
- **Saat dibuka kembali:** bila `?kel=` ada, pakai itu; bila tidak ada tapi `localStorage` ada, pakai itu.
- **"Gunakan lokasi saya" (P2):** `navigator.geolocation` → kelurahan yang poligonnya memuat titik itu → pilih otomatis dan tampilkan "Terdeteksi: Kel. X (ubah)". Lokasi **tidak** dikirim ke server dan tidak disimpan. Bila izin ditolak, tampilkan pesan netral dan tetap bisa mengetik. Pencocokan dilakukan di browser; poligon baru diunduh saat tombol ditekan. Bila titik di luar semua poligon → "Lokasimu di luar Kota Makassar".

#### 7.1.2 Hasil di panel hero: "Sedang dikerjakan" dan "Segera dimulai"

- **Sumber data:** proyek publik (5.5) yang terhubung dengan kelurahan terpilih. Tidak butuh login.
- **Utama:** proyek `statusPelaksanaan = Sedang berjalan`.
- **Segera dimulai (v2.2, P1, selalu terbuka):** `Direncanakan` dengan `tanggalMulai` ≤ 30 hari ke depan. Tampil sebagai bagian kedua di bawah "Sedang dikerjakan", dengan label `Mulai {tanggal}`.
- **Urutan kartu:** keparahan dampak akses (penutupan total > sebagian > penyempitan > tidak ada), lalu `tanggalSelesai` terdekat.
- **Kartu proyek:** nama pekerjaan, ruas jalan, badge instansi, jenis pekerjaan, bar progres + `%`, `Estimasi selesai: {tanggal}`, badge dampak akses (warna sesuai keparahan), tautan "Detail" → `/publik/proyek/:id`.
- **Aksi bagian:** tombol `Lihat di peta` → `/publik?kel=<id>`.
- **Ringkasan atas daftar:** `{N} sedang berjalan • {M} segera dimulai` + stempel `Data simulasi`.
- **Data dikirim bersama halaman** (`LandingController`), jadi tidak ada keadaan memuat atau galat saat memilih. Hanya pekerjaan berizin dan hanya kolom untuk warga.
- **State:** _belum memilih_ → contoh hasil berlabel `Contoh`; _kosong_ → teks hasil kosong + "Segera dimulai" bila ada.
- Muncul dengan animasi fade-up ≤ 300 ms.

#### 7.1.3 Penjelasan singkat (maks. ±120 kata)

Judul: `Apa itu SIPAKAINGE?`

Tiga blok pendek (ikon + 1–2 kalimat):

1. **Saling mengingatkan.** `Sipakainge berarti saling mengingatkan. Pemkot, Dinas PU, PDAM, PLN, dan penyedia internet saling diingatkan agar rencana galian tidak bertabrakan dan jalan tidak dibongkar berulang.`
2. **Untuk warga.** `Kamu bisa melihat di mana pekerjaan berlangsung, siapa pelaksananya, progresnya, dan perkiraan selesainya, tanpa perlu login.`
3. **Hanya yang berizin.** `Yang ditampilkan hanya pekerjaan berizin. Progres dan estimasi diperbarui oleh instansi pelaksana. Estimasi bisa berubah.`

Di bawahnya: tombol sekunder `Lapor masalah di Lontara+` (tautan; lihat 7.3) dan teks `Data simulasi bukan informasi aktual`.

Istilah teknis (mis. _dig once_) **dihindari** di landing; bila perlu pakai "gali sekali".

#### 7.1.4 Gaya landing: "dunia Makassar" (hanya `/`)

Menggantikan hero parallax berlapis SVG. Acuan gayanya mono-weekend.photo; warna, ilustrasi, teks, dan kodenya milik SIPAKAINGE.

**Prinsip:** gerak menambah rasa, bukan menghalangi fungsi. Panel cek kelurahan adalah pusat hero dan langsung bisa dipakai setelah layar pembuka.

| Unsur         | Aturan                                                                                                                                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Latar         | Satu ilustrasi Makassar melingkar yang menutup layar dan berputar 72° per bagian mengikuti gulir                                                                                                   |
| Panel hero    | Gaya stiker: putih, garis tepi gelap, sudut 28 px, kepala bergradasi hijau                                                                                                                         |
| Layar pembuka | Logo dan dua lingkaran warna, hanya pada kunjungan pertama. Pindah halaman memakai dua lingkaran yang membesar dari titik klik lalu mengecil, tanpa logo. Menunggu gambar utama, maksimal ±5 detik |
| Tokoh         | Petugas dan kerucut muncul di bagian setelah hero, bukan di hero                                                                                                                                   |
| Font          | Satoshi untuk semua teks, termasuk logo                                                                                                                                                            |
| Warna         | Gradasi `#CCDC41` → `#1BAB65` untuk aksen; tombol utama `#0F7A45` dengan teks putih; teks gelap `#102D25`                                                                                          |

**Aturan performa dan keamanan UX (MUST):**

- Hanya animasikan `transform`, `opacity`, dan `clip-path` (layar pembuka).
- **Jangan** memakai `background-attachment: fixed` dan **jangan** memaksa _scroll-snap_ vertikal. Gulir dihaluskan dengan Lenis; daftar di dalam panel tetap bergulir biasa.
- Gambar dunia: ≤ 600 KB di desktop dan ≤ 250 KB di ponsel. Gambar dekoratif disembunyikan dari pembaca layar.
- Layar ≤ 1024 px: judul dan panel bersusun, tinggi hero mengikuti isi (minimal `100svh`), tombol gulir disembunyikan di hero.
- `prefers-reduced-motion: reduce` → latar dan tokoh tidak bergerak, gulir halus dimatikan.
- Target 60 fps pada ponsel Android kelas menengah.
- Jangan memuat pustaka peta di `/`.

**Acceptance Criteria — `/`**

- [P1] Tanpa login, halaman terbuka dan menampilkan pemilih kelurahan di dalam hero.
- [P1] Sebelum memilih, panel menampilkan contoh hasil berlabel `Contoh`.
- [P1] Mengetik potongan nama kelurahan menyaring daftar; memilih satu opsi langsung menampilkan di panel yang sama proyek `Sedang berjalan` kelurahan itu dari data seed.
- [P1] Kelurahan tanpa proyek berjalan menampilkan empty state, bukan error.
- [P1] Proyek berizin yang mulai ≤ 30 hari lagi tampil di bagian "Segera dimulai" (v2.2).
- [P1] Proyek `Dalam pengajuan`/`Perlu revisi` tidak pernah tampil.
- [P1] Penjelasan dan footer tampil di bawah hero; label `Data simulasi bukan informasi aktual` terlihat.
- [P1] Latar berputar mengikuti gulir; dengan `prefers-reduced-motion` latar statis.
- [P1] Tautan login hanya ada di footer (`Petugas instansi`).
- [P1] Pengguna internal yang login dan membuka `/` dialihkan ke `/dashboard`.
- [P2] URL `/?kel=<id>` langsung menampilkan hasil; pilihan terakhir diingat.
- [P2] "Gunakan lokasi saya" berfungsi dan menangani penolakan izin.
- [P2] Pemilih bisa dioperasikan penuh dengan keyboard dan pembaca layar.

---

### 7.2 `/publik` — Portal Publik (satu halaman)

**Tujuan:** warga awam langsung tahu jalan mana yang dikerjakan dan kapan selesai. **Akses:** semua. **Mobile-first** (target 360 px), tanpa login.

**Gaya:** halaman krem selebar layar, logo besar di kepala, garis tipis, judul besar, dan teks sesedikit mungkin. Setelah digulir, logo dan tombol menu bulat tetap melayang. Warna, font, dan ukuran mengikuti 8.7. Peta, daftar, dan tanya jawab berada dalam satu halaman, menggantikan 3 tab pada versi sebelumnya.

**Isi, dari atas ke bawah:**

1. **Menu:** `Beranda`, `Peta`, `Daftar`, `Tanya`. Menu tetap terlihat saat halaman digulir.
2. **Judul:** jumlah jalan yang sedang dikerjakan, `Kabar jalan`, dan `Data simulasi bukan informasi aktual`.
3. **Saringan:** status (`Semua`, `Dikerjakan`, `Segera`, `Selesai`; titik warnanya sekaligus menjadi legenda peta), kelurahan (terisi dari `?kel=`), dan pencarian pada ruas jalan, nama pekerjaan, kelurahan, serta instansi.
4. **Peta** (Bagian 12): semua hasil saringan terlihat sekaligus. Memilih satu pekerjaan mendekatkan kamera dan menampilkan kartu ringkas menuju detail. Tombol `3D / 2D` tersedia; peta memakai 2D bila ubin bangunan gagal dimuat, dan daftar tetap bisa dipakai bila peta gagal dimuat.
5. **Daftar:** satu baris per pekerjaan berisi satu tanggal penting (`Perkiraan selesai`, `Mulai`, atau `Selesai`), nama jalan, pekerjaan dan instansi, serta dampak akses bila ada.
6. **Tanya jawab:** tiga pertanyaan singkat yang dibuka bila perlu.

**Aturan visibilitas data publik (MUST):** `statusIzin = Berizin` **dan** bukan (`Selesai` dengan `tanggalSelesai` lebih dari 14 hari lalu). Label status publik: `Sedang dikerjakan` (oranye), `Segera dimulai` (biru; `Direncanakan` dan mulai ≤ 30 hari), `Baru selesai` (hijau; `Selesai` ≤ 14 hari lalu). `Direncanakan` yang mulai > 30 hari ke depan tidak dikirim ke halaman ini. Urutan: gangguan akses terberat, lalu tanggal selesai terdekat; yang sudah selesai paling bawah.

**AC**

- [P1] Hanya proyek `Berizin` yang tampil di peta; mengubah izin proyek ke `Berizin` di sisi admin membuatnya muncul di peta, daftar, dan hasil pencarian (langkah 5 DoD).
- [P1] Pencarian "Aroepala" menyaring ke proyek di ruas tersebut.
- [P1] Filter kelurahan dari landing terbawa ke `/publik`.
- [P1] Saringan status berlaku untuk peta dan daftar; hasil kosong menyediakan tombol `Lihat semua`.

---

### 7.3 `/publik/proyek/:id` — Detail Pekerjaan Jalan

**Tujuan:** memberi warga semua yang perlu diketahui tentang satu pekerjaan, dalam bahasa awam. **Akses:** semua. ID yang tidak ada di data proyek publik (5.5) → 404.

**Isi:**

- Status, nama jalan sebagai judul besar, lalu nama pekerjaan dan instansi pelaksana.
- Tiga fakta: tanggal penting, kemajuan `%`, dan akses jalan beserta keterangan singkatnya.
- Peta koridor (3D, dengan tombol 2D).
- Kelurahan dan catatan `Tanggal bisa berubah`.
- Tombol `Bagikan` (Web Share API, cadangan salin tautan) dan `Lapor masalah` (membuka `https://lontaraplus.go.id/complaint` di tab baru; data pekerjaan tidak ikut terkirim).
- **Ringkasan bahasa awam** (`ringkasanWarga`, Bagian 10.2) tidak ditampilkan karena mengulang tiga fakta di atas.
- **Kode QR (v2.2, P2):** Admin dan pemilik bisa mengunduh QR dari `/proyek/:id` untuk dipasang di papan proyek. QR membuka halaman ini. Hanya tersedia saat proyek `Berizin`.
- Tidak menampilkan PIC, konflik, atau data internal.

**AC:** [P2] Halaman bisa dibuka langsung dari tautan bersama; proyek yang izinnya dicabut menampilkan 404.

---

### 7.4 `/login` — Masuk / Mode Demo

**Tujuan:** akses internal, dan pintasan cepat untuk demo. **Akses:** tamu.

**Isi:**

- Form email + kata sandi (Laravel Fortify); pesan galat jelas (Bahasa Indonesia).
- **Mode Demo (P1):** enam tombol: `Admin Pemkot`, `Dinas PU`, `PDAM`, `PLN`, `ISP`, dan `Super Admin` (v2.1) — masuk sekali klik ke akun demo yang sudah dibuat (dengan `role` dan `instansi` di tabel `users`). Tombol `Super Admin` hanya muncul saat `DEMO_MODE`.
- Label `Mode demo • Data simulasi`. Tautan "Kembali ke info jalan" → `/`.
- Mode Demo hanya aktif bila `DEMO_MODE=true` di `.env` server. Kredensial akun demo hanya untuk data simulasi dan **harus dinonaktifkan** pada penggunaan nyata.

**Perilaku:** setelah login → `next` bila ada, selain itu `/dashboard` (Super Admin: `/superadmin`). Setiap login berhasil (termasuk Mode Demo dan role switcher) **dicatat** ke `login_events` oleh server (lihat 7.16).

**AC:** [P1] Tombol pintas masuk ke halaman awal sesuai peran. [P1] Peran dibaca dari sesi server, bukan dari state UI. [P2] Setiap login tercatat di `/superadmin/aktivitas-login`.

---

### 7.5 `/dashboard` — Ringkasan Infrastruktur

**Tujuan:** gambaran lintas instansi dalam satu layar. **Akses:** semua peran internal; data menyesuaikan peran. Semua halaman internal memakai layout sidebar + header yang sama (lihat Bagian 8.1).

**Susunan bersama semua peran (diperbarui 19 Desember 2026):**

- **Peringatan dini paling atas**, di atas judul: maksimal 3 konflik aktif dengan pasangan instansi, ruas jalan, lama bentrok, status, dan tombol `Lihat rekomendasi`. Urutan: belum disepakati, tingkat (merah, ungu, kuning), lalu jadwal terdekat. Konflik aktif harus terlihat tanpa menggulir.
- Kotak judul ringkas, lalu 4 kartu metrik.
- `Sedang dikerjakan` (instansi): penggeser progres proyek berjalan yang tersimpan ke server.

**Isi boleh berbeda per peran.** Metrik dan panel khusus: Admin → antrean validasi izin dan matriks konflik; Dinas PU → jendela proteksi pengaspalan dan tinjauan teknis; PDAM/PLN → aktivitas pihak lain di sekitar; ISP → peluang menumpang galian. Daftar periksa kesiapan dihapus karena tidak tersimpan. Antrean verifikasi Admin tampil di panelnya sendiri, bukan di Peringatan dini. Daftar di bawah berlaku untuk Admin.

**Isi:**

1. Judul `Dashboard infrastruktur`, tombol `+ Rencana proyek` → `/proyek/tambah`.
2. **4 kartu metrik** (dihitung dari data, bukan hardcode, diperbarui lewat polling 5 detik):

| Kartu              | Definisi                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `Total proyek`     | Jumlah proyek yang boleh dilihat peran (Admin: semua; instansi: milik sendiri).              |
| `Sedang berjalan`  | Proyek dengan `statusPelaksanaan = Sedang berjalan` (cakupan sama).                          |
| `Potensi konflik`  | Jumlah **konflik aktif** (status ≠ `Terselesaikan`; semua tingkat) yang boleh dilihat peran. |
| `Perlu koordinasi` | Jumlah **proyek unik** yang terlibat dalam konflik aktif (cakupan sama).                     |

3. **Peta proyek lintas instansi** (3D default, tombol 2D): semua koridor dari semua proyek; warna: **merah** = konflik lokasi & jadwal, **kuning** = jadwal berdekatan, **ungu** = potensi gali-tutup-gali, **biru** = tanpa konflik, **abu** = selesai. Koridor instansi lain tampil sebagai zona terpakai (tanpa detail sensitif). Legenda tampil.
4. **Matriks konflik**: semua pasangan instansi dengan jenis, ruas, jarak, dan waktu. Klik → `/konflik/:id`.
5. **Tabel `Rencana proyek terbaru`** (5 baris): nama, instansi, ruas, tanggal, status izin (badge). Klik baris pemilik → `/proyek/:id`.
6. Label `Mode demo • Data simulasi` (sidebar).

**State:** skeleton saat memuat; kosong ("Belum ada rencana proyek"); galat dengan tombol coba lagi.

**AC:** [P1] Dengan seed, Admin melihat Total 8, Sedang berjalan 2, Potensi konflik 3, Perlu koordinasi 6 (lihat Bagian 13). [P1] Menambah proyek bentrok mengubah metrik tanpa memuat ulang halaman.

---

### 7.6 `/proyek` — Daftar Rencana Proyek

**Tujuan:** menemukan dan menyaring proyek. **Akses:** semua peran internal; **RBAC diterapkan di data**, bukan hanya UI.

**Isi:** kolom pencarian ruas jalan; filter `Instansi`, `Jenis pekerjaan`, `Status izin`, `Status pelaksanaan`, (P2) `Kelurahan`; tabel dengan kolom nama, instansi, jenis, ruas, kelurahan, tanggal, status izin, status pelaksanaan, progres.

- Admin: semua baris, semua kolom, tautan ke detail.
- Instansi: baris miliknya lengkap + tautan; baris instansi lain **hanya** zona terpakai (instansi, jenis, ruas, tanggal) tanpa tautan detail dan tanpa nama proyek/PIC.

**AC:** [P2] Non-admin tidak pernah menerima data detail proyek lain (cek respons di tab Network dan tes otomatis). [P2] Filter dan pencarian bekerja kombinasi.

---

### 7.7 `/proyek/tambah` dan 7.9 `/proyek/:id/edit` — Form Proyek

**Tujuan:** memasukkan atau mengubah rencana proyek dan langsung memeriksa konflik. Satu komponen form dipakai untuk tambah dan edit. **Akses:** tambah: semua peran internal; edit: Admin & pemilik.

**Field `Informasi pekerjaan`:**

| Field                              | Tipe                                | Aturan                                                                                        |
| ---------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------- |
| `Nama proyek`                      | teks                                | wajib                                                                                         |
| `Instansi`                         | pilihan                             | terkunci ke instansi pengguna; Admin bebas memilih                                            |
| `Jenis pekerjaan`                  | pilihan                             | enum di Bagian 11.2; wajib                                                                    |
| `Ruas jalan`                       | teks + saran                        | wajib; saran dari daftar ruas master (dari data jalan BIG)                                    |
| `Kelurahan terdampak`              | multi-pilih (Kecamatan → Kelurahan) | wajib ≥ 1; **disarankan otomatis** dari poligon kelurahan yang dilewati koridor, dapat diubah |
| `Penanggung jawab`                 | nama + kontak                       | wajib; tidak dipublikasikan, tidak dikirim ke Gemini                                          |
| `Tanggal mulai`, `Tanggal selesai` | tanggal                             | wajib; `selesai ≥ mulai`                                                                      |
| `Dampak akses`                     | pilihan                             | enum 11.2; default `Tidak ada gangguan`                                                       |
| `Keterangan dampak`                | teks pendek                         | opsional (≤ 140 karakter; tampil di portal publik)                                            |
| `Status izin`                      | tampil saja                         | default `Dalam pengajuan`; hanya Admin yang mengubahnya (di 7.8)                              |

**Peta `Tentukan koridor pekerjaan`:** klik peta menambah titik → garis koridor; tombol `Hapus titik terakhir` dan `Ulangi`; menampilkan panjang koridor (m); minimal 1 titik (proyek titik), disarankan ≥ 2; maksimal 30 titik. Saat menggambar, kamera dibuat tegak lurus dari atas agar klik akurat, lalu kembali ke 3D.

Peta menampilkan koridor proyek lain yang belum selesai sebagai zona terpakai (hanya instansi, ruas jalan, tanggal, dan garisnya). Saat ruas jalan dipilih, peta mendekat ke zona di ruas itu dan menggambar pita 50 m, karena pada tampilan seluruh kota jarak 50 m terlalu kecil untuk diklik. Setelah disimpan, halaman langsung menuju hasil cek konflik.

**Tombol `Simpan & cek konflik`:**

1. Validasi form → simpan ke `projects`.
2. Jalankan detektor (Bagian 9) untuk proyek ini.
3. Hasil dalam ≤ 3 detik:
    - Ada konflik → panel/modal: "Ditemukan {N} potensi konflik" + daftar ringkas + `Lihat peringatan` → `/konflik/:id`. Panel juga menampilkan **saran tanggal aman** (9.8) dengan tombol `Pakai tanggal ini`. Notifikasi dikirim (Bagian 8.4).
    - Tidak ada → "Tidak ada konflik terdeteksi" + `Lihat proyek` → `/proyek/:id`.

**Mode edit:** form terisi; menyimpan memicu deteksi ulang; konflik yang tidak lagi ditemukan menjadi `Terselesaikan`.

**AC:** [P1] Menyimpan proyek yang menabrak seed membuat konflik baru muncul di `/konflik` (langkah 2–3 DoD). [P2] Edit tanggal yang menghilangkan irisan menandai konflik `Terselesaikan` dan metrik dashboard turun.

---

### 7.8 `/proyek/:id` — Detail Proyek, Validasi Izin, Update Progres

**Tujuan:** profil lengkap proyek, tempat Admin memvalidasi izin dan pemilik memperbarui progres. **Akses:** Admin dan pemilik. Pihak lawan dalam konflik mendapat **tampilan terbatas read-only** (dari _snapshot_ konflik, bukan membaca dokumen proyek). Lainnya → `/403`.

**Isi:** profil (nama, instansi, jenis, ruas, kelurahan, tanggal, PIC, dampak akses); pratinjau peta koridor (3D, tombol 2D); daftar konflik terkait (klik → `/konflik/:id`); indikator `Tampil di portal publik: Ya/Tidak` (+ tautan ke detail publik bila Ya).

**Kontrol Admin** (label: `Status izin (simulasi — sinkron dari sistem perizinan)`): `Dalam pengajuan` / `Berizin` / `Perlu revisi`. `Perlu revisi` mewajibkan catatan yang tampil ke pemilik. Memilih `Berizin` → buat `ringkasanWarga` (Gemini, sekali) dan proyek tampil ke warga. Pilihan ini diblokir sesuai aturan penerbitan izin (5.3). Mengubah menjadi bukan `Berizin` → proyek hilang dari halaman warga.

**Kontrol pemilik/Admin:** `Status pelaksanaan` (`Direncanakan` → `Sedang berjalan` → `Selesai`; mundur tidak diperbolehkan, kecuali Admin) dan **progres** 0–100% (slider/angka). Memilih `Selesai` mengisi progres 100. Perubahan progres/status/tanggal langsung terlihat di halaman warga bila `Berizin`. Tombol `Edit` → `/proyek/:id/edit`.

**AC:** [P2] Admin mengubah izin → proyek muncul/hilang di portal publik. [P2] Pemilik memperbarui progres → angka di portal publik ikut berubah. [P2] Non-pemilik yang bukan pihak konflik mendapat 403.

[P1] Proyek dengan konflik merah/ungu yang belum disepakati tidak bisa dijadikan `Berizin`, baik dari UI maupun permintaan langsung ke server (v2.2).

---

### 7.10 `/konflik` dan `/konflik/:konflikId` — Peringatan Dini Konflik & Linimasa

**Tujuan:** melihat dan memahami semua konflik. **Akses:** semua peran operasional; non-admin hanya konflik yang melibatkan instansinya.

**Varian per peran (v2.1):** bagian di bawah ini adalah **kerangka dan komponen bersama**. Tiap peran mendapat halaman yang berbeda penyajiannya (judul, KPI, modul khas, sudut pandang AI); lihat **7.10A**. Versi dasar ini dibangun lebih dulu (P1).

**Tata letak _split view_:** kiri daftar konflik, kanan detail konflik terpilih. Pada ponsel: daftar → detail (layar bertumpuk).

**Daftar:** judul `Peringatan dini konflik`; filter tingkat (`Tinggi/Sedang`), jenis, status; tiap item: badge tingkat, pasangan instansi, ruas, rentang irisan, status. Urut: tingkat lalu irisan terdekat.

**Detail (kartu `Detail konflik`):**

- Jenis dan tingkat (warna), Proyek A vs Proyek B (nama, instansi, jenis), ruas jalan, kelurahan, jarak koridor (m).
- `Irisan jadwal` (rentang tanggal + jumlah hari) atau `Jarak waktu` (hari) untuk jadwal berdekatan dan gali-tutup-gali.
- Kartu kontak koordinasi: nama dan kontak PIC pihak lawan (hanya pihak konflik dan Admin).
- Status konflik (Bagian 5.4).
- **`Peta potensi tumpang tindih`:** kedua koridor + **zona merah** (lingkaran radius 50 m di titik terdekat/irisan) untuk konflik merah; warna menyesuaikan jenis. 3D default, tombol 2D.
- **`Linimasa pekerjaan`:** Gantt sederhana per instansi (komponen kustom CSS/SVG, bukan pustaka berat). Batang tiap proyek; **segmen irisan disorot merah**; garis vertikal `Hari ini`; rentang sumbu = min(mulai) − 3 hari sampai max(selesai) + 3 hari.
- Tombol `Lihat rekomendasi koordinasi` → `/rekomendasi/:konflikId`.
- **Simulasi jadwal** (7.17) di atas peta dan linimasa.

**AC:** [P1] Konflik baru dari langkah 2 DoD langsung muncul di daftar, dengan zona merah di peta dan batang bertumpuk di Gantt. [P1] Non-admin tidak melihat konflik yang tidak melibatkan instansinya.

---

### 7.11 `/rekomendasi/:konflikId` — Rekomendasi Koordinasi AI & Tinjauan Instansi

**Tujuan:** menyajikan usulan Gemini dan memfasilitasi keputusan antarinstansi. **Akses:** pihak konflik dan Admin.

**Varian per peran (v2.1):** usulan inti Gemini (Opsi 1, Opsi 2, Pertimbangan) **identik** untuk semua peran. Yang berbeda per peran adalah blok **Sudut pandang {Peran}** dan modul pendampingnya; lihat **7.10A** dan **10.1A**.

**Isi:**

- Judul `Rekomendasi koordinasi`; `Konflik terpilih` (mis. `Dinas PU × PDAM • Jl. Aroepala`) + ringkasan 1 baris + tautan kembali ke `/konflik/:id`.
- Kotak **`Usulan asisten Gemini`** (keluaran nyata Gemini, Bagian 10.1), tiga bagian: `Opsi 1 — Koordinasi Dig Once` (penggabungan tahapan galian bila teknis memungkinkan), `Opsi 2 — Penyesuaian jadwal` (urutan kerja agar pemulihan jalan cukup sekali; tanggalnya berasal dari saran tanggal aman 9.8, dengan badge hasil validasi algoritma: `Jadwal usulan tidak menimbulkan konflik baru` atau `Jadwal usulan masih bentrok dengan …`), dan `Pertimbangan` (kesiapan izin, kebutuhan teknis, akses warga, ketersediaan tim). Badge `Disusun oleh Gemini • {waktu}`. Tombol `Buat ulang rekomendasi`.
- Panel **`Tinjauan instansi`:** satu baris per instansi pihak konflik dengan status `Menunggu konfirmasi` / `Sepakat` / `Minta penyesuaian`, alasan (bila ada), dan waktu.
- Catatan wajib di bagian bawah: **`Keputusan tetap pada manusia`** — "Rekomendasi tidak otomatis mengubah jadwal atau menerbitkan izin."

**Aksi dan semantik (MUST — mengganti spesifikasi lama):**

| Tombol                                       | Siapa                                                                              | Efek                                                                                                                                                                                                                                                                            |
| -------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`Ajukan koordinasi`**                      | Salah satu pihak konflik (atau Admin sebagai fasilitator)                          | Memilih opsi (1 atau 2) → konflik menjadi `Dalam koordinasi`; baris instansi pengaju = `Sepakat` (Admin: tidak mengubah baris mana pun); pihak lain = `Menunggu konfirmasi`; kirim notifikasi "Diajukan oleh {instansi}: Opsi {n}". Tidak aktif bila sudah ada pengajuan aktif. |
| **`Setujui usulan`**                         | Instansi pihak lain, pada barisnya sendiri                                         | Baris sendiri = `Sepakat`. Bila semua `Sepakat` → konflik `Disepakati`.                                                                                                                                                                                                         |
| **`Minta penyesuaian`**                      | Instansi pihak lain, pada barisnya sendiri                                         | Baris sendiri = `Minta penyesuaian`; **alasan wajib** (ini juga sarana tinjauan teknis Dinas PU); kirim notifikasi ke pengaju.                                                                                                                                                  |
| **`Terapkan jadwal yang disepakati`** (v2.2) | Pemilik proyek yang tanggalnya berubah, setelah konflik `Disepakati` dengan Opsi 2 | Menampilkan tanggal lama dan baru, lalu menyimpan tanggal baru setelah dikonfirmasi. Detektor berjalan lagi. Tidak pernah berjalan otomatis.                                                                                                                                    |

Setiap aksi menulis ke database (bukan hanya state UI). Setiap instansi hanya mengubah barisnya sendiri. Admin tidak bisa memberi `Sepakat` atas nama instansi lain.

Opsi 1 (gali sekali) tidak wajib mengubah tanggal: konflik tetap `Disepakati`, dan jadwal yang beririsan memang disengaja. Proyeknya boleh diberi `Berizin`, dan peta menampilkan `Disepakati`, bukan `Bentrok`.

**State:** pertama kali dibuka dan belum ada rekomendasi → otomatis memanggil Gemini dengan skeleton "Gemini sedang menyusun rekomendasi…" (timeout 20 detik); bila gagal → pesan jelas dan, bila ada, tampilkan hasil tersimpan sebelumnya berlabel waktu pembuatannya.

**AC:** [P1] Halaman menampilkan keluaran nyata Gemini (bukan teks statis). [P1] Klik `Ajukan koordinasi` mengubah status `Tinjauan instansi` dan status konflik di database (langkah 4 DoD). [P2] Berganti ke instansi lawan (role switcher) memunculkan tombol `Setujui usulan` / `Minta penyesuaian`; dua-duanya tercatat. [P2] Badge validasi algoritma muncul untuk Opsi 2.

---

### 7.10A — Varian Halaman Laporan per Peran (v2.1)

**Keputusan produk:** bagian **pelaporan** (peringatan dini konflik, linimasa, rekomendasi AI, tinjauan instansi) memiliki **halaman yang berbeda untuk setiap peran**: Admin Pemkot, Dinas PU, PDAM, PLN, dan ISP. Halaman lain (dashboard, daftar/form/detail proyek, portal publik) tetap **bersama**; hanya datanya yang difilter menurut peran.

**Cara mewujudkannya (MUST):**

- **URL tetap** `/konflik`, `/konflik/:konflikId`, `/rekomendasi/:konflikId`. Komponen halaman dipilih dari `role` pengguna di server (`ReportPageByRole`). Alasannya: tautan notifikasi dan tautan dari dashboard berlaku untuk semua peran, dan tidak ada alamat khusus peran yang bisa ditebak.
- **Kerangka bersama, isi berbeda.** Setiap varian merangkai blok yang sama (`KpiStrip`, `ConflictMap`, `ConflictList`, `GanttTimeline`, `ReviewPanel`, `RecommendationCore`) dengan konfigurasi berbeda: judul dan teks, 4 KPI, satu **modul khas**, fokus peta, aksi khas, dan blok **Sudut pandang** AI. Jangan menulis lima halaman dari nol.
- **Data tetap dibatasi RBAC (Bagian 3).** Varian hanya mengubah penyajian, tidak membuka data baru.
- **Fakta identik.** Jenis, tingkat, tanggal, jarak konflik, serta Opsi 1/Opsi 2/Pertimbangan dari Gemini **sama persis** di semua varian.
- **Semua KPI dan modul di bawah dihitung deterministik dari data** (bukan oleh Gemini).

#### 1) Admin Pemkot — "Laporan Koordinasi Kota"

- **KPI:** `Konflik aktif` (status ≠ Terselesaikan) • `Menunggu tanggapan` (status `Dalam koordinasi` dengan ≥ 1 instansi `Menunggu konfirmasi`) • `Belum diajukan` (status `Baru`) • `Terselesaikan 7 hari terakhir`.
- **Modul khas:** (a) **Matriks konflik antarinstansi**: jumlah konflik aktif per pasangan instansi (PU, PDAM, PLN, ISP); klik sel untuk menyaring daftar. (b) **Antrean tindakan Admin**: proyek `Dalam pengajuan` yang menunggu validasi izin (→ `/proyek/:id`); konflik macet (`Dalam koordinasi` tanpa perubahan ≥ `STALE_DAYS` = 3 hari); konflik Tinggi berstatus `Baru`.
- **Peta:** seluruh kota; filter kelurahan dan instansi.
- **Aksi khas:** `Ajukan koordinasi` sebagai fasilitator; buka proyek untuk validasi izin; `Lihat di portal publik` untuk proyek yang sudah berizin.
- **Sudut pandang AI:** _Pemkot sebagai fasilitator_: prioritas bagi kota, dampak ke warga dan lalu lintas, pertanyaan untuk tiap instansi. (P3) **Ringkasan eksekutif** kondisi koordinasi kota (± 5 kalimat) dari data agregat tanpa PIC.

#### 2) Dinas PU — "Laporan Teknis Jalan & Drainase"

- **KPI:** `Konflik melibatkan PU` • `Potensi gali-tutup-gali di ruas PU` (konflik ungu aktif yang melibatkan PU) • `Pengaspalan PU berjalan/direncanakan` (jenis `PENGASPALAN`, status `Direncanakan` atau `Sedang berjalan`) • `Menunggu tinjauan teknis PU` (konflik aktif yang melibatkan PU dan `tinjauanTeknis` masih kosong).
- **Modul khas: Jendela pengaspalan.** Untuk tiap proyek `PENGASPALAN` milik PU yang belum `Selesai` atau selesai ≤ 90 hari lalu, tampilkan galian ≤ 50 m beserta relasinya: `Sebelum pengaspalan (aman)` bila `endGalian < startPengaspalan`; `Bersamaan (konflik)` bila jadwal beririsan; `Setelah ≤ 90 hari (gali-tutup-gali)`; selain itu disembunyikan. Saran tindakan deterministik: bila ada relasi `Bersamaan` atau `Setelah ≤ 90 hari` → "Pertimbangkan menunda pengaspalan atau mengoordinasikan galian."
- **Peta:** pengaspalan dan drainase ditonjolkan; ruas yang masih dalam masa tunggu 90 hari diberi pita.
- **Aksi khas: Tinjauan teknis.** Pilihan `Mendukung` / `Mendukung dengan syarat` / `Keberatan` + catatan, disimpan di kolom `tinjauan_teknis` pada konflik. **Hanya Dinas PU yang bisa menulisnya** (ditegakkan policy Laravel). Terpisah dari status `Sepakat` / `Minta penyesuaian`.
- **Sudut pandang AI:** _pemilik ruas jalan_: urutan pemulihan jalan, jendela pengaspalan, kualitas permukaan.

#### 3) PDAM — "Laporan Jaringan Air"

- **KPI:** `Konflik melibatkan PDAM` • `Menunggu tanggapan PDAM` (status `Dalam koordinasi` dan baris PDAM `Menunggu konfirmasi`) • `Proyek PDAM sedang berjalan` • `Proyek PDAM menunggu izin` (status izin `Dalam pengajuan`).
- **Modul khas: Aktivitas pihak lain di sekitar proyek PDAM.** Zona terpakai ≤ 50 m dari tiap koridor PDAM (instansi, jenis, rentang tanggal, jarak), diurut dari yang terdekat. Hanya data zona terpakai, tanpa nama proyek dan PIC.
- **Peta:** koridor PDAM + zona pihak lain di sekitarnya.
- **Sudut pandang AI:** _jaringan pipa dan kontinuitas layanan_: urutan pemasangan pipa terhadap drainase dan pengaspalan, dampak ke layanan.
- **Daftar periksa kesiapan (P3, templat):** pemberitahuan ke pelanggan terdampak, rencana pengalihan pasokan sementara, rencana pemulihan permukaan jalan.

#### 4) PLN — "Laporan Jaringan Listrik"

- **KPI:** `Konflik melibatkan PLN` • `Menunggu tanggapan PLN` • `Proyek PLN sedang berjalan` • `Galian pihak lain berdekatan` (galian instansi lain ≤ 50 m dari proyek PLN berstatus `Sedang berjalan` dengan jadwal beririsan).
- **Modul khas: Pantauan keselamatan galian berdekatan.** Daftar galian pihak lain yang memenuhi KPI ke-4, dengan lencana `Perlu koordinasi keselamatan`.
- **Sudut pandang AI:** _jaringan kabel dan keselamatan kerja_.
- **Daftar periksa (P3, templat):** koordinasi keselamatan kerja, pemberitahuan gangguan terencana bila ada, rencana pemulihan permukaan jalan.

#### 5) ISP — "Laporan Jaringan Fiber Optik"

- **KPI:** `Konflik melibatkan ISP` • `Menunggu tanggapan ISP` • `Peluang menumpang galian` (galian non-ISP: `PIPA_AIR`, `KABEL_LISTRIK`, `DRAINASE`, yang `tanggalMulai` jatuh 0–30 hari ke depan dan berjarak ≤ 50 m dari koridor proyek ISP yang belum `Selesai`) • `Potensi gali-tutup-gali pada proyek ISP`.
- **Modul khas: Peluang menumpang galian.** Daftar galian pada KPI ke-3 (instansi, tanggal, jarak) + tombol `Sesuaikan jadwal proyek saya` → `/proyek/:id/edit`.
- **Sudut pandang AI:** _fiber optik dan peluang berbagi galian_, termasuk penggunaan saluran bersama bila secara teknis memungkinkan (sebagai pertimbangan, bukan keputusan).
- **Daftar periksa (P3, templat):** kesiapan izin, koordinasi jadwal dengan pelaksana galian, rencana pemulihan permukaan jalan.

#### Halaman `/rekomendasi/:konflikId` per peran

1. Konflik terpilih + **Usulan asisten Gemini inti** (identik untuk semua peran).
2. Blok **Sudut pandang {Peran}** (10.1A).
3. Modul peran: Admin → ringkasan status semua pihak + `Ajukan koordinasi (fasilitator)`; Dinas PU → panel **Tinjauan teknis**; PDAM/PLN/ISP → daftar periksa kesiapan (P3) + `Setujui usulan` / `Minta penyesuaian` pada barisnya.
4. `Tinjauan instansi` (hanya baris sendiri yang bisa diubah) + label **`Keputusan tetap pada manusia`**.

**Prioritas:** P1 = satu versi dasar (7.10 dan 7.11) yang cukup untuk DoD langkah 1–5. P2 = lima varian dengan KPI dan modul khas di atas. P2/P3 = blok sudut pandang Gemini. P3 = daftar periksa.

**AC (7.10A):**

- [P2] Dengan seed, Dinas PU, PDAM, dan ISP yang bergantian membuka `/konflik` melihat **tiga halaman yang berbeda** (judul, KPI, modul khas) dengan nilai KPI sesuai Bagian 13.
- [P2] Opsi 1/Opsi 2/Pertimbangan untuk konflik yang sama identik di semua peran.
- [P2] Dinas PU bisa menyimpan Tinjauan teknis; peran lain tidak melihat kontrolnya dan server menolak tulisan dari peran lain.
- [P2] Tidak ada data di luar RBAC yang terlihat pada varian mana pun.
- [P3] Blok sudut pandang AI dan daftar periksa berfungsi.

---

### 7.12 `/403`, `404`

Satu komponen: judul, penjelasan singkat ("Kamu tidak punya akses ke halaman ini" / "Halaman tidak ditemukan"), tombol kembali ke `/` (warga/tamu), `/dashboard` (pengguna operasional), atau `/superadmin` (Super Admin).

---

### 7.13 `/superadmin` — Ringkasan Super Admin (v2.1, P2)

**Tujuan:** memantau kesehatan akun dan akses sistem. **Akses:** hanya `SUPER_ADMIN`.

**Isi:** kartu `Total pengguna`, `Aktif`, `Nonaktif`, `Login 24 jam terakhir`, dan `Login gagal 24 jam terakhir` (P3). Panel `Perlu perhatian`: akun dengan peran dan instansi tidak konsisten; Super Admin aktif tinggal satu; login dari perangkat baru; login gagal berulang ≥ `FAILED_LOGIN_THRESHOLD` = 5 dalam 15 menit pada akun yang sama (P3). Pintasan ke tiga halaman Super Admin lain. Label `Mode demo • Data simulasi`.

Tidak menampilkan data proyek, konflik, PIC, atau rekomendasi (pemisahan tugas).

---

### 7.14 `/superadmin/pengguna` — Kelola Pengguna dan Peran (v2.1, P2)

**Tujuan:** menambah akun dan menetapkan **peran** siapa saja. **Akses:** hanya `SUPER_ADMIN`.

**Isi:** tabel pengguna (nama, email, peran, instansi, status `Aktif`/`Nonaktif`, login terakhir), pencarian, filter peran dan status.

**Aksi (semua divalidasi server dan dijaga policy `SUPER_ADMIN`):**

- **Tambah pengguna:** nama, email, peran, instansi (terisi otomatis menurut peran: `DINAS_PU`→`DINAS_PU`, `PDAM`→`PDAM`, `PLN`→`PLN`, `ISP`→`ISP`, `ADMIN_PEMKOT`→`PEMKOT`, `SUPER_ADMIN`→tanpa instansi), serta kata sandi awal sekali pakai atau tautan atur sandi.
- **Ubah peran/instansi:** dialog konfirmasi yang menyebut dampaknya ("Pengguna akan melihat halaman {peran baru} setelah login ulang"). Memperbarui `role`/`instansi` dan menghapus sesi pengguna itu agar peran baru berlaku. Dicatat di `role_audits`.
- **Nonaktifkan / Aktifkan:** akun nonaktif tidak bisa login dan sesinya dicabut.
- **Reset sandi:** kirim email reset. **Paksa keluar:** P3.

**Pagar pengaman (MUST):**

- Super Admin tidak bisa mengubah peran atau menonaktifkan **dirinya sendiri**.
- Sistem selalu menyisakan minimal **satu** Super Admin aktif.
- Satu instansi boleh punya banyak akun; kepemilikan proyek mengikuti `instansi`, bukan `uid`.
- Hanya Super Admin yang bisa membuat Super Admin lain.

**AC:** [P2] Mengubah akun PDAM menjadi ISP: setelah login ulang, pengguna itu melihat halaman laporan ISP dan tidak lagi melihat proyek PDAM; `role_audits` mencatat siapa, kapan, dan perubahan dari-ke. [P2] Mencoba menonaktifkan diri sendiri ditolak. [P2] Permintaan langsung untuk mengubah `role` dari akun selain Super Admin ditolak (403).

---

### 7.15 `/superadmin/peran` — Peran dan Hak Akses (v2.1, P2 baca saja)

**Tujuan:** melihat peran dan hak aksesnya secara ringkas. **Akses:** hanya `SUPER_ADMIN`.

**Isi:** daftar enam peran dengan deskripsi, jumlah pengguna aktif per peran, rute yang bisa diakses, matriks hak akses (sama dengan 3.1 dan 3.2), dan tautan `Lihat pengguna dengan peran ini` → `/superadmin/pengguna?peran=…`. "Mengatur peran" di MVP berarti **menetapkan peran ke pengguna** (7.14).

**Mengapa matriks hak akses tidak bisa diedit dari UI:** aturan akses ditegakkan di policy Laravel (kode). Matriks yang bisa diubah dari UI akan menyimpang dari kode dan menjadi celah keamanan.

---

### 7.16 `/superadmin/aktivitas-login` — Riwayat Login (v2.1, P2)

**Tujuan:** melihat siapa yang login, kapan, dan dari perangkat/lokasi mana. **Akses:** hanya `SUPER_ADMIN`.

**Tab `Riwayat login` (P2):** kolom waktu (WITA), pengguna, peran, metode (`Email` / `Mode Demo`), status (`Berhasil`; `Gagal` P3), perangkat (browser, OS, tipe), alamat IP **disamarkan** (mis. `114.122.xx.xx`), perkiraan lokasi (P3; tingkat kota; berlabel "perkiraan"), dan lencana `Perangkat baru` bila `ua_hash` belum pernah dipakai akun itu. Filter peran, status, pengguna, dan rentang waktu (hari ini / 7 hari / 30 hari). Urut terbaru, dengan paginasi.

**Tab `Sesi aktif` (P3):** daftar sesi dengan `lastSeenAt` (heartbeat) dan tombol `Paksa keluar` (menghapus sesi).

**Pencatatan:** server mencatat setiap login berhasil lewat event login Laravel: waktu, pengguna, peran, user-agent, dan IP dari permintaan; **client tidak pernah mengirim IP-nya sendiri**. Tombol Mode Demo dan role switcher ikut tercatat (`metode = MODE_DEMO`) sehingga halaman ini terisi saat demo.

**Privasi (MUST):** IP dan perangkat adalah data pribadi; disamarkan di UI, hanya Super Admin yang melihat, retensi 30 hari (hapus otomatis atau saat Reset data demo), dan tidak dikirim ke Gemini maupun ke peran lain.

**AC:** [P2] Login sebagai PDAM, lalu buka halaman ini sebagai Super Admin: entri baru muncul dalam ≤ 5 detik dengan peran, waktu, dan perangkat. [P2] Filter peran bekerja. [P3] Lencana `Perangkat baru` dan tab Sesi aktif berfungsi.

---

### 7.17 Simulasi Jadwal di Peta 3D (v2.2)

**Tujuan:** menjawab "kapan mulai, kapan selesai, dan apa yang terjadi kalau jadwalnya digeser?" secara visual. Ini komponen di `/dashboard` dan `/konflik`, bukan halaman baru. **Akses:** semua peran operasional.

**1. Putar waktu (P1).** Penggeser tanggal dengan tombol putar/jeda. Warna koridor mengikuti tanggal yang dipilih:

| Keadaan pada tanggal itu                                                             | Tampilan                       |
| ------------------------------------------------------------------------------------ | ------------------------------ |
| Belum mulai                                                                          | Biru, transparan               |
| Sedang berjalan                                                                      | Oranye                         |
| Bentrok (dua pekerjaan dalam konflik merah yang belum disepakati berjalan bersamaan) | Merah + zona 50 m              |
| Gali bersama (konflik merah yang sudah `Disepakati`)                                 | Hijau tua + label `Disepakati` |
| Selesai                                                                              | Abu                            |

Keterangan di samping peta: jumlah pekerjaan berjalan, jumlah bentrok, dan `Selesai dalam {n} hari` untuk koridor terpilih. Keadaan dihitung dari jadwal rencana, bukan prediksi progres.

**2. Coba jadwal lain (P2).** Pemilik menggeser tanggal **proyeknya sendiri** (Admin: semua proyek). Server menjalankan detektor tanpa menyimpan, lalu menampilkan konflik yang hilang atau muncul. Label `Simulasi, belum disimpan` selalu terlihat. Tombol: `Simpan jadwal ini`, `Pakai tanggal aman` (9.8), `Batalkan`.

**Batasan:** koridor instansi lain tetap tampil sebagai zona terpakai sesuai RBAC. Warga hanya melihat data publik dan tidak bisa mengubah jadwal. Dengan `prefers-reduced-motion`, putar otomatis dimatikan dan penggeser tetap berfungsi.

**AC:** [P1] Menggeser tanggal mengubah warna koridor tanpa memuat ulang halaman. [P2] Mencoba jadwal tidak mengubah database sebelum `Simpan`. [P2] Instansi tidak bisa mencoba atau menyimpan jadwal proyek instansi lain.

---

## 8. Komponen Global

### 8.1 Layout internal

Sidebar: `Ringkasan`, `Rencana proyek`, `Deteksi konflik`, `Rekomendasi AI`, `Portal publik` (membuka `/publik` di tab baru; bagi Admin berfungsi sebagai pratinjau). Header: breadcrumb, **lonceng notifikasi**, **role switcher** (mode demo), nama/peran pengguna. Di dasar sidebar: `Mode demo • Data simulasi`. Responsif untuk tablet; ponsel boleh _drawer_. Judul halaman `/konflik` dan `/rekomendasi` mengikuti varian peran (7.10A). **Sidebar Super Admin (v2.1):** `Ringkasan`, `Pengguna`, `Peran & akses`, `Aktivitas login`; tanpa menu operasional.

### 8.2 Role switcher (mode demo) — P2

Dropdown di header; server mengganti sesi ke akun demo peran lain, tetap di rute sekarang bila diizinkan, selain itu halaman awal peran (`/dashboard`, atau `/superadmin` untuk Super Admin). Daftar peran mencakup Super Admin, dan setiap pergantian tercatat sebagai login (`metode = MODE_DEMO`). Tujuannya agar satu orang bisa memerankan PDAM lalu Dinas PU saat demo.

### 8.3 Reset data demo — P2

Tombol tersembunyi untuk Admin (hanya `DEMO_MODE`): menghapus dan mengisi ulang seed dengan tanggal relatif terhadap hari ini, lalu menghitung ulang semua konflik.

### 8.4 Notifikasi in-app — P2 (menjawab inti filosofi _Sipakainge_)

Tabel `notifications` untuk instansi pengguna, diperiksa lewat polling 5 detik. Lonceng menampilkan jumlah belum dibaca; _toast_ muncul untuk notifikasi baru selama sesi. Jenis: konflik baru, koordinasi diajukan, instansi menyetujui, instansi minta penyesuaian, konflik terselesaikan, izin diubah. Klik → rute terkait. Tanpa email/WhatsApp.

**Aturan polling (v2.2):** hanya memuat data yang berubah (partial reload Inertia), berhenti saat tab tidak terlihat, dan tidak dipakai di landing.

### 8.5 Badge dan warna

| Konteks         | Nilai → warna                                                                               |
| --------------- | ------------------------------------------------------------------------------------------- |
| Tingkat konflik | Tinggi = merah, Sedang = kuning, Gali-tutup-gali = ungu                                     |
| Status izin     | Dalam pengajuan = abu, Berizin = hijau, Perlu revisi = oranye                               |
| Status publik   | Sedang berjalan = oranye, Segera dimulai = biru, Baru selesai = hijau                       |
| Dampak akses    | Tidak ada = abu, Penyempitan = kuning, Penutupan sebagian = oranye, Penutupan total = merah |

Warna tidak boleh menjadi satu-satunya pembeda; selalu sertakan teks atau ikon.

### 8.6 Label wajib

| Teks                                                     | Lokasi                                    |
| -------------------------------------------------------- | ----------------------------------------- |
| `Mode demo • Data simulasi`                              | Sidebar internal, `/login`                |
| `Data simulasi bukan informasi aktual`                   | Landing, seluruh `/publik`, detail publik |
| `Keputusan tetap pada manusia`                           | `/rekomendasi/:id`                        |
| `Disusun oleh Gemini • {waktu}`                          | Kotak usulan Gemini                       |
| `Status izin (simulasi — sinkron dari sistem perizinan)` | Kontrol izin di `/proyek/:id`             |

### 8.6.1 Status UI standar

Setiap halaman yang membaca data punya: _loading_ (skeleton), _kosong_, _galat + coba lagi_. Aksi tulis menampilkan _toast_ sukses/gagal dan menonaktifkan tombol saat berjalan.

### 8.7 Identitas visual (v2.2)

- **Warna aksen:** gradasi angka "1" pada logo 419 Tahun Kota Makassar, `#CCDC41` → `#1BAB65`.
- **Tombol utama dan tautan:** hijau tua `#0F7A45` dengan teks putih. Teks putih di atas `#1BAB65` kurang kontras untuk WCAG AA, jadi gradasi hanya dipakai untuk aksen dan dekorasi.
- **Font:** Satoshi untuk seluruh website, termasuk `/publik`, disimpan di server sendiri. Lisensi ITF FFL melarang file-nya disebarkan lewat repository, jadi file diunduh otomatis dari Fontshare saat `npm run dev`/`npm run build` (`scripts/ambil-font.mjs`).
- **Ukuran huruf setelah login:** banyak penggunanya berusia di atas 40 tahun. Isi utama 15–16 px, keterangan 14 px, judul bagian 20 px, dan tidak ada teks di bawah 13 px. Teks abu-abu di latar putih minimal berkontras 4,5:1.
- **Logo:** logo teks SIPAKAINGE dengan Satoshi dan aksen gradasi hijau.
- **Komponen:** shadcn/Radix dari starter kit, ditata dengan Tailwind. Gaya ramah seperti daisyUI: sudut membulat, warna jelas, bentuk sederhana. AffectUI dan paket daisyUI tidak dipasang.
- Hijau juga berarti `Berizin` dan `Baru selesai`; badge status selalu memakai ikon dan teks agar tidak tertukar dengan warna merek.

---

## 9. Aturan Bisnis dan Deteksi Konflik

### 9.1 Konstanta (`config/sipakainge.php`, jangan di-hardcode)

`DISTANCE_M = 50` • `NEAR_DAYS = 14` • `POST_PAVING_DAYS = 90` • `SOON_DAYS = 30` • `RECENT_DONE_DAYS = 14` • `TZ = "Asia/Makassar"` • `DEMO_TODAY` (opsional, menimpa "hari ini" untuk demo).

### 9.2 Tanggal

Simpan sebagai string `YYYY-MM-DD` (bukan Timestamp) dan bandingkan sebagai tanggal kalender. "Hari ini" dihitung di zona `Asia/Makassar` (WITA, UTC+8). Rentang tanggal bersifat **inklusif**.

### 9.3 Jarak koridor

Koridor = polyline berisi ≥ 1 titik (1 titik = proyek titik). Jarak dua koridor = jarak minimum segmen-ke-segmen dalam meter, dihitung setelah memproyeksikan lat/lng ke bidang lokal (equirectangular di sekitar titik pusat; memadai untuk skala kota). Jika segmen berpotong, jarak = 0. Implementasi sebagai kelas PHP murni tanpa ketergantungan peta atau database. Server adalah satu-satunya tempat detektor berjalan.

### 9.4 Tiga jenis konflik (diuji untuk setiap pasangan proyek berbeda)

Syarat dasar: jarak koridor ≤ `DISTANCE_M` (atau beririsan).

| #   | Jenis               | Tingkat         | Aturan                                                                                                                                                                                         |
| --- | ------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `LOKASI_JADWAL`     | Tinggi / merah  | Jarak ≤ 50 m **dan** `startA <= endB && startB <= endA`.                                                                                                                                       |
| 3   | `GALI_TUTUP_GALI`   | Tinggi / ungu   | Jarak ≤ 50 m; salah satu proyek berjenis `PENGASPALAN`, yang lain **galian**; `0 < startGalian − endPengaspalan <= 90` hari. Berlaku walau pengaspalan masih `Direncanakan`/`Sedang berjalan`. |
| 2   | `JADWAL_BERDEKATAN` | Sedang / kuning | Jarak ≤ 50 m; tidak beririsan; `gap = startYangLebihAkhir − endYangLebihAwal` dengan `1 <= gap <= 14` hari (dua arah).                                                                         |

**Prioritas bila satu pasangan memenuhi lebih dari satu jenis:** 1 > 3 > 2 (satu pasangan = satu konflik).

**Pengecualian:** proyek berstatus `Selesai` dikeluarkan dari jenis 1 dan 2. Proyek `Selesai` yang berjenis `PENGASPALAN` **tetap dipakai** untuk jenis 3. Pasangan dari instansi yang sama tetap dievaluasi (satu instansi dapat menggali dua kali), tetapi panel tinjauan hanya menampilkan satu baris.

**Galian** = `PIPA_AIR`, `KABEL_LISTRIK`, `FIBER_OPTIK`, `DRAINASE`, `LAINNYA`.

### 9.5 Kapan detektor berjalan

Pada penyimpanan atau perubahan proyek (koridor, tanggal, jenis, status pelaksanaan) dan saat seed/reset. Untuk proyek P: evaluasi P terhadap semua proyek lain → _upsert_ konflik yang ditemukan (mempertahankan status dan tinjauan yang sudah ada); konflik melibatkan P yang tidak lagi ditemukan → `Terselesaikan` (`resolvedAt`, alasan "Jadwal/koridor diubah"); konflik `Terselesaikan` yang muncul lagi → `Baru`. Perubahan _status izin_ tidak memengaruhi deteksi (semua proyek dihitung).

### 9.6 Konsekuensi lain

- Konflik baru/berubah → notifikasi ke semua instansi pihak konflik dan Admin.
- Admin melihat `Perlu verifikasi` = proyek `Dalam pengajuan`.
- (P3) Proyek yang `tanggalMulai` sudah lewat tetapi masih `Direncanakan` ditandai "Perlu update" untuk pemiliknya (internal saja).

### 9.7 Tes unit wajib untuk detektor (Pest)

1. Irisan satu hari (`endA == startB`) → merah.
2. `gap = 14` → kuning; `gap = 15` → tidak ada konflik.
3. Jarak 50 m → konflik; 51 m → tidak.
4. Dua polyline berpotongan (jarak 0) → konflik.
5. Koridor satu titik vs polyline.
6. Pengaspalan selesai lalu galian 90 hari kemudian → ungu; 91 hari → tidak.
7. Pasangan yang memenuhi jenis 1 dan 2 sekaligus → hanya `LOKASI_JADWAL`.
8. Proyek `Selesai` (bukan pengaspalan) tidak membuat konflik jenis 1/2.
9. ID konflik sama untuk (A,B) dan (B,A).
10. Konflik hilang setelah jadwal diubah → `Terselesaikan`.
11. (v2.2) Saran tanggal aman tidak pernah menghasilkan konflik merah atau ungu, dan tidak pernah sebelum hari ini.
12. (v2.2) `Berizin` ditolak saat ada konflik merah/ungu yang belum disepakati; diterima setelah `Disepakati`.

### 9.8 Saran tanggal aman (v2.2)

Untuk satu proyek, durasi dan koridor tetap. Mulai dari hari ini, algoritma menguji tanggal demi tanggal sampai 180 hari ke depan terhadap **semua** proyek lain, lalu menawarkan maksimal dua pilihan:

1. **Tercepat tanpa bentrok:** tidak ada konflik merah/ungu; kuning diperbolehkan dan diberi keterangan.
2. **Bebas semua konflik:** tidak ada konflik jenis apa pun.

Bila keduanya sama, tampilkan satu. Bila tidak ada, tampilkan "Belum ada tanggal aman dalam 180 hari". Proyek yang sudah `Sedang berjalan` tidak diberi saran; yang disarankan bergeser adalah pihak lain.

Contoh seed: proyek ISP di koridor A (`+8 → +18`) mendapat pilihan 1 = mulai **H+21** (berdekatan dengan S1 dan S2) dan pilihan 2 = mulai **H+35**.

---

## 10. Integrasi Gemini

### 10.1 Rekomendasi koordinasi (`/rekomendasi`)

- **Dipanggil dari server** (Laravel HTTP client) ke **SumoPod** `https://ai.sumopod.com/v1/chat/completions` (format kompatibel OpenAI), terautentikasi peran internal, dengan pembatasan laju per pengguna. Kunci hanya di `.env` server: `SECRET_SUMO_POD_API_KEY`.
- **Model:** isi lewat variabel `GEMINI_MODEL` dengan model Gemini yang tersedia di SumoPod. Saat dicek 18 Desember 2026 tersedia antara lain `gemini/gemini-3.8-flash` dan `gemini/gemini-3.5-flash-lite`. **Hanya model Gemini** yang dipakai agar label "Disusun oleh Gemini" tetap benar.
- **Masukan (hanya data terstruktur dari konflik):** jenis konflik, tingkat, tanggal hari ini; untuk tiap proyek: instansi, jenis pekerjaan, ruas jalan, tanggal mulai-selesai, status izin, status pelaksanaan, progres, dampak akses; jarak koridor (m), irisan hari atau gap hari; saran tanggal aman dari algoritma (9.8). **Dilarang:** nama/kontak PIC, email, UID.
- **System prompt (Bahasa Indonesia):** berperan sebagai asisten koordinasi infrastruktur kota; keluarkan **hanya JSON** sesuai skema; tidak menentukan ada/tidaknya konflik (itu sudah diberikan); tidak mengarang fakta atau instansi; tanggal usulan **hanya** boleh diambil dari saran tanggal aman yang diberikan, atau jadwal saat ini untuk pihak yang tidak bergeser (minimal satu pihak bergeser); tidak membuat keputusan final; gunakan bahasa lugas.
- **Skema keluaran (validasi di server; gunakan mode keluaran JSON bila tersedia, suhu rendah ±0.3):**

```json
{
    "ringkasan": "string, 1-2 kalimat",
    "opsi1": {
        "judul": "Koordinasi Dig Once",
        "uraian": "string",
        "langkah": ["string"],
        "syarat": ["string"]
    },
    "opsi2": {
        "judul": "Penyesuaian jadwal",
        "uraian": "string",
        "urutanKerja": [
            {
                "instansi": "PDAM",
                "mulai": "YYYY-MM-DD",
                "selesai": "YYYY-MM-DD",
                "catatan": "string"
            }
        ]
    },
    "pertimbangan": [
        {
            "aspek": "Kesiapan izin | Kebutuhan teknis | Akses warga | Ketersediaan tim",
            "catatan": "string"
        }
    ]
}
```

- **Setelah respons:** validasi skema; bila `opsi2.urutanKerja` berisi tanggal, tolak tanggal yang bukan dari saran 9.8, lalu jalankan detektor pada jadwal usulan (proyek lain tetap) → simpan `validasiAlgoritma: { konflikBaru: boolean, rincian: string[] }`.
- **Penyimpanan dan cache:** tabel `recommendations` berisi keluaran, `input_hash`, `model`, dan waktu. Rekomendasi dibuat ulang otomatis hanya bila `input_hash` berubah, atau lewat tombol `Buat ulang rekomendasi`.
- **Waktu tunggu (diperbarui 19 Desember 2026):** halaman tampil dulu, lalu hasil Gemini menyusul (Inertia deferred props). Panggilan memakai `reasoning_effort: low`. Bila dua instansi membuka konflik yang sama bersamaan, Gemini cukup dipanggil sekali.
- **Kegagalan:** timeout 20 detik, 1 kali coba ulang (juga bila jawabannya tidak lolos validasi), lalu jeda 30 detik sebelum dicoba lagi. Bila tetap gagal, tampilkan pesan jelas dan hasil tersimpan sebelumnya untuk pasangan proyek yang sama (berlabel waktu pembuatannya). Opsi 2 dari hasil cadangan tidak bisa diajukan karena tanggalnya mungkin sudah tidak aman. **Jangan** menyajikan teks tulisan tangan sebagai keluaran Gemini. Untuk antisipasi jaringan demo: **pra-hasilkan** rekomendasi nyata untuk konflik seed sebelum demo dan simpan sebagai cache (tetap berlabel `Disusun oleh Gemini • {waktu asli}`).

### 10.1A Sudut pandang per peran (v2.1, P2)

Opsi 1, Opsi 2, dan Pertimbangan (10.1) dibuat **sekali per konflik** dan identik untuk semua peran. Halaman tiap peran menambahkan blok **Sudut pandang {Peran}** yang dibuat Gemini secara _lazy_ (saat peran itu pertama kali membuka rekomendasi) dengan skema:

```json
{
    "sudutPandang": "DINAS_PU | PDAM | PLN | ISP | PEMKOT",
    "ringkasan": "string, 1-2 kalimat",
    "prioritas": ["string"],
    "risiko": ["string"],
    "langkahUntukPeran": ["string"],
    "pertanyaanUntukPihakLain": ["string"]
}
```

- **Masukan:** data konflik terstruktur + rekomendasi inti yang sudah ada + `peran`. Tanpa PIC.
- **Larangan:** skema **tidak memuat tanggal atau jadwal baru** dan isinya tidak boleh bertentangan dengan Opsi inti, sehingga tidak perlu validasi detektor. Gemini tidak boleh menyatakan fakta teknis spesifik yang tidak ada di masukan; semuanya disajikan sebagai **pertimbangan untuk dikonfirmasi tim teknis**.
- **Lensa per peran:** Pemkot = fasilitator kebijakan kota dan dampak ke warga; Dinas PU = pemilik ruas (urutan pemulihan, jendela pengaspalan); PDAM = jaringan pipa dan kontinuitas layanan; PLN = jaringan kabel dan keselamatan kerja; ISP = fiber optik dan peluang menumpang galian.
- **Cache:** tabel `recommendation_perspectives`, satu baris per rekomendasi dan peran. Biaya: 1 panggilan inti + maksimal 4 panggilan sudut pandang per konflik.
- **Kegagalan:** blok disembunyikan dengan pesan "Sudut pandang belum tersedia"; halaman tetap berfungsi penuh.
- (P3) **Ringkasan eksekutif Pemkot:** dari data agregat (jumlah konflik per jenis dan status), tanpa PIC; disimpan dan dibuat ulang hanya atas permintaan Admin.

---

### 10.2 Ringkasan bahasa awam untuk warga

- Dibuat **sekali** saat Admin mengubah izin ke `Berizin` (dan dibuat ulang bila jadwal/dampak berubah signifikan), disimpan di `projects.ringkasan_warga`. **Tidak** dibuat per kunjungan warga (hemat kuota, aman dari penyalahgunaan portal tanpa login).
- Masukan: hanya field yang sudah publik. Keluaran: ≤ 60 kata, bahasa awam, tanpa jargon, netral, memakai kata "estimasi" (tanpa janji pasti), menyebut dampak akses.
- **Fallback deterministik:** templat teks ("{Instansi} mengerjakan {jenis} di {ruas}, {kelurahan}, sekitar {mulai}–{selesai}. {Dampak}. Estimasi dapat berubah.") bila Gemini gagal.

---

## 11. Model Data

### 11.1 Tabel MySQL (v2.2)

Nama kolom memakai `snake_case`. Nama `camelCase` di bagian lain PRD merujuk ke kolom yang sama (`statusIzin` = `status_izin`).

| Tabel                         | Isi utama                                                                                                                                                                                                                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`                       | Kolom bawaan starter kit + `role`, `instansi`, `aktif`, `last_login_at`, `created_by`                                                                                                                                                                                                             |
| `kelurahan`                   | `kode`, `nama`, `kecamatan`, `lat`, `lng`, `batas` (GeoJSON)                                                                                                                                                                                                                                      |
| `projects`                    | `nama`, `instansi`, `jenis_pekerjaan`, `ruas_jalan`, `pic_nama`, `pic_kontak`, `tanggal_mulai`, `tanggal_selesai`, `koridor` (JSON `[[lng,lat],…]`), `status_izin`, `catatan_admin`, `status_pelaksanaan`, `progres`, `dampak_akses`, `dampak_keterangan`, `ringkasan_warga`, `created_by`, waktu |
| `kelurahan_project`           | Relasi proyek dan kelurahan terdampak                                                                                                                                                                                                                                                             |
| `conflicts`                   | `project_a_id`, `project_b_id` (unik berpasangan), `tipe`, `tingkat`, `jarak_m`, `irisan_mulai`, `irisan_selesai`, `gap_hari`, `status`, `opsi_dipilih`, `jadwal_disepakati` (JSON), `diajukan_oleh`, `tinjauan_teknis` (JSON), `detected_at`, `resolved_at`                                      |
| `conflict_reviews`            | `conflict_id`, `instansi`, `status`, `alasan`, `user_id`, waktu                                                                                                                                                                                                                                   |
| `recommendations`             | `conflict_id`, `keluaran` (JSON), `validasi_algoritma` (JSON), `input_hash`, `model`, waktu                                                                                                                                                                                                       |
| `recommendation_perspectives` | `recommendation_id`, `role`, `keluaran` (JSON)                                                                                                                                                                                                                                                    |
| `notifications`               | `to_instansi`, `tipe`, `conflict_id`, `project_id`, `pesan`, waktu                                                                                                                                                                                                                                |
| `notification_reads`          | `notification_id`, `user_id`, waktu                                                                                                                                                                                                                                                               |
| `login_events`                | `user_id`, `role`, `instansi`, `status`, `metode`, `ua` (JSON), `ua_hash`, `ip_masked`, waktu. Retensi 30 hari.                                                                                                                                                                                   |
| `role_audits`                 | `oleh`, `target`, `field`, `dari`, `ke`, waktu                                                                                                                                                                                                                                                    |

**Catatan penerapan (19 Desember 2026):**

- Kelurahan terdampak disimpan sebagai JSON `projects.kelurahan` (daftar nama). Tabel `kelurahan` dan `kelurahan_project` belum dibuat; daftar resminya ada di `App\Support\Kelurahan`.
- Tabel `notifications` bernama `agency_notifications`, karena `notifications` adalah nama bawaan Laravel.
- `conflicts` menyimpan `ringkasan_waktu`, `pusat`, `diajukan_pada`, dan `jadwal_diterapkan`, menggantikan `irisan_mulai`, `irisan_selesai`, dan `gap_hari`.
- Pengajuan `PERLU_REVISI` yang diperbaiki pemiliknya kembali ke `DALAM_PENGAJUAN`.
- Ringkasan warga (10.2) memakai templat deterministik; versi Gemini belum dibuat.

**Zona terpakai** bukan tabel: server mengirim proyek instansi lain lewat `OccupiedZoneResource` (instansi, jenis, ruas, tanggal, koridor) tanpa nama, PIC, dan status izin.

### 11.2 Enum

| Enum                                   | Nilai (kode → label)                                                                                                                                                                                               |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `instansi`                             | `PEMKOT` Admin Pemkot/Kominfo • `DINAS_PU` Dinas PU • `PDAM` • `PLN` • `ISP`                                                                                                                                       |
| `role` (v2.1)                          | `SUPER_ADMIN` • `ADMIN_PEMKOT` • `DINAS_PU` • `PDAM` • `PLN` • `ISP`                                                                                                                                               |
| `tinjauanTeknis.sikap` (v2.1)          | `MENDUKUNG` • `MENDUKUNG_DENGAN_SYARAT` • `KEBERATAN`                                                                                                                                                              |
| `login.status` / `login.metode` (v2.1) | `BERHASIL` • `GAGAL` / `EMAIL` • `MODE_DEMO`                                                                                                                                                                       |
| `jenisPekerjaan`                       | `PIPA_AIR` Pemasangan pipa air • `KABEL_LISTRIK` Kabel listrik • `FIBER_OPTIK` Fiber optik • `DRAINASE` Drainase • `PENGASPALAN` Pengaspalan/perbaikan jalan • `PAVING_TROTOAR` Paving/trotoar • `LAINNYA` Lainnya |
| `statusIzin`                           | `DALAM_PENGAJUAN` • `BERIZIN` • `PERLU_REVISI`                                                                                                                                                                     |
| `statusPelaksanaan`                    | `DIRENCANAKAN` • `SEDANG_BERJALAN` • `SELESAI`                                                                                                                                                                     |
| `dampakAkses`                          | `TIDAK_ADA` • `PENYEMPITAN_LAJUR` • `PENUTUPAN_SEBAGIAN` • `PENUTUPAN_TOTAL`                                                                                                                                       |
| `konflik.tipe`                         | `LOKASI_JADWAL` • `JADWAL_BERDEKATAN` • `GALI_TUTUP_GALI`                                                                                                                                                          |
| `konflik.status`                       | `BARU` • `DALAM_KOORDINASI` • `DISEPAKATI` • `TERSELESAIKAN`                                                                                                                                                       |
| `review.status`                        | `MENUNGGU` • `SEPAKAT` • `MINTA_PENYESUAIAN`                                                                                                                                                                       |

Saran jenis default per instansi (hanya sebagai nilai awal form): PDAM → `PIPA_AIR`, PLN → `KABEL_LISTRIK`, ISP → `FIBER_OPTIK`, Dinas PU → `DRAINASE`.

### 11.3 Keamanan dan hak akses (MUST, v2.2)

RBAC ditegakkan di server dengan **policy dan query scope Laravel**, bukan hanya di UI. Data yang tidak boleh dilihat tidak pernah dikirim sebagai props Inertia.

| Data                         | Baca                                             | Tulis                                                     |
| ---------------------------- | ------------------------------------------------ | --------------------------------------------------------- |
| Proyek publik                | Siapa saja, hanya field publik                   | Tidak ada                                                 |
| Detail proyek                | Admin; instansi pemilik                          | Admin; instansi pemilik. `status_izin` hanya Admin        |
| Zona terpakai                | Semua peran operasional                          | Tidak ada                                                 |
| Konflik                      | Admin; instansi pihak konflik                    | Detektor; baris tinjauan hanya oleh instansi bersangkutan |
| Tinjauan teknis              | Pihak konflik; Admin                             | Hanya `DINAS_PU`                                          |
| Notifikasi                   | Instansi penerima                                | Sistem                                                    |
| Pengguna, login, audit peran | Super Admin (profil sendiri untuk tiap pengguna) | Server, atas aksi Super Admin                             |
| Proyek, konflik, rekomendasi | **Tidak** untuk Super Admin                      | Tidak untuk Super Admin                                   |

**Aturan lain:** `SECRET_SUMO_POD_API_KEY` hanya di `.env`, tidak pernah memakai awalan `VITE_`, dan tidak masuk repo. Tombol Mode Demo dan role switcher ditolak server bila `DEMO_MODE=false`. Pendaftaran akun mandiri dimatikan. Login dan panggilan Gemini dibatasi lajunya.

---

## 12. Peta

**Teknologi (v2.2):** MapLibre GL untuk peta dasar dan bangunan 3D, deck.gl untuk koridor dan zona konflik. Keduanya open source. Gabungan ini sudah terbukti dan terpasang di `/dashboard` serta `/proyek/:id` (19 Desember 2026). Bangunan digambar dengan layer `fill-extrusion` MapLibre.

| Data                 | Sumber                                          | Cara pakai                                                                                                                                  |
| -------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Bangunan 3D          | Overture Maps, rilis 2026-12-16 (ODbL)          | Ubin di `public/peta/bangunan`, dibuat `scripts/buat-bangunan.py`. Sebagian besar tinggi adalah **perkiraan** dari jenis dan luas bangunan. |
| Batas kelurahan      | BIG, `BATASWILAYAH/BATAS_DESAKEL_AR`            | Diambil sekali, disimpan di database                                                                                                        |
| Nama dan garis jalan | OpenStreetMap                                   | Diambil sekali untuk koridor seed dan peta ilustrasi. Layanan jalan BIG kini memerlukan token.                                              |
| Peta dasar           | OpenFreeMap (gaya Positron, data OpenStreetMap) | Dimuat langsung, tanpa kunci                                                                                                                |

- **3D adalah default** di `/dashboard` dan `/proyek/:id`. `/publik` dan `/publik/proyek/:id` memakai peta yang sama. `/publik` dibuka dari atas dengan semua pekerjaan terlihat; bangunan 3D tampil setelah satu pekerjaan dipilih. `/konflik` belum memuat peta. Tombol `2D` memakai peta yang sama: kamera tegak lurus dan bangunan disembunyikan.
- **Hanya Makassar:** pergerakan kamera dan zoom dibatasi ke area kota agar data yang dimuat tetap sedikit.
- **Pindah otomatis ke 2D** bila ubin bangunan gagal dimuat. Bila peta dasar gagal atau WebGL bermasalah, tampilkan peta ilustrasi. Keduanya disertai pesan singkat, bukan galat.
- **Landing `/` tidak memuat peta.** Pustaka peta hanya dimuat di halaman yang memerlukannya.
- **Zona konflik:** lingkaran radius 50 m di titik terdekat kedua koridor, isi transparan sesuai warna jenis konfliknya.
- **Koordinat seed** mengikuti garis jalan OpenStreetMap, dan kelurahannya dicek dengan batas BIG, lalu diperiksa secara visual.
- **Atribusi wajib tampil:** Overture Maps (beserta keterangan tinggi perkiraan), OpenFreeMap, OpenMapTiles, dan OpenStreetMap.

---

## 13. Data Seed (delapan proyek simulasi)

Semua tanggal relatif terhadap "hari ini" (dihitung saat seed/reset dijalankan). Pilih koordinat nyata pada tiga-empat ruas jalan berbeda; koridor A di sekitar **Jl. Aroepala**. Tempatkan koridor di **minimal 3 kelurahan berbeda** dan tetapkan kelurahan terdampak sesuai peta (agent memverifikasi pemetaan kelurahan–ruas dari data wilayah resmi, tidak menebak). **Satu kelurahan sengaja tidak punya proyek berjalan** untuk menguji empty state di landing.

| ID  | Instansi | Jenis         | Koridor                   | Mulai → Selesai | Izin            | Pelaksanaan     | Progres | Dampak             | Peran dalam demo                                                      |
| --- | -------- | ------------- | ------------------------- | --------------- | --------------- | --------------- | ------- | ------------------ | --------------------------------------------------------------------- |
| S1  | PDAM     | PIPA_AIR      | **A** (Jl. Aroepala)      | −3 → +11        | Berizin         | Sedang berjalan | 35%     | Penyempitan lajur  | Jangkar konflik merah                                                 |
| S2  | DINAS_PU | DRAINASE      | **A** (≤ 50 m dari S1)    | +5 → +20        | Dalam pengajuan | Direncanakan    | 0%      | Penyempitan lajur  | **Merah** dengan S1 (irisan +5 s.d. +11)                              |
| S3  | PLN      | KABEL_LISTRIK | **B**                     | +2 → +12        | Berizin         | Direncanakan    | 0%      | Tidak ada          | Muncul sebagai "Segera dimulai"                                       |
| S4  | ISP      | FIBER_OPTIK   | **B** (≤ 50 m dari S3)    | +20 → +30       | Dalam pengajuan | Direncanakan    | 0%      | Tidak ada          | **Kuning** dengan S3 (gap 8 hari)                                     |
| S5  | DINAS_PU | PENGASPALAN   | **C**                     | −40 → −10       | Berizin         | Selesai         | 100%    | Tidak ada          | Tampil sebagai "Baru selesai" (selesai 10 hari lalu, masih ≤ 14 hari) |
| S6  | ISP      | FIBER_OPTIK   | **C** (≤ 50 m dari S5)    | +30 → +40       | Dalam pengajuan | Direncanakan    | 0%      | Tidak ada          | **Ungu** gali-tutup-gali (40 hari setelah aspal)                      |
| S7  | PDAM     | PIPA_AIR      | **D** (jauh dari lainnya) | +15 → +45       | Berizin         | Direncanakan    | 0%      | Tidak ada          | Aman                                                                  |
| S8  | PLN      | KABEL_LISTRIK | **E** (jauh)              | −10 → +5        | Berizin         | Sedang berjalan | 70%     | Penutupan sebagian | Aman; "sedang dikerjakan" di kelurahan lain                           |

**Hasil yang diharapkan dari seed (dipakai sebagai AC):**

- Konflik aktif: **3** (S1×S2 merah, S3×S4 kuning, S5×S6 ungu). Proyek unik terlibat: **6**.
- Dashboard Admin: `Total proyek 8`, `Sedang berjalan 2`, `Potensi konflik 3`, `Perlu koordinasi 6`.
- `Perlu verifikasi` (Admin): 3 proyek (S2, S4, S6).
- Portal publik/landing hanya menampilkan S1, S3, S5, S7, S8 (yang `Berizin`).
- Angka di mockup slide 7 (24/12/3/5) bersifat ilustrasi; tim boleh menambah proyek "aman" hingga 10 bila ingin angka lebih ramai, tanpa mengubah tiga konflik di atas.

**Skenario tambahan untuk demo langkah 2:** ISP menambah `FIBER_OPTIK` di koridor A, `+8 → +18`, → 2 konflik merah baru (dengan S1 dan S2). Metrik menjadi Total 9, Potensi konflik 5, Perlu koordinasi 7.

**Catatan konsistensi seed (v2.2):** S1 dan S5 sudah `Berizin` sebelum S2 dan S6 didaftarkan, jadi keduanya sah meski punya konflik aktif (aturan 4 di 5.3). S2 dan S6 tidak bisa dijadikan `Berizin` sebelum konfliknya disepakati.

**Akun demo:** satu akun per peran (**Super Admin**, Admin Pemkot, Dinas PU, PDAM, PLN, ISP) dengan `role` dan `instansi`. Tambahkan beberapa akun simulasi lain agar `/superadmin/pengguna` terlihat nyata (mis. 2 akun PDAM, 2 akun ISP, 1 akun `Nonaktif`; total ± 9 pengguna) dan ± 15 entri `login_events` simulasi untuk 7 hari terakhir dengan variasi peran dan perangkat (ditandai simulasi).

**KPI halaman laporan per peran dari seed (AC 7.10A)**, dengan semua konflik berstatus `Baru`:

| Peran        | KPI 1                       | KPI 2                            | KPI 3                                      | KPI 4                              |
| ------------ | --------------------------- | -------------------------------- | ------------------------------------------ | ---------------------------------- |
| Admin Pemkot | Konflik aktif **3**         | Menunggu tanggapan **0**         | Belum diajukan **3**                       | Terselesaikan 7 hari **0**         |
| Dinas PU     | Konflik melibatkan PU **2** | Gali-tutup-gali di ruas PU **1** | Pengaspalan PU berjalan/direncanakan **0** | Menunggu tinjauan teknis **2**     |
| PDAM         | Konflik **1**               | Menunggu tanggapan **0**         | Proyek berjalan **1**                      | Menunggu izin **0**                |
| PLN          | Konflik **1**               | Menunggu tanggapan **0**         | Proyek berjalan **1**                      | Galian pihak lain berdekatan **0** |
| ISP          | Konflik **2**               | Menunggu tanggapan **0**         | Peluang menumpang galian **1** (S3)        | Potensi gali-tutup-gali **1**      |

Setelah satu pihak menekan `Ajukan koordinasi` pada konflik S1×S2, `Menunggu tanggapan` bagi Admin menjadi 1 dan `Belum diajukan` menjadi 2.

---

## 14. Persyaratan Non-Fungsional

- **Bahasa:** UI seluruhnya Bahasa Indonesia; zona waktu WITA.
- **Responsif:** _mobile-first_; landing dan `/publik` diuji di 360 px; halaman internal nyaman di layar ≥ 1024 px dan layak di tablet.
- **Performa (target):** LCP ≤ 2,5 detik di 4G pada landing; pustaka peta hanya dimuat di halaman yang memerlukannya (_lazy_); deteksi konflik dan hasilnya ≤ 3 detik untuk puluhan proyek; hindari pustaka besar (Gantt, parallax, dll. dibuat ringan).
- **Aksesibilitas:** kontras WCAG AA; seluruh kontrol bisa dioperasikan keyboard; label ARIA pada combobox kelurahan; fokus terlihat; gambar dekoratif disembunyikan dari pembaca layar; informasi tidak hanya lewat warna.
- **Ketahanan demo:** semua panggilan jaringan (Gemini, peta dasar) punya _timeout_ dan pesan galat yang jelas; data seed dapat di-reset kapan saja.
- **Privasi:** PIC tidak dipublikasikan atau dikirim ke Gemini; lokasi pengguna tidak disimpan. Data login (IP, perangkat) disamarkan, hanya untuk Super Admin, retensi 30 hari, dan mengacu pada ketentuan pelindungan data pribadi yang berlaku.

---

## 15. Stack dan Struktur Kode (v2.2)

| Bagian                | Pilihan                                                                                       |
| --------------------- | --------------------------------------------------------------------------------------------- |
| Backend               | Laravel 13, Fortify, MySQL                                                                    |
| Frontend              | Inertia 3, React 19, TypeScript, Tailwind CSS 4, shadcn/Radix                                 |
| Peta                  | MapLibre GL, deck.gl, Overture Maps                                                           |
| AI                    | Gemini lewat SumoPod                                                                          |
| Kualitas kode         | Ultracite dengan Biome untuk TypeScript; Pint dan Larastan untuk PHP                          |
| Tes                   | Pest untuk aturan bisnis dan hak akses; `agent-browser` untuk uji alur di browser (Bagian 18) |
| Referensi dokumentasi | Context7                                                                                      |

```
app/Enums/                       # role, instansi, status, jenis konflik
app/Domain/Conflicts/            # detektor, jarak koridor, saran tanggal aman (PHP murni)
app/Actions/                     # simpan proyek, terbitkan izin, ajukan/setujui koordinasi
app/Services/Gemini/             # klien SumoPod, prompt, validasi keluaran
app/Policies/                    # hak akses
app/Http/Resources/              # PublicProject, OccupiedZone, Project, Conflict
config/sipakainge.php            # konstanta aturan (9.1)
database/seeders/                # kelurahan, akun demo, delapan proyek
resources/js/pages/              # halaman Inertia
resources/js/components/map/     # peta 3D/2D, simulasi jadwal
resources/js/components/reports/ # blok laporan per peran
tests/                           # Pest
docs/adr/                        # alasan keputusan teknis
GLOSSARY.md                      # istilah baku
```

**Deploy (dikerjakan terakhir):** shared hosting Hostinger lewat hPanel dengan akses SSH. Kode ditarik lewat SSH, aset dibangun di laptop (`npm run build`), lalu folder `public/build` diunggah. Aplikasi tidak boleh bergantung pada queue worker atau WebSocket; panggilan Gemini berjalan dalam permintaan biasa dengan timeout.

---

## 16. Prioritas dan Urutan Pengerjaan

0. **Prototipe peta 3D (P1, paling awal):** bangunan BIG + satu koridor Jl. Aroepala + tombol 2D. Hasilnya menentukan teknologi peta.
1. **Fondasi (P1):** konstanta, enum, migrasi, detektor + saran tanggal aman beserta tesnya, seeder kelurahan/akun/proyek, login, policy.
2. **Inti demo (P1):** `/login` Mode Demo → `/dashboard` → `/proyek/tambah` (**Simpan & cek konflik**) → `/konflik` → `/rekomendasi/:id` (Gemini nyata + **Ajukan koordinasi**) → **putar waktu di peta 3D** → **setujui usulan dan validasi izin dengan blokir konflik** → **`/publik` tab Peta** → **`/` versi dasar** (picker + hasil + penjelasan + footer, tanpa parallax).
3. **Pelengkap (P2):** `/proyek`, `/proyek/:id` (progres, QR), edit proyek, tab Proyek dan detail publik, notifikasi, role switcher, reset demo, coba jadwal lain, terapkan jadwal yang disepakati, validasi algoritma atas usulan Gemini, geolokasi.
4. **Terakhir (P3):** tab Info, 403/404, rapikan landing, "Perlu update", polesan visual.
5. **Deploy ke Hostinger**, setelah aplikasi berjalan di laptop. Sisakan waktu untuk menguji peta dan Gemini dari server sebelum code freeze 20 Desember.

**Tambahan v2.1:** setelah inti demo (P1) selesai, kerjakan **P2**: lima varian halaman laporan (7.10A, berbasis konfigurasi dari blok bersama) dan halaman Super Admin (pengguna, peran baca saja, riwayat login). **P3**: blok sudut pandang Gemini per peran, daftar periksa, sesi aktif/paksa keluar, pencatatan login gagal, perkiraan lokasi dari IP.

**Pembagian peran tim (acuan proposal 3H):** Hacker — detektor, Laravel, Gemini, peta 3D; Hipster — UI/UX, landing, peta; Hustler — seed data, naskah demo, validasi alur dan label.

---

## 17. Out of Scope (jangan dibangun)

- Integrasi API produksi ke Lontara+, Satu Data Kota Makassar, atau sistem perizinan Pemkot. (Kelurahan dan ruas hanya memakai data statis; Lontara+ hanya berupa tautan ke halaman aduan.)
- Alur perizinan legal penuh (unggah PDF, tanda tangan elektronik, retribusi PAD, skenario darurat). Status izin di MVP hanyalah simulasi.
- Panel admin versi penuh: editor aturan konflik dan audit log menyeluruh. (Sejak v2.1, **pengelolaan pengguna/peran dan riwayat login masuk lingkup** lewat `/superadmin`, versi minimal.)
- Editor matriks hak akses dari UI (hak akses ditegakkan di policy Laravel).
- Pembatasan login berdasarkan IP/lokasi (allowlist) dan geolokasi IP yang akurat.
- Dasbor analitik KPI 12 bulan, ekspor PDF/CSV.
- Aplikasi native; cukup web responsif.
- Penghapusan/pembatalan proyek (gunakan **Reset data demo**).
- Email/WhatsApp/SMS notifikasi.
- Akun atau pelaporan oleh warga di dalam SIPAKAINGE (pelaporan lewat Lontara+).
- Parallax atau animasi berat di halaman selain `/`.

---

## 18. Definition of Done — Uji End-to-End Live Demo

Aplikasi dianggap berhasil bila **sepuluh langkah** berikut berjalan tanpa error (urutan disesuaikan di v2.2 karena izin kini menunggu kesepakatan):

1. Membuka `/dashboard` sebagai Admin: metrik (8 / 2 / 3 / 6), **peta 3D**, dan peringatan dini muncul dari seed. Penggeser waktu mengubah warna koridor.
2. Masuk sebagai ISP → `/proyek/tambah` → koridor di koridor A, tanggal `+8 → +18`, kelurahan sesuai → **`Simpan & cek konflik`**.
3. Muncul dua peringatan baru di `/konflik` (dengan S1 dan S2): zona merah di peta, batang bertumpuk di Linimasa; metrik Admin menjadi 9 / 2 / 5 / 7; lonceng PDAM dan Dinas PU menampilkan notifikasi; saran tanggal aman tampil.
4. Membuka `/rekomendasi/:id` untuk kedua konflik: keluaran **nyata Gemini** tampil; klik **`Ajukan koordinasi`** (Opsi 1) → status berubah di database; label `Keputusan tetap pada manusia` terlihat.
5. Sebagai Admin, `Berizin` untuk proyek ISP **masih terkunci** dengan alasan yang jelas.
6. Ganti peran ke PDAM lalu Dinas PU: notifikasi terlihat, masing-masing `Setujui usulan` → kedua konflik `Disepakati`. `Minta penyesuaian` juga berfungsi dan tercatat.
7. Admin mengubah proyek ISP ke **`Berizin`**; buka `/publik` (ponsel): proyek muncul di peta, daftar, dan pencarian. Buka **`/`**: panel cek kelurahan tampil; memilih kelurahannya menampilkan proyek ISP di **"Segera dimulai"** dan S1 di **"Sedang dikerjakan"**; kelurahan tanpa proyek menampilkan empty state.
8. ISP mengubah jadwal ke tanggal "bebas semua konflik" (`+35 → +45`) → kedua konflik menjadi `Terselesaikan` dan metrik Admin menjadi 9 / 2 / 3 / 6 tanpa muat ulang. Izin tetap `Berizin`, tetapi proyek tidak lagi tampil ke warga karena mulainya lebih dari 30 hari lagi.
9. **Laporan per peran (P2):** Dinas PU, PDAM, dan ISP membuka `/konflik`: tiga halaman berbeda (judul, KPI, modul khas). Opsi 1/2 Gemini identik untuk konflik yang sama; Dinas PU dapat menyimpan Tinjauan teknis.
10. **Super Admin (P2):** `/superadmin/aktivitas-login` menampilkan login barusan; mengubah peran satu pengguna berlaku setelah login ulang dan tercatat di `role_audits`; Super Admin yang membuka `/dashboard` atau `/proyek` mendapat 403.

**Uji otomatis:** `npm run uji:demo` menjalankan langkah 1–10 dua kali dengan server dan database sementara, memakai Gemini asli, lalu mengulang rekomendasi dengan Gemini dimatikan. Tampilan peta dan ponsel tetap diperiksa manual.

**Uji cadangan:** blokir `/peta/bangunan` di browser dan pastikan langkah 1–8 tetap berjalan dengan peta 2D.

**Checklist keselamatan sebelum demo:** Gemini/SumoPod tidak menerima data PIC • kunci tidak ada di bundel client • proyek `Dalam pengajuan` tidak terlihat di `/` maupun `/publik` • non-admin tidak menerima detail proyek instansi lain • `prefers-reduced-motion` mematikan parallax dan putar otomatis • rekomendasi nyata sudah dipanaskan di cache • peran hanya bisa diubah Super Admin • Super Admin tidak bisa membaca proyek/konflik • IP pada riwayat login disamarkan • atribusi Overture Maps terlihat • `APP_DEBUG=false` di server.

---

## 19. Risiko dan Mitigasi

| Risiko                                                                  | Mitigasi                                                                                                          |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| MapLibre + deck.gl gagal menampilkan bangunan BIG                       | Prototipe paling awal; cadangan: ArcGIS Maps SDK (cek lisensinya) atau bangunan OpenStreetMap                     |
| Server BIG mati (terjadi 19 Desember 2026)                              | Selesai: bangunan kini dari server sendiri (`docs/adr/0003`); 2D tetap menjadi cadangan                           |
| Peta 3D berat di ponsel atau laptop demo                                | Kamera dibatasi ke Makassar, pindah otomatis ke 2D, uji di perangkat demo                                         |
| Gemini lambat/gagal saat demo                                           | Timeout, coba ulang, cache rekomendasi nyata yang sudah dipanaskan, label waktu pembuatan                         |
| Masalah hosting baru ketahuan di akhir                                  | Sisakan waktu deploy sebelum code freeze; siapkan demo dari laptop sebagai cadangan                               |
| SumoPod gangguan atau saldo habis                                       | Cek saldo sebelum demo; cache rekomendasi nyata                                                                   |
| Proposal menyebut Firebase dan Google Maps                              | Perbarui slide arsitektur; jelaskan alasannya (ADR 0001 dan 0002)                                                 |
| Animasi landing berat di ponsel kelas menengah                          | Gambar dunia lebih kecil di ponsel, hanya `transform`, bisa dimatikan; fungsi tidak bergantung pada animasi       |
| Koordinat seed melenceng dari jalan                                     | Tracing manual di peta; periksa visual sebelum demo                                                               |
| Juri membandingkan angka slide dengan demo                              | Sebut mockup sebagai ilustrasi; KPI sebagai target                                                                |
| Juri mempertanyakan peran Kominfo dalam izin                            | Label `Status izin (simulasi — sinkron dari sistem perizinan)`                                                    |
| Super Admin membutuhkan sisi server                                     | Ditangani Laravel (policy + tabel `users`)                                                                        |
| Lima varian halaman laporan memperlambat pengerjaan                     | Komposisi berbasis konfigurasi dari blok bersama; selesaikan versi dasar (P1) dulu, varian menyusul               |
| Data login adalah data pribadi                                          | IP disamarkan, retensi 30 hari, hanya Super Admin; jangan kirim ke Gemini                                         |
| Isi "sudut pandang" AI terdengar meyakinkan tetapi keliru secara teknis | Hanya sebagai pertimbangan untuk dikonfirmasi tim teknis; skema tanpa tanggal; fakta konflik tetap dari algoritma |

---

## 20. Pertanyaan Terbuka

**Sudah diputuskan di v2.2:** data kelurahan (poligon BIG), "Segera dimulai" (terbuka), branding (8.7), backend (Laravel), penyedia Gemini (SumoPod), logo (8.7), kesepakatan batal bila jadwal diubah sendiri dan masih bentrok (5.4), izin untuk gali bersama (7.11), perangkat demo (laptop tim dengan hotspot HP sebagai cadangan internet).

**Masih terbuka, dengan asumsi yang dipakai sampai ada keputusan lain:**

1. **Model Gemini:** `gemini/gemini-3.8-flash` untuk rekomendasi, `gemini/gemini-3.5-flash-lite` untuk ringkasan warga.
2. **Domain:** belum ditentukan; diputuskan saat deploy.
3. **Tautan "Petugas instansi" di footer landing:** dipertahankan kecil agar juri mudah ke `/login`.
4. **Arti "pelaporan":** `/konflik` dan `/rekomendasi`. Dashboard dan halaman lain tetap bersama.
5. **Arti "dimana saja login":** riwayat login, bukan pembatasan lokasi.
6. **Super Admin tanpa akses data proyek:** tetap berlaku.
7. **Estimasi hari gangguan jalan yang dihindari:** P3, hanya bila sempat, berlabel simulasi.

---

## 21. Glosarium

| Istilah                    | Arti                                                                                                      |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| **Sipakainge**             | Filosofi lokal "saling mengingatkan"                                                                      |
| **Dig once / gali sekali** | Menggabungkan atau mengurutkan pekerjaan lintas instansi agar jalan dibongkar dan dipulihkan sekali       |
| **Gali-tutup-gali**        | Jalan yang baru diaspal/diperbaiki dibongkar lagi oleh instansi lain                                      |
| **Koridor**                | Garis (polyline) lokasi pekerjaan di peta                                                                 |
| **Zona terpakai**          | Tampilan terbatas proyek instansi lain: lokasi, jenis, dan rentang tanggal, tanpa data sensitif           |
| **PIC**                    | Penanggung jawab proyek                                                                                   |
| **Konflik aktif**          | Konflik dengan status selain `Terselesaikan`                                                              |
| **OPD**                    | Organisasi Perangkat Daerah                                                                               |
| **Lontara+**               | Superapps layanan Pemkot Makassar (rujukan integrasi, bukan integrasi nyata di MVP)                       |
| **Super Admin**            | Peran pengelola akun, peran, dan keamanan akses; terpisah dari Admin Pemkot dan tidak membaca data proyek |
| **Varian laporan**         | Halaman `/konflik` dan `/rekomendasi` yang penyajiannya berbeda per peran dengan fakta yang sama          |
| **Sudut pandang (AI)**     | Blok tambahan dari Gemini yang menyoroti konflik dari lensa satu peran, tanpa mengubah rekomendasi inti   |
| **Tinjauan teknis**        | Catatan dan sikap Dinas PU atas konflik, terpisah dari status Sepakat/Minta penyesuaian                   |
| **Simulasi jadwal**        | Mencoba atau memutar jadwal di peta tanpa mengubah data                                                   |
| **Tanggal aman**           | Tanggal hasil hitungan algoritma yang tidak menimbulkan konflik merah atau ungu                           |
| **BIG**                    | Badan Informasi Geospasial, sumber batas kelurahan                                                        |
