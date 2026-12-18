# PRD — SIPAKAINGE

**Sistem Peringatan Dini & Koordinasi Cerdas Proyek Infrastruktur Kota Makassar**
Makassar Hackathon 2026 • Powered by Lontara+ x DevFest • Kategori E-Governance

| Item | Isi |
| --- | --- |
| Versi | 2.1 (pembaruan dari 2.0: halaman laporan per peran + Super Admin; menggantikan "Hackathon MVP Specification" sebelumnya) |
| Tanggal | 18 Desember 2026 |
| Fase | Fase 1 — MVP Hackathon (working prototype untuk live demo) |
| Pembaca utama | Agent AI / tim pengembang |
| Sumber | Proposal SIPAKAINGE (10 slide), spesifikasi MVP sebelumnya, dan keputusan produk terbaru (landing page warga berbasis kelurahan + parallax) |

---

## 0. Cara Membaca Dokumen Ini

- **MUST / WAJIB** = tidak boleh dilewati. **SHOULD** = sangat disarankan. **MAY** = opsional.
- **P1** = wajib agar live demo berjalan. **P2** = dikerjakan setelah P1. **P3** = terakhir, boleh minimal.
- Jika dokumen ini bertentangan dengan "Hackathon MVP Specification" sebelumnya, **dokumen ini yang berlaku**.
- Jangan membangun apa pun yang ada di **Bagian 17 (Out of Scope)**.
- Setiap halaman di Bagian 7 punya *Acceptance Criteria* (AC). Halaman dianggap selesai bila semua AC P1-nya lolos.

### Perubahan dari spesifikasi sebelumnya

| # | Perubahan | Alasan |
| --- | --- | --- |
| 1 | Landing `/` kini **khusus warga**: pilih **kelurahan** → muncul pekerjaan yang sedang dikerjakan → penjelasan singkat → footer. Tidak ada tombol "Masuk Portal Instansi" di hero. | Keputusan produk terbaru. |
| 2 | **Parallax scrolling hanya di `/`.** Halaman lain tanpa parallax. | Keputusan produk terbaru. |
| 3 | Data proyek mendapat dimensi wilayah: `kelurahanIds[]`. Form proyek punya field "Kelurahan terdampak". Portal publik bisa difilter per kelurahan. | Mendukung pemilihan kelurahan di landing. |
| 4 | 14 halaman diringkas menjadi **11 halaman** (edit memakai form yang sama dengan tambah; tab Proyek & Info menjadi tab di `/publik`). | Lebih cepat dibangun. |
| 5 | Aturan **gali-tutup-gali menjadi wajib** (sebelumnya opsional). | Ini judul masalah di proposal. |
| 6 | Ditambahkan: notifikasi in-app antarinstansi, role switcher mode demo, toggle 2D/3D, siklus hidup konflik, validasi balik hasil Gemini oleh algoritma. | Menutup celah proposal vs spesifikasi. |
| 7 | Seed: **PLN × ISP dijadikan "jadwal berdekatan" (kuning)** agar sama dengan mockup slide 7. Merah tetap Dinas PU × PDAM. | Konsistensi slide dan demo. |
| 8 | Semantik tombol "Ajukan koordinasi" didefinisikan ulang (lihat 7.11). | Spesifikasi lama ambigu. |
| 9 (v2.1) | Bagian **pelaporan** (peringatan dini konflik + linimasa + rekomendasi AI + tinjauan instansi) punya **halaman berbeda untuk tiap peran** (varian di `/konflik` dan `/rekomendasi/:id`; lihat 7.10A). Halaman lain tetap bersama. | Keputusan produk terbaru. |
| 10 (v2.1) | Peran baru **Super Admin** dengan 4 halaman: ringkasan, pengguna, peran & akses, aktivitas login (7.13–7.16). Dikeluarkan dari Out of Scope (versi minimal). | Keputusan produk terbaru. |
| 11 (v2.1) | Gemini: **satu rekomendasi inti per konflik** + blok "Sudut pandang {peran}" (10.1A). | Halaman berbeda tanpa rekomendasi yang saling bertentangan. |

---

## 1. Ringkasan Produk

**SIPAKAINGE** (dari filosofi Bugis-Makassar *Sipakainge* = saling mengingatkan) menggeser tata kelola proyek utilitas jalan dari **keluhan reaktif** menjadi **koordinasi preventif sebelum penggalian dimulai**.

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
- **Untuk hackathon:** *Definition of Done* di Bagian 18 lolos tanpa error pada perangkat demo.
- **KPI proposal (slide 9) adalah TARGET pasca-pilot, bukan hasil MVP.** Jangan ditampilkan sebagai capaian di UI. Target tersebut: penurunan 40–60% penggalian ulang, sinkronisasi ≥ 50% pekerjaan berdekatan, penurunan 25–35% hari penutupan lajur, 100% proyek berizin terpublikasi.

---

## 3. Pengguna dan Peran (RBAC)

| Peran (`role`) | Kunci `instansi` | Deskripsi | Masuk lewat |
| --- | --- | --- | --- |
| **Masyarakat** | — | Warga (komuter, pelaku UMKM). Baca saja. | `/` dan `/publik` (tanpa login) |
| **Admin Pemkot / Dinas Kominfo** | `PEMKOT` | Koordinator lintas instansi, validator status izin (simulasi) | `/login` |
| **Dinas PU** | `DINAS_PU` | Jalan & drainase; peninjau teknis | `/login` |
| **PDAM** | `PDAM` | Pipa air | `/login` |
| **PLN** | `PLN` | Kabel listrik | `/login` |
| **ISP** | `ISP` | Fiber optik | `/login` |
| **Super Admin** | — | Pengelola akun, peran, dan keamanan akses sistem (bukan operator koordinasi) | `/login` |

### 3.1 Matriks hak akses

| Kemampuan | Masyarakat | Admin | Dinas PU | PDAM / PLN / ISP |
| --- | --- | --- | --- | --- |
| Landing `/` | ✔ | ✘ (redirect ke `/dashboard`) | ✘ (redirect) | ✘ (redirect) |
| Portal publik `/publik` | ✔ | ✔ (pratinjau) | ✔ | ✔ |
| Lihat proyek `Berizin` di portal publik | ✔ | ✔ | ✔ | ✔ |
| Lihat detail semua proyek | ✘ | ✔ | hanya milik sendiri | hanya milik sendiri |
| Lihat proyek instansi lain | ✘ | ✔ (detail) | sebagai **zona terpakai** + rentang tanggal | sebagai **zona terpakai** + rentang tanggal |
| Tambah proyek | ✘ | ✔ (atas nama instansi mana pun) | ✔ (milik sendiri) | ✔ (milik sendiri) |
| Edit proyek | ✘ | ✔ semua | milik sendiri | milik sendiri |
| Ubah **status izin** | ✘ | ✔ | ✘ | ✘ |
| Ubah status pelaksanaan & progres | ✘ | ✔ | milik sendiri | milik sendiri |
| Lihat konflik | ✘ | semua | yang melibatkan Dinas PU | yang melibatkan instansinya |
| Ajukan koordinasi / Setujui / Minta penyesuaian | ✘ | Ajukan sebagai fasilitator saja | baris instansinya | baris instansinya |
| Lihat kontak PIC pihak lawan | ✘ | ✔ | hanya dalam konflik yang melibatkannya | hanya dalam konflik yang melibatkannya |

**Catatan:** warga **hanya** membaca data berstatus `Berizin`. Warga tidak pernah melihat konflik, rekomendasi Gemini, tinjauan instansi, atau kontak PIC.

### 3.2 Super Admin vs Admin Pemkot (v2.1)

Kode peran: `SUPER_ADMIN`, `ADMIN_PEMKOT`, `DINAS_PU`, `PDAM`, `PLN`, `ISP` (instansi Admin Pemkot = `PEMKOT`; Super Admin tidak punya instansi).

| Aspek | Admin Pemkot | Super Admin |
| --- | --- | --- |
| Fungsi | Koordinasi lintas instansi (operasional) | Administrasi sistem: akun, peran, keamanan akses |
| Validasi izin, ajukan koordinasi | ✔ | ✘ |
| Lihat detail proyek, konflik, PIC, rekomendasi Gemini | ✔ | ✘ |
| Kelola pengguna dan peran | ✘ | ✔ |
| Lihat aktivitas login | ✘ | ✔ |
| Halaman setelah login | `/dashboard` | `/superadmin` |

Alasan pemisahan: **pemisahan tugas** (*separation of duties*). Yang bisa mengatur siapa boleh melihat data tidak otomatis ikut membaca data itu.

---

## 4. Prinsip Produk dan Aturan Keras

1. **Algoritma mendeteksi, AI menalar.** Deteksi konflik (jarak koridor + irisan tanggal) **100% kode deterministik**. Gemini **tidak boleh** menentukan ada/tidaknya konflik. Gemini hanya menyusun narasi rekomendasi dan ringkasan bahasa awam.
2. **Manusia di atas sistem.** AI tidak mengubah jadwal dan tidak menerbitkan izin. Label **`Keputusan tetap pada manusia`** selalu tampil di `/rekomendasi`.
3. **AI mengusulkan, algoritma memverifikasi, manusia memutuskan.** Jadwal usulan Gemini harus dijalankan ulang melalui detektor sebelum ditampilkan sebagai "tidak menimbulkan konflik baru".
4. **Warga hanya melihat yang berizin.** Proyek `Dalam pengajuan` / `Perlu revisi` tidak pernah muncul di landing maupun portal publik.
5. **Data pribadi tidak dikirim ke Gemini** (nama/kontak PIC, email, UID).
6. **Kunci API Gemini tidak boleh ada di client.**
7. **Selalu berlabel simulasi:** `Mode demo • Data simulasi` (sidebar internal) dan `Data simulasi bukan informasi aktual` (landing & portal publik).
8. **Demo tidak boleh bergantung pada fitur rapuh.** Peta 2D adalah default; 3D hanya tambahan dengan fallback.
9. **Parallax hanya di `/`**, wajib menghormati `prefers-reduced-motion`, dan tidak boleh mengganggu fungsi pemilih kelurahan.
10. **Satu sumber rekomendasi, banyak sudut pandang (v2.1).** Halaman laporan tiap peran berbeda penyajiannya, tetapi fakta konflik dan Opsi 1/Opsi 2 Gemini **identik** untuk semua peran.
11. **Pemisahan tugas (v2.1).** Super Admin mengelola akun, peran, dan akses, tetapi tidak membaca atau mengoperasikan data proyek. Perubahan peran hanya lewat **server** (Admin SDK), tidak pernah langsung dari client.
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
 7. Pemilik proyek mengubah jadwal (Edit) ──► detektor jalan lagi
                                  └─► konflik hilang → TERSELESAIKAN, metrik dashboard turun
                                                          │
                                       Admin: ubah Status izin → Berizin
                                                          │
                                                          ▼
                                       Proyek + ringkasan Gemini terbit ke data publik ──► 8. Warga buka `/`,
                                                                                            pilih kelurahan,
                                                                                            lihat "sedang dikerjakan"
```

### 5.2 Skenario per aktor

**Warga (komuter / pelaku UMKM)**
1. Membuka `/` di ponsel → melihat hero parallax.
2. Mengetik atau memilih **kelurahan** → halaman menggulir ke bagian "Sedang dikerjakan di Kel. X".
3. Melihat kartu proyek: nama, ruas jalan, instansi, progres %, estimasi selesai, dampak akses.
4. Membuka detail (`/publik/proyek/:id`) atau "Lihat di peta" (`/publik?tab=peta&kel=…`).
5. Bila ada masalah di lokasi → tombol rujukan ke kanal aduan **Lontara+** (konsep integrasi).

**Penyedia utilitas (mis. PDAM)**
1. Login → `/dashboard` → `+ Rencana proyek`.
2. Mengisi form + menarik koridor di peta → **Simpan & cek konflik**.
3. Bila bentrok: panel hasil + notifikasi → `/konflik` → `/rekomendasi`.
4. **Ajukan koordinasi** → menunggu tanggapan instansi lain.
5. Setelah sepakat: **Edit** jadwal → konflik otomatis `Terselesaikan`.
6. Memperbarui status pelaksanaan dan progres saat proyek berjalan.

**Dinas PU** — menerima notifikasi konflik, memberi tinjauan teknis (alasan/catatan), **Setujui** atau **Minta penyesuaian**; juga melihat jadwal utilitas lain sebagai zona terpakai.

**Admin Pemkot** — memantau semua proyek dan konflik, **memvalidasi Status izin** (`Dalam pengajuan` → `Berizin` / `Perlu revisi`), memicu terbitnya proyek ke portal warga, dan mengajukan koordinasi sebagai fasilitator.

**Super Admin (v2.1)** — mengelola akun: menambah pengguna, menetapkan atau mengubah peran dan instansi, menonaktifkan akun, serta memantau riwayat login (siapa, kapan, dari perangkat apa). Tidak ikut berkoordinasi dan tidak melihat data proyek.

**Halaman laporan tiap peran berbeda (v2.1).** Saat membuka `/konflik` dan `/rekomendasi/:id`, Dinas PU melihat laporan teknis jalan dan drainase, PDAM laporan jaringan air, PLN laporan jaringan listrik, ISP laporan jaringan fiber optik, dan Admin Pemkot laporan koordinasi kota. Faktanya sama, sorotan dan modulnya berbeda (7.10A).

### 5.3 Siklus hidup proyek

| Dimensi | Nilai (urut) | Diubah oleh |
| --- | --- | --- |
| Status izin | `Dalam pengajuan` (default) → `Berizin` / `Perlu revisi` | **Admin** saja |
| Status pelaksanaan | `Direncanakan` → `Sedang berjalan` → `Selesai` | Pemilik / Admin |
| Progres fisik | 0–100 (integer) | Pemilik / Admin |

Proyek **tampil ke warga** bila `statusIzin = Berizin` **dan** tidak (`Selesai` lebih dari 14 hari lalu).

### 5.4 Siklus hidup konflik

| Status | Arti | Pemicu |
| --- | --- | --- |
| `Baru` | Terdeteksi, belum ada tindakan | Detektor menemukan pasangan proyek bentrok |
| `Dalam koordinasi` | Salah satu pihak sudah **Ajukan koordinasi** | Tombol Ajukan koordinasi |
| `Disepakati` | Semua instansi pihak konflik berstatus `Sepakat` | Persetujuan terakhir |
| `Terselesaikan` | Detektor tidak lagi menemukan konflik itu | Jadwal/koridor diubah, atau salah satu proyek `Selesai` |

Bila konflik muncul lagi setelah `Terselesaikan` (jadwal diubah kembali), status kembali ke `Baru`.

**ID konflik deterministik:** `${min(idA,idB)}__${max(idA,idB)}` (dua ID proyek diurutkan). Satu pasangan proyek = satu konflik (tidak ada duplikat).

### 5.5 Aliran data ke portal warga

`projects` (detail internal) → saat Admin mengubah izin ke `Berizin`, dan setiap kali pemilik memperbarui progres/status/tanggal → disalin ke `publicProjects` (data minimum tanpa PIC). Bila izin berubah menjadi bukan `Berizin`, dokumen publik dihapus. Landing dan `/publik` **hanya membaca `publicProjects`**.

---

## 6. Peta Situs dan Akses Rute

**15 halaman (dua di antaranya, `/konflik` dan `/rekomendasi`, punya lima varian per peran), 18 rute.**

| # | Rute | Halaman | Akses | Prioritas |
| --- | --- | --- | --- | --- |
| 1 | `/` | Landing Warga (pilih kelurahan, parallax) | Publik. Pengguna internal yang sedang login → redirect `/dashboard` | P1 (versi lengkap P2) |
| 2 | `/publik` (`?tab=peta\|proyek\|info&kel=…`) | Portal Publik 3 tab | Semua | P1 (Peta), P2 (Proyek), P3 (Info) |
| 3 | `/publik/proyek/:id` | Detail Pekerjaan Jalan | Semua | P2 |
| 4 | `/login` | Masuk + Mode Demo | Tamu | P1 |
| 5 | `/dashboard` | Ringkasan | Internal | P1 |
| 6 | `/proyek` | Daftar rencana proyek | Internal | P2 |
| 7 | `/proyek/tambah` | Tambah proyek | Internal | P1 |
| 8 | `/proyek/:id` | Detail, validasi izin, update progres | Admin & pemilik; pihak konflik (tampilan terbatas) | P2 |
| 9 | `/proyek/:id/edit` | Edit proyek (form yang sama dengan #7) | Admin & pemilik | P2 |
| 10 | `/konflik` dan `/konflik/:konflikId` | Laporan peringatan dini konflik, **varian per peran** (7.10A) | Peran operasional (terfilter) | P1 (versi dasar), P2 (varian) |
| 11 | `/rekomendasi/:konflikId` | Rekomendasi koordinasi AI & tinjauan instansi, **varian per peran** (7.10A) | Peran operasional (terfilter) | P1 (versi dasar), P2 (varian) |
| 12 | `/403` | Akses ditolak | Semua | P3 |
| 13 | `*` | 404 | Semua | P3 |
| 14 | `/rekomendasi` (tanpa ID) | Redirect ke konflik aktif teratas, atau tampilkan pemilih konflik | Peran operasional | P3 |
| 15 | `/superadmin` | Ringkasan Super Admin | Super Admin | P2 |
| 16 | `/superadmin/pengguna` | Kelola pengguna dan peran | Super Admin | P2 |
| 17 | `/superadmin/peran` | Peran dan matriks hak akses | Super Admin | P2 (baca saja) |
| 18 | `/superadmin/aktivitas-login` | Riwayat login (dan sesi aktif) | Super Admin | P2 (riwayat), P3 (sesi aktif) |

**Guard rute:** belum login ke rute internal → `/login?next=<rute>`. Peran tidak berhak → `/403`. ID tidak ada → 404.

**Aturan Super Admin (v2.1):** rute `/superadmin/*` hanya untuk `SUPER_ADMIN`. Sebaliknya, `SUPER_ADMIN` yang membuka rute operasional (`/dashboard`, `/proyek*`, `/konflik*`, `/rekomendasi*`) mendapat `/403`. Halaman awal setelah login: `SUPER_ADMIN` → `/superadmin`, peran lain → `/dashboard`.

**Rute `/konflik` dan `/rekomendasi` memakai satu URL untuk semua peran;** komponen halamannya dipilih dari `role` di token (lihat 7.10A).

---

## 7. Spesifikasi Halaman

Format tiap halaman: **Tujuan • Akses • Isi • Perilaku • State • AC**.

---

### 7.1 `/` — Landing Warga (parallax)

**Tujuan:** pintu masuk tunggal untuk warga. Dalam ≤ 10 detik warga tahu pekerjaan jalan apa yang sedang berjalan di kelurahannya.

**Akses:** publik. Pengguna internal yang sudah login dialihkan ke `/dashboard` (Super Admin ke `/superadmin`) sehingga landing benar-benar khusus warga. **Tidak ada** tombol/tautan login di top bar maupun hero. Satu tautan teks kecil "Petugas instansi" di footer menuju `/login` (lihat Pertanyaan Terbuka #2).

**Urutan bagian dari atas ke bawah**

| Bagian | Isi |
| --- | --- |
| A. Top bar | Logo + nama SIPAKAINGE (kiri); chip `Data simulasi` (kanan). Transparan di atas hero, menjadi solid + sticky setelah hero terlewati; saat kelurahan sudah dipilih, muncul chip `Kel. X ▾` untuk ganti cepat. |
| B. Hero parallax | Headline, subjudul, **pemilih kelurahan** (satu-satunya kontrol), tombol "Gunakan lokasi saya" (P2), petunjuk gulir. |
| C. Hasil "Sedang dikerjakan" | Muncul setelah kelurahan dipilih. |
| D. Penjelasan singkat | "Apa itu SIPAKAINGE?" |
| E. Footer | Label simulasi, rujukan Lontara+, identitas acara, tautan "Petugas instansi". |

**Teks siap pakai (boleh disesuaikan nadanya)**
- Headline: `Cek pekerjaan jalan di kelurahanmu.`
- Subjudul: `Pilih kelurahan untuk melihat galian dan perbaikan jalan yang sedang dikerjakan: siapa pelaksananya dan kapan selesai.`
- Placeholder pemilih: `Ketik nama kelurahan…`
- Label di bawah pemilih: `Data simulasi bukan informasi aktual`
- Prompt sebelum memilih: `Pilih kelurahan di atas untuk melihat pekerjaan jalan di sekitarmu.`
- Judul hasil: `Sedang dikerjakan di Kel. {Kelurahan}, Kec. {Kecamatan}`
- Hasil kosong: `Tidak ada pekerjaan jalan berizin yang sedang berjalan di Kel. {Kelurahan}.`
- Tautan di hasil kosong: `Lihat seluruh Makassar →` (ke `/publik`)

#### 7.1.1 Komponen `KelurahanPicker`

- **Data:** `src/data/kelurahan.json` (statis, dibundel; tidak dibaca dari Firestore): `{ id, nama, kecamatan, lat, lng }`. Sumber: Satu Data Kota Makassar / data wilayah resmi. Kota Makassar memiliki sekitar 15 kecamatan dan 153 kelurahan (**verifikasi jumlah dan kode wilayah dari sumber resmi**). **Semua** kelurahan harus bisa dipilih, termasuk yang tidak punya proyek (menghasilkan empty state).
- **ID:** pakai kode wilayah resmi bila tersedia; jika tidak, slug `kecamatan-kelurahan` (nama kelurahan bisa sama di kecamatan berbeda).
- **Bentuk:** combobox dengan pencarian (pola ARIA combobox). Opsi ditulis `Kelurahan — Kec. Kecamatan`. Pencarian tidak peka huruf besar/kecil dan abaikan tanda baca. Urutan hasil: awalan nama > mengandung nama > cocok kecamatan. Pada ponsel, memilih membuka *bottom sheet* layar penuh dengan daftar yang dikelompokkan per kecamatan.
- **Setelah memilih:** (1) simpan ke state, URL `?kel=<id>`, dan `localStorage` (`sipakainge.kel`, dibungkus try/catch); (2) ambil data; (3) gulir halus ke bagian C (instan bila reduced-motion); (4) umumkan lewat `aria-live`: "Menampilkan pekerjaan di Kel. X".
- **Saat dibuka kembali:** bila `?kel=` ada, pakai itu; bila tidak ada tapi `localStorage` ada, pakai itu.
- **"Gunakan lokasi saya" (P2):** `navigator.geolocation` → kelurahan dengan centroid terdekat (haversine) → pilih otomatis dan tampilkan "Terdeteksi: Kel. X (ubah)". Lokasi **tidak** dikirim ke server dan tidak disimpan. Bila izin ditolak, tampilkan pesan netral dan tetap bisa mengetik. Bila jarak ke centroid terdekat > 25 km → "Lokasimu di luar Kota Makassar".

#### 7.1.2 Bagian C — Hasil "Sedang dikerjakan"

- **Sumber data:** `publicProjects` dengan `kelurahanIds array-contains {kel}`. Tidak butuh login.
- **Utama:** proyek `statusPelaksanaan = Sedang berjalan`.
- **Sekunder (P2, lipat/collapsed):** "Segera dimulai" = `Direncanakan` dengan `tanggalMulai` ≤ 30 hari ke depan.
- **Urutan kartu:** keparahan dampak akses (penutupan total > sebagian > penyempitan > tidak ada), lalu `tanggalSelesai` terdekat.
- **Kartu proyek:** nama pekerjaan, ruas jalan, badge instansi, jenis pekerjaan, bar progres + `%`, `Estimasi selesai: {tanggal}`, badge dampak akses (warna sesuai keparahan), tautan "Detail" → `/publik/proyek/:id`.
- **Aksi bagian:** tombol `Lihat di peta` → `/publik?tab=peta&kel=<id>`.
- **Ringkasan atas daftar:** `{N} sedang berjalan • {M} segera dimulai` + stempel `Data simulasi`.
- **State:** *belum memilih* → prompt satu baris (bagian tetap ada di layout agar tidak melompat); *loading* → skeleton 2 kartu; *kosong* → teks hasil kosong + tampilkan "Segera dimulai" bila ada; *error* → "Gagal memuat data. Coba lagi" + tombol coba lagi.
- Muncul dengan animasi fade-up ≤ 300 ms (bagian dari reveal, bukan parallax).

#### 7.1.3 Bagian D — Penjelasan singkat (maks. ±120 kata)

Judul: `Apa itu SIPAKAINGE?`

Tiga blok pendek (ikon + 1–2 kalimat):
1. **Saling mengingatkan.** `Sipakainge berarti saling mengingatkan. Pemkot, Dinas PU, PDAM, PLN, dan penyedia internet saling diingatkan agar rencana galian tidak bertabrakan dan jalan tidak dibongkar berulang.`
2. **Untuk warga.** `Kamu bisa melihat di mana pekerjaan berlangsung, siapa pelaksananya, progresnya, dan perkiraan selesainya, tanpa perlu login.`
3. **Hanya yang berizin.** `Yang ditampilkan hanya pekerjaan berizin. Progres dan estimasi diperbarui oleh instansi pelaksana. Estimasi bisa berubah.`

Di bawahnya: tombol sekunder `Lapor masalah di Lontara+` (konsep integrasi; lihat 7.3) dan teks `Data simulasi bukan informasi aktual`.

Istilah teknis (mis. *dig once*) **dihindari** di landing; bila perlu pakai "gali sekali".

#### 7.1.4 Spesifikasi Parallax (hanya `/`)

**Prinsip:** parallax menambah rasa, bukan menghalangi fungsi. Teks dan pemilih kelurahan **tidak ikut bergerak** (lapisan UI, `k = 0`).

**Lapisan hero** (semua SVG orisinal buatan sendiri; **jangan menyalin ilustrasi dari slide proposal** karena hak ciptanya milik pihak lain). Palet acuan dari slide proposal (perkiraan): navy `#002060`, amber `#FBB03B`.

| Lapisan | Isi | Faktor `k` | Catatan |
| --- | --- | --- | --- |
| L0 | Langit gradasi navy → jingga senja, awan | 0.60 | Awan boleh drift horizontal pelan |
| L1 | Siluet kota Makassar generik (gedung, menara, layar perahu pinisi) | 0.45 | |
| L2 | Ruko dan pohon dekat | 0.30 | |
| L3 | Jalan + marka + alat berat (road roller / ekskavator) + cone | 0.15 | Alat berat boleh `translateX` mengikuti gulir ("masuk dari kiri") |
| L4 | Strip barikade/cone di depan | −0.10 (bergerak lebih cepat) | Dihilangkan pada layar sempit |
| UI | Headline + pemilih | 0 | `z-index` tertinggi |

**Rumus:** `translateY = scrollY × k` (px) untuk lapisan latar. Nilai `k` positif membuat lapisan tampak bergerak lebih lambat daripada konten.

**Implementasi (urutan preferensi):**
1. **CSS scroll-driven animations** (`animation-timeline: scroll(root)`) di dalam `@supports`.
2. **Fallback JS:** satu *passive scroll listener* + `requestAnimationFrame` yang menulis `--sy` (nilai `scrollY` yang dibatasi 0–tinggi hero) pada elemen hero; aktif hanya saat hero terlihat (IntersectionObserver).

```css
.hero-layer {
  transform: translate3d(0, calc(var(--sy, 0) * var(--k) * 1px), 0);
  will-change: transform; /* hanya pada ≤ 5 lapisan */
}
@media (prefers-reduced-motion: reduce) {
  .hero-layer { transform: none !important; animation: none !important; }
}
```

**Aturan performa dan keamanan UX (MUST):**
- Hanya animasikan `transform` dan `opacity`. Jangan menganimasikan `top/left/height`.
- **Jangan** memakai `background-attachment: fixed` (rusak di iOS) dan **jangan** membajak gulir (tanpa scroll-snap paksa, tanpa mengubah kecepatan gulir bawaan).
- Tinggi hero `100svh` (min 560 px). Pada ponsel: maksimal 3 lapisan bergerak, amplitudo lebih kecil.
- Total aset hero ≤ 400 KB; tiap lapisan SVG ≤ 100 KB. Lapisan dekoratif `aria-hidden="true"`.
- `prefers-reduced-motion: reduce` → semua lapisan statis, tanpa drift, tanpa translateX, scroll halus dimatikan.
- Target 60 fps pada ponsel Android kelas menengah; bila turun, kurangi lapisan, jangan menambah kerumitan.
- Bagian C dan D memakai *scroll-reveal* sederhana (fade + translateY 24 px, 400 ms, sekali per elemen, via IntersectionObserver). Parallax ringan tambahan di bagian D (mis. marka jalan bergeser) **boleh**, tetapi tidak wajib.
- Jangan memuat Google Maps di `/` (tidak ada peta di landing).

**Acceptance Criteria — `/`**
- [P1] Tanpa login, halaman terbuka dan menampilkan pemilih kelurahan di dalam hero.
- [P1] Mengetik potongan nama kelurahan menyaring daftar; memilih satu opsi menampilkan bagian C berisi proyek `Sedang berjalan` kelurahan itu dari data seed.
- [P1] Kelurahan tanpa proyek berjalan menampilkan empty state, bukan error.
- [P1] Proyek `Dalam pengajuan`/`Perlu revisi` tidak pernah tampil.
- [P1] Bagian D dan footer tampil di bawah hasil; label `Data simulasi bukan informasi aktual` terlihat.
- [P1] Parallax berjalan pada gulir; dengan `prefers-reduced-motion` semua lapisan statis.
- [P1] Pengguna internal yang login dan membuka `/` dialihkan ke `/dashboard`.
- [P2] URL `/?kel=<id>` langsung menampilkan hasil; pilihan terakhir diingat.
- [P2] Chip `Kel. X ▾` muncul di top bar sticky setelah hero.
- [P2] "Gunakan lokasi saya" berfungsi dan menangani penolakan izin.
- [P2] Pemilih bisa dioperasikan penuh dengan keyboard dan pembaca layar.

---

### 7.2 `/publik` — Portal Publik (3 tab)

**Tujuan:** penjelajah detail untuk warga: peta, katalog, dan informasi. **Akses:** semua. **Mobile-first** (target 360 px), tanpa login.

**Kerangka:** judul `Info pekerjaan jalan Makassar` • kolom `Cari ruas jalan atau lokasi...` • *chip* filter kelurahan (diambil dari `?kel=`; tanpa nilai = `Semua kelurahan`, dapat diubah dengan `KelurahanPicker` yang sama) • header kecil `Lontara+ / Konsep integrasi` • navigasi bawah 3 tab: `Peta`, `Proyek`, `Info`. Teks `Data simulasi bukan informasi aktual` selalu terlihat. Tanpa parallax.

**Aturan visibilitas data publik (MUST):** `statusIzin = Berizin` **dan** bukan (`Selesai` dengan `tanggalSelesai` lebih dari 14 hari lalu). Label status publik: `Sedang berjalan` (oranye), `Segera dimulai` (biru; `Direncanakan` dan mulai ≤ 30 hari), `Baru selesai` (hijau; `Selesai` ≤ 14 hari lalu). `Direncanakan` yang mulai > 30 hari ke depan tidak ditampilkan di peta dan tab Proyek.

**Tab Peta (P1)**
- Peta 2D (Google Maps) dengan koridor berwarna sesuai status publik; hanya proyek yang memenuhi aturan visibilitas.
- Pencarian: cocok pada ruas jalan, nama proyek, nama kelurahan, nama instansi (client-side, tanpa peka huruf besar/kecil).
- Banner `! Perhatikan gangguan akses jalan` tampil bila ada proyek `Sedang berjalan` dengan dampak akses ≠ `Tidak ada` dalam filter yang aktif.
- Memilih koridor/penanda → kartu ringkas di bawah peta: nama, ruas jalan, instansi, progres %, `Estimasi selesai`, tautan "Detail".
- Filter kelurahan: peta memusatkan diri ke centroid kelurahan terpilih.

**Tab Proyek (P2)** — katalog kartu (komponen kartu sama dengan landing) dengan filter *chip*: `Sedang berjalan`, `Segera dimulai`, `Baru selesai`; filter instansi sederhana; urutan seperti 7.1.2.

**Tab Info (P3)** — konten statis: legenda warna/status peta; FAQ singkat (lihat bawah); rujukan dan tautan ke kanal aduan Lontara+; `Data simulasi bukan informasi aktual`.

FAQ yang disarankan:
1. *Mengapa jalan sering digali berulang?* — Karena rencana tiap instansi sering tidak disinkronkan.
2. *Apa itu "gali sekali"?* — Pekerjaan beberapa instansi digabung/diurutkan agar jalan dibongkar dan dipulihkan sekali.
3. *Dari mana data ini?* — Dari rencana yang didaftarkan instansi pelaksana dan telah berizin (simulasi pada demo ini).
4. *Mengapa proyek di dekat saya tidak muncul?* — Hanya pekerjaan berizin yang ditampilkan.
5. *Bagaimana melaporkan masalah?* — Lewat fitur aduan Lontara+.

**AC**
- [P1] Hanya proyek `Berizin` yang tampil di peta; mengubah izin proyek ke `Berizin` di sisi admin membuatnya muncul di peta, daftar, dan hasil pencarian (langkah 5 DoD).
- [P1] Pencarian "Aroepala" menyaring ke proyek di ruas tersebut.
- [P1] Filter kelurahan dari landing terbawa ke `/publik`.
- [P2] Tab Proyek dan filter chip berfungsi.
- [P3] Tab Info tampil lengkap.

---

### 7.3 `/publik/proyek/:id` — Detail Pekerjaan Jalan

**Tujuan:** memberi warga semua yang perlu diketahui tentang satu pekerjaan, dalam bahasa awam. **Akses:** semua. ID yang tidak ada di `publicProjects` → 404.

**Isi:**
- Badge status publik; nama pekerjaan; ruas jalan + kelurahan.
- Instansi pelaksana; jenis pekerjaan (label awam).
- Jadwal `mulai – selesai`; bar progres `%`; **`Estimasi selesai`** (= `tanggalSelesai`) dengan catatan "Estimasi dapat berubah."
- **Dampak akses:** badge + keterangan singkat (mis. "Satu lajur ditutup, arus dialihkan").
- **Ringkasan bahasa awam** (`ringkasanWarga`, dibuat Gemini sekali saat izin disetujui; lihat Bagian 10.2).
- Peta mini 2D (statis/ringan) dengan koridor.
- Tombol: `Lihat di peta`, `Bagikan tautan` (Web Share API, fallback salin tautan), `Lapor masalah di Lontara+` (tautan konsep integrasi; bila memungkinkan menyertakan ruas/ID proyek sebagai parameter; tampilkan keterangan "Konsep integrasi, belum terhubung ke Lontara+ produksi").
- Tidak menampilkan PIC, konflik, atau data internal.

**AC:** [P2] Halaman bisa dibuka langsung dari tautan bersama; ringkasan awam tampil; proyek yang izinnya dicabut menampilkan 404.

---

### 7.4 `/login` — Masuk / Mode Demo

**Tujuan:** akses internal, dan pintasan cepat untuk demo. **Akses:** tamu.

**Isi:**
- Form email + kata sandi (Firebase Auth); pesan galat jelas (Bahasa Indonesia).
- **Mode Demo (P1):** enam tombol: `Admin Pemkot`, `Dinas PU`, `PDAM`, `PLN`, `ISP`, dan `Super Admin` (v2.1) — masuk sekali klik ke akun demo yang sudah dibuat (dengan *custom claims* `role` dan `instansi`). Tombol `Super Admin` hanya muncul saat `DEMO_MODE`.
- Label `Mode demo • Data simulasi`. Tautan "Kembali ke info jalan" → `/`.
- Mode Demo hanya aktif bila `VITE_DEMO_MODE=true`. Kredensial akun demo hanya untuk data simulasi dan **harus dinonaktifkan** pada penggunaan nyata.

**Perilaku:** setelah login → `next` bila ada, selain itu `/dashboard` (Super Admin: `/superadmin`). Setiap login berhasil (termasuk Mode Demo dan role switcher) **dicatat** ke `loginEvents` lewat fungsi server (lihat 7.16).

**AC:** [P1] Tombol pintas masuk ke halaman awal sesuai peran. [P1] Peran terbaca dari *custom claims*, bukan dari state UI. [P2] Setiap login tercatat di `/superadmin/aktivitas-login`.

---

### 7.5 `/dashboard` — Ringkasan Infrastruktur

**Tujuan:** gambaran lintas instansi dalam satu layar. **Akses:** semua peran internal; data menyesuaikan peran. Semua halaman internal memakai layout sidebar + header yang sama (lihat Bagian 8.1).

**Isi:**
1. Judul `Dashboard infrastruktur`, tombol `+ Rencana proyek` → `/proyek/tambah`.
2. **4 kartu metrik** (dihitung dari data, bukan hardcode, diperbarui realtime):

| Kartu | Definisi |
| --- | --- |
| `Total proyek` | Jumlah proyek yang boleh dilihat peran (Admin: semua; instansi: milik sendiri). |
| `Sedang berjalan` | Proyek dengan `statusPelaksanaan = Sedang berjalan` (cakupan sama). |
| `Potensi konflik` | Jumlah **konflik aktif** (status ≠ `Terselesaikan`; semua tingkat) yang boleh dilihat peran. |
| `Perlu koordinasi` | Jumlah **proyek unik** yang terlibat dalam konflik aktif (cakupan sama). |

3. **Peta proyek lintas instansi** (2D default): semua koridor dari `corridors`; warna: **merah** = konflik lokasi & jadwal, **kuning** = jadwal berdekatan, **ungu** = potensi gali-tutup-gali, **biru** = tanpa konflik, **abu** = selesai. Koridor instansi lain tampil sebagai zona terpakai (tanpa detail sensitif). Legenda tampil.
4. **Panel `Peringatan dini`** (maks. 5, urut: tingkat lalu irisan terdekat): jenis (`Konflik lokasi & jadwal`, `Jadwal berdekatan`, `Potensi gali-tutup-gali`), pasangan instansi + ruas, dan untuk Admin juga `Perlu verifikasi` (proyek `Dalam pengajuan` yang belum divalidasi). Klik → `/konflik/:id` (atau `/proyek/:id` untuk Perlu verifikasi).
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

**AC:** [P2] Non-admin tidak pernah menerima data detail proyek lain (cek di Network tab/Firestore rules). [P2] Filter dan pencarian bekerja kombinasi.

---

### 7.7 `/proyek/tambah` dan 7.9 `/proyek/:id/edit` — Form Proyek

**Tujuan:** memasukkan atau mengubah rencana proyek dan langsung memeriksa konflik. Satu komponen form dipakai untuk tambah dan edit. **Akses:** tambah: semua peran internal; edit: Admin & pemilik.

**Field `Informasi pekerjaan`:**

| Field | Tipe | Aturan |
| --- | --- | --- |
| `Nama proyek` | teks | wajib |
| `Instansi` | pilihan | terkunci ke instansi pengguna; Admin bebas memilih |
| `Jenis pekerjaan` | pilihan | enum di Bagian 11.2; wajib |
| `Ruas jalan` | teks + saran | wajib; saran dari daftar ruas master (dari seed) |
| `Kelurahan terdampak` | multi-pilih (Kecamatan → Kelurahan) | wajib ≥ 1; **disarankan otomatis** dari centroid terdekat ke titik koridor, dapat diubah |
| `Penanggung jawab` | nama + kontak | wajib; tidak dipublikasikan, tidak dikirim ke Gemini |
| `Tanggal mulai`, `Tanggal selesai` | tanggal | wajib; `selesai ≥ mulai` |
| `Dampak akses` | pilihan | enum 11.2; default `Tidak ada gangguan` |
| `Keterangan dampak` | teks pendek | opsional (≤ 140 karakter; tampil di portal publik) |
| `Status izin` | tampil saja | default `Dalam pengajuan`; hanya Admin yang mengubahnya (di 7.8) |

**Peta `Tentukan koridor pekerjaan`:** klik peta menambah titik → garis koridor; tombol `Hapus titik terakhir` dan `Ulangi`; menampilkan panjang koridor (m); minimal 1 titik (proyek titik), disarankan ≥ 2; maksimal 30 titik. Gambar manual berbasis klik (lihat Bagian 12 tentang Drawing Library).

**Tombol `Simpan & cek konflik`:**
1. Validasi form → simpan ke `projects`, sinkron ke `corridors` (dan `publicProjects` bila relevan).
2. Jalankan detektor (Bagian 9) untuk proyek ini.
3. Hasil dalam ≤ 3 detik:
   - Ada konflik → panel/modal: "Ditemukan {N} potensi konflik" + daftar ringkas + `Lihat peringatan` → `/konflik/:id`. Notifikasi dikirim (Bagian 8.4).
   - Tidak ada → "Tidak ada konflik terdeteksi" + `Lihat proyek` → `/proyek/:id`.

**Mode edit:** form terisi; menyimpan memicu deteksi ulang; konflik yang tidak lagi ditemukan menjadi `Terselesaikan`.

**AC:** [P1] Menyimpan proyek yang menabrak seed membuat konflik baru muncul di `/konflik` (langkah 2–3 DoD). [P2] Edit tanggal yang menghilangkan irisan menandai konflik `Terselesaikan` dan metrik dashboard turun.

---

### 7.8 `/proyek/:id` — Detail Proyek, Validasi Izin, Update Progres

**Tujuan:** profil lengkap proyek, tempat Admin memvalidasi izin dan pemilik memperbarui progres. **Akses:** Admin dan pemilik. Pihak lawan dalam konflik mendapat **tampilan terbatas read-only** (dari *snapshot* konflik, bukan membaca dokumen proyek). Lainnya → `/403`.

**Isi:** profil (nama, instansi, jenis, ruas, kelurahan, tanggal, PIC, dampak akses); pratinjau peta koridor (2D, toggle 3D opsional); daftar konflik terkait (klik → `/konflik/:id`); indikator `Tampil di portal publik: Ya/Tidak` (+ tautan ke detail publik bila Ya).

**Kontrol Admin** (label: `Status izin (simulasi — sinkron dari sistem perizinan)`): `Dalam pengajuan` / `Berizin` / `Perlu revisi`. `Perlu revisi` mewajibkan catatan yang tampil ke pemilik. Memilih `Berizin` → buat `ringkasanWarga` (Gemini, sekali) dan terbitkan ke `publicProjects`. Mengubah menjadi bukan `Berizin` → tarik dari `publicProjects`.

**Kontrol pemilik/Admin:** `Status pelaksanaan` (`Direncanakan` → `Sedang berjalan` → `Selesai`; mundur tidak diperbolehkan, kecuali Admin) dan **progres** 0–100% (slider/angka). Memilih `Selesai` mengisi progres 100. Perubahan progres/status/tanggal menyinkronkan `publicProjects` bila `Berizin`. Tombol `Edit` → `/proyek/:id/edit`.

**AC:** [P2] Admin mengubah izin → proyek muncul/hilang di portal publik. [P2] Pemilik memperbarui progres → angka di portal publik ikut berubah. [P2] Non-pemilik yang bukan pihak konflik mendapat 403.

---

### 7.10 `/konflik` dan `/konflik/:konflikId` — Peringatan Dini Konflik & Linimasa

**Tujuan:** melihat dan memahami semua konflik. **Akses:** semua peran operasional; non-admin hanya konflik yang melibatkan instansinya.

**Varian per peran (v2.1):** bagian di bawah ini adalah **kerangka dan komponen bersama**. Tiap peran mendapat halaman yang berbeda penyajiannya (judul, KPI, modul khas, sudut pandang AI); lihat **7.10A**. Versi dasar ini dibangun lebih dulu (P1).

**Tata letak *split view*:** kiri daftar konflik, kanan detail konflik terpilih. Pada ponsel: daftar → detail (layar bertumpuk).

**Daftar:** judul `Peringatan dini konflik`; filter tingkat (`Tinggi/Sedang`), jenis, status; tiap item: badge tingkat, pasangan instansi, ruas, rentang irisan, status. Urut: tingkat lalu irisan terdekat.

**Detail (kartu `Detail konflik`):**
- Jenis dan tingkat (warna), Proyek A vs Proyek B (nama, instansi, jenis), ruas jalan, kelurahan, jarak koridor (m).
- `Irisan jadwal` (rentang tanggal + jumlah hari) atau `Jarak waktu` (hari) untuk jadwal berdekatan dan gali-tutup-gali.
- Kartu kontak koordinasi: nama dan kontak PIC pihak lawan (hanya pihak konflik dan Admin).
- Status konflik (Bagian 5.4).
- **`Peta potensi tumpang tindih`:** kedua koridor + **zona merah** (lingkaran radius 50 m di titik terdekat/irisan) untuk konflik merah; warna menyesuaikan jenis. Toggle 2D/3D (2D default).
- **`Linimasa pekerjaan`:** Gantt sederhana per instansi (komponen kustom CSS/SVG, bukan pustaka berat). Batang tiap proyek; **segmen irisan disorot merah**; garis vertikal `Hari ini`; rentang sumbu = min(mulai) − 3 hari sampai max(selesai) + 3 hari.
- Tombol `Lihat rekomendasi koordinasi` → `/rekomendasi/:konflikId`.

**AC:** [P1] Konflik baru dari langkah 2 DoD langsung muncul di daftar, dengan zona merah di peta dan batang bertumpuk di Gantt. [P1] Non-admin tidak melihat konflik yang tidak melibatkan instansinya.

---

### 7.11 `/rekomendasi/:konflikId` — Rekomendasi Koordinasi AI & Tinjauan Instansi

**Tujuan:** menyajikan usulan Gemini dan memfasilitasi keputusan antarinstansi. **Akses:** pihak konflik dan Admin.

**Varian per peran (v2.1):** usulan inti Gemini (Opsi 1, Opsi 2, Pertimbangan) **identik** untuk semua peran. Yang berbeda per peran adalah blok **Sudut pandang {Peran}** dan modul pendampingnya; lihat **7.10A** dan **10.1A**.

**Isi:**
- Judul `Rekomendasi koordinasi`; `Konflik terpilih` (mis. `Dinas PU × PDAM • Jl. Aroepala`) + ringkasan 1 baris + tautan kembali ke `/konflik/:id`.
- Kotak **`Usulan asisten Gemini`** (keluaran nyata Gemini, Bagian 10.1), tiga bagian: `Opsi 1 — Koordinasi Dig Once` (penggabungan tahapan galian bila teknis memungkinkan), `Opsi 2 — Penyesuaian jadwal` (urutan kerja agar pemulihan jalan cukup sekali; bila memuat tanggal usulan, tampil badge hasil validasi algoritma: `Jadwal usulan tidak menimbulkan konflik baru` atau `Jadwal usulan masih bentrok dengan …`), dan `Pertimbangan` (kesiapan izin, kebutuhan teknis, akses warga, ketersediaan tim). Badge `Disusun oleh Gemini • {waktu}`. Tombol `Buat ulang rekomendasi`.
- Panel **`Tinjauan instansi`:** satu baris per instansi pihak konflik dengan status `Menunggu konfirmasi` / `Sepakat` / `Minta penyesuaian`, alasan (bila ada), dan waktu.
- Catatan wajib di bagian bawah: **`Keputusan tetap pada manusia`** — "Rekomendasi tidak otomatis mengubah jadwal atau menerbitkan izin."

**Aksi dan semantik (MUST — mengganti spesifikasi lama):**

| Tombol | Siapa | Efek |
| --- | --- | --- |
| **`Ajukan koordinasi`** | Salah satu pihak konflik (atau Admin sebagai fasilitator) | Memilih opsi (1 atau 2) → konflik menjadi `Dalam koordinasi`; baris instansi pengaju = `Sepakat` (Admin: tidak mengubah baris mana pun); pihak lain = `Menunggu konfirmasi`; kirim notifikasi "Diajukan oleh {instansi}: Opsi {n}". Tidak aktif bila sudah ada pengajuan aktif. |
| **`Setujui usulan`** | Instansi pihak lain, pada barisnya sendiri | Baris sendiri = `Sepakat`. Bila semua `Sepakat` → konflik `Disepakati`. |
| **`Minta penyesuaian`** | Instansi pihak lain, pada barisnya sendiri | Baris sendiri = `Minta penyesuaian`; **alasan wajib** (ini juga sarana tinjauan teknis Dinas PU); kirim notifikasi ke pengaju. |

Setiap aksi menulis ke database (bukan hanya state UI). Setiap instansi hanya mengubah barisnya sendiri. Admin tidak bisa memberi `Sepakat` atas nama instansi lain.

**State:** pertama kali dibuka dan belum ada rekomendasi → otomatis memanggil Gemini dengan skeleton "Gemini sedang menyusun rekomendasi…" (timeout 20 detik); bila gagal → pesan jelas dan, bila ada, tampilkan hasil tersimpan sebelumnya berlabel waktu pembuatannya.

**AC:** [P1] Halaman menampilkan keluaran nyata Gemini (bukan teks statis). [P1] Klik `Ajukan koordinasi` mengubah status `Tinjauan instansi` dan status konflik di database (langkah 4 DoD). [P2] Berganti ke instansi lawan (role switcher) memunculkan tombol `Setujui usulan` / `Minta penyesuaian`; dua-duanya tercatat. [P2] Badge validasi algoritma muncul untuk Opsi 2.

---

### 7.10A — Varian Halaman Laporan per Peran (v2.1)

**Keputusan produk:** bagian **pelaporan** (peringatan dini konflik, linimasa, rekomendasi AI, tinjauan instansi) memiliki **halaman yang berbeda untuk setiap peran**: Admin Pemkot, Dinas PU, PDAM, PLN, dan ISP. Halaman lain (dashboard, daftar/form/detail proyek, portal publik) tetap **bersama**; hanya datanya yang difilter menurut peran.

**Cara mewujudkannya (MUST):**
- **URL tetap** `/konflik`, `/konflik/:konflikId`, `/rekomendasi/:konflikId`. Komponen halaman dipilih dari `role` di token (`ReportPageByRole`). Alasannya: tautan notifikasi dan tautan dari dashboard berlaku untuk semua peran, dan tidak ada alamat khusus peran yang bisa ditebak.
- **Kerangka bersama, isi berbeda.** Setiap varian merangkai blok yang sama (`KpiStrip`, `ConflictMap`, `ConflictList`, `GanttTimeline`, `ReviewPanel`, `RecommendationCore`) dengan konfigurasi berbeda: judul dan teks, 4 KPI, satu **modul khas**, fokus peta, aksi khas, dan blok **Sudut pandang** AI. Jangan menulis lima halaman dari nol.
- **Data tetap dibatasi RBAC (Bagian 3).** Varian hanya mengubah penyajian, tidak membuka data baru.
- **Fakta identik.** Jenis, tingkat, tanggal, jarak konflik, serta Opsi 1/Opsi 2/Pertimbangan dari Gemini **sama persis** di semua varian.
- **Semua KPI dan modul di bawah dihitung deterministik dari data** (bukan oleh Gemini).

#### 1) Admin Pemkot — "Laporan Koordinasi Kota"
- **KPI:** `Konflik aktif` (status ≠ Terselesaikan) • `Menunggu tanggapan` (status `Dalam koordinasi` dengan ≥ 1 instansi `Menunggu konfirmasi`) • `Belum diajukan` (status `Baru`) • `Terselesaikan 7 hari terakhir`.
- **Modul khas:** (a) **Matriks konflik antarinstansi**: jumlah konflik aktif per pasangan instansi (PU, PDAM, PLN, ISP); klik sel untuk menyaring daftar. (b) **Antrean tindakan Admin**: proyek `Dalam pengajuan` yang menunggu validasi izin (→ `/proyek/:id`); konflik macet (`Dalam koordinasi` tanpa perubahan ≥ `STALE_DAYS` = 3 hari); konflik Tinggi berstatus `Baru`.
- **Peta:** seluruh kota; filter kelurahan dan instansi.
- **Aksi khas:** `Ajukan koordinasi` sebagai fasilitator; buka proyek untuk validasi izin; `Lihat di portal publik` untuk proyek yang sudah berizin.
- **Sudut pandang AI:** *Pemkot sebagai fasilitator*: prioritas bagi kota, dampak ke warga dan lalu lintas, pertanyaan untuk tiap instansi. (P3) **Ringkasan eksekutif** kondisi koordinasi kota (± 5 kalimat) dari data agregat tanpa PIC.

#### 2) Dinas PU — "Laporan Teknis Jalan & Drainase"
- **KPI:** `Konflik melibatkan PU` • `Potensi gali-tutup-gali di ruas PU` (konflik ungu aktif yang melibatkan PU) • `Pengaspalan PU berjalan/direncanakan` (jenis `PENGASPALAN`, status `Direncanakan` atau `Sedang berjalan`) • `Menunggu tinjauan teknis PU` (konflik aktif yang melibatkan PU dan `tinjauanTeknis` masih kosong).
- **Modul khas: Jendela pengaspalan.** Untuk tiap proyek `PENGASPALAN` milik PU yang belum `Selesai` atau selesai ≤ 90 hari lalu, tampilkan galian ≤ 50 m beserta relasinya: `Sebelum pengaspalan (aman)` bila `endGalian < startPengaspalan`; `Bersamaan (konflik)` bila jadwal beririsan; `Setelah ≤ 90 hari (gali-tutup-gali)`; selain itu disembunyikan. Saran tindakan deterministik: bila ada relasi `Bersamaan` atau `Setelah ≤ 90 hari` → "Pertimbangkan menunda pengaspalan atau mengoordinasikan galian."
- **Peta:** pengaspalan dan drainase ditonjolkan; ruas yang masih dalam masa tunggu 90 hari diberi pita.
- **Aksi khas: Tinjauan teknis.** Pilihan `Mendukung` / `Mendukung dengan syarat` / `Keberatan` + catatan, disimpan di `conflicts/{id}.tinjauanTeknis`. **Hanya Dinas PU yang bisa menulisnya** (ditegakkan di rules). Terpisah dari status `Sepakat` / `Minta penyesuaian`.
- **Sudut pandang AI:** *pemilik ruas jalan*: urutan pemulihan jalan, jendela pengaspalan, kualitas permukaan.

#### 3) PDAM — "Laporan Jaringan Air"
- **KPI:** `Konflik melibatkan PDAM` • `Menunggu tanggapan PDAM` (status `Dalam koordinasi` dan baris PDAM `Menunggu konfirmasi`) • `Proyek PDAM sedang berjalan` • `Proyek PDAM menunggu izin` (status izin `Dalam pengajuan`).
- **Modul khas: Aktivitas pihak lain di sekitar proyek PDAM.** Zona terpakai ≤ 50 m dari tiap koridor PDAM (instansi, jenis, rentang tanggal, jarak), diurut dari yang terdekat. Hanya data zona terpakai, tanpa nama proyek dan PIC.
- **Peta:** koridor PDAM + zona pihak lain di sekitarnya.
- **Sudut pandang AI:** *jaringan pipa dan kontinuitas layanan*: urutan pemasangan pipa terhadap drainase dan pengaspalan, dampak ke layanan.
- **Daftar periksa kesiapan (P3, templat):** pemberitahuan ke pelanggan terdampak, rencana pengalihan pasokan sementara, rencana pemulihan permukaan jalan.

#### 4) PLN — "Laporan Jaringan Listrik"
- **KPI:** `Konflik melibatkan PLN` • `Menunggu tanggapan PLN` • `Proyek PLN sedang berjalan` • `Galian pihak lain berdekatan` (galian instansi lain ≤ 50 m dari proyek PLN berstatus `Sedang berjalan` dengan jadwal beririsan).
- **Modul khas: Pantauan keselamatan galian berdekatan.** Daftar galian pihak lain yang memenuhi KPI ke-4, dengan lencana `Perlu koordinasi keselamatan`.
- **Sudut pandang AI:** *jaringan kabel dan keselamatan kerja*.
- **Daftar periksa (P3, templat):** koordinasi keselamatan kerja, pemberitahuan gangguan terencana bila ada, rencana pemulihan permukaan jalan.

#### 5) ISP — "Laporan Jaringan Fiber Optik"
- **KPI:** `Konflik melibatkan ISP` • `Menunggu tanggapan ISP` • `Peluang menumpang galian` (galian non-ISP: `PIPA_AIR`, `KABEL_LISTRIK`, `DRAINASE`, yang `tanggalMulai` jatuh 0–30 hari ke depan dan berjarak ≤ 50 m dari koridor proyek ISP yang belum `Selesai`) • `Potensi gali-tutup-gali pada proyek ISP`.
- **Modul khas: Peluang menumpang galian.** Daftar galian pada KPI ke-3 (instansi, tanggal, jarak) + tombol `Sesuaikan jadwal proyek saya` → `/proyek/:id/edit`.
- **Sudut pandang AI:** *fiber optik dan peluang berbagi galian*, termasuk penggunaan saluran bersama bila secara teknis memungkinkan (sebagai pertimbangan, bukan keputusan).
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
- [P2] Dinas PU bisa menyimpan Tinjauan teknis; peran lain tidak melihat kontrolnya dan rules menolak tulisan dari peran lain.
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

**Aksi (semua lewat fungsi server dengan Admin SDK, bukan tulis langsung dari client):**
- **Tambah pengguna:** nama, email, peran, instansi (terisi otomatis menurut peran: `DINAS_PU`→`DINAS_PU`, `PDAM`→`PDAM`, `PLN`→`PLN`, `ISP`→`ISP`, `ADMIN_PEMKOT`→`PEMKOT`, `SUPER_ADMIN`→tanpa instansi), serta kata sandi awal sekali pakai atau tautan atur sandi.
- **Ubah peran/instansi:** dialog konfirmasi yang menyebut dampaknya ("Pengguna akan melihat halaman {peran baru} setelah login ulang"). Memperbarui *custom claims* dan mencabut token (`revokeRefreshTokens`) agar peran baru berlaku. Dicatat di `auditRole`.
- **Nonaktifkan / Aktifkan:** akun nonaktif tidak bisa login dan sesinya dicabut.
- **Reset sandi:** kirim email reset. **Paksa keluar:** P3.

**Pagar pengaman (MUST):**
- Super Admin tidak bisa mengubah peran atau menonaktifkan **dirinya sendiri**.
- Sistem selalu menyisakan minimal **satu** Super Admin aktif.
- Satu instansi boleh punya banyak akun; kepemilikan proyek mengikuti `instansi`, bukan `uid`.
- Hanya Super Admin yang bisa membuat Super Admin lain.

**AC:** [P2] Mengubah akun PDAM menjadi ISP: setelah login ulang, pengguna itu melihat halaman laporan ISP dan tidak lagi melihat proyek PDAM; `auditRole` mencatat siapa, kapan, dan perubahan dari-ke. [P2] Mencoba menonaktifkan diri sendiri ditolak. [P2] Pemanggilan langsung ke Firestore dari client untuk mengubah `role` ditolak rules.

---

### 7.15 `/superadmin/peran` — Peran dan Hak Akses (v2.1, P2 baca saja)

**Tujuan:** melihat peran dan hak aksesnya secara ringkas. **Akses:** hanya `SUPER_ADMIN`.

**Isi:** daftar enam peran dengan deskripsi, jumlah pengguna aktif per peran, rute yang bisa diakses, matriks hak akses (sama dengan 3.1 dan 3.2), dan tautan `Lihat pengguna dengan peran ini` → `/superadmin/pengguna?peran=…`. "Mengatur peran" di MVP berarti **menetapkan peran ke pengguna** (7.14).

**Mengapa matriks hak akses tidak bisa diedit dari UI:** aturan akses ditegakkan di Firestore Security Rules (kode). Matriks yang bisa diubah dari UI akan menyimpang dari rules dan menjadi celah keamanan. (P3, opsional: beberapa *flag kapabilitas* di `config/roles` yang dibaca rules lewat `get()`, hanya jika waktu tersisa.)

---

### 7.16 `/superadmin/aktivitas-login` — Riwayat Login (v2.1, P2)

**Tujuan:** melihat siapa yang login, kapan, dan dari perangkat/lokasi mana. **Akses:** hanya `SUPER_ADMIN`.

**Tab `Riwayat login` (P2):** kolom waktu (WITA), pengguna, peran, metode (`Email` / `Mode Demo`), status (`Berhasil`; `Gagal` P3), perangkat (browser, OS, tipe), alamat IP **disamarkan** (mis. `114.122.xx.xx`), perkiraan lokasi (P3; tingkat kota; berlabel "perkiraan"), dan lencana `Perangkat baru` bila `uaHash` belum pernah dipakai akun itu. Filter peran, status, pengguna, dan rentang waktu (hari ini / 7 hari / 30 hari). Urut terbaru, dengan paginasi.

**Tab `Sesi aktif` (P3):** daftar sesi dengan `lastSeenAt` (heartbeat) dan tombol `Paksa keluar` (mencabut token).

**Pencatatan:** setelah login berhasil, client memanggil fungsi server `logLogin`. Server merekam waktu, `uid`, peran, user-agent, dan IP dari header permintaan; **client tidak boleh mengirim IP-nya sendiri**. Tombol Mode Demo dan role switcher ikut tercatat (`metode = MODE_DEMO`) sehingga halaman ini terisi saat demo. Bila Cloud Functions tidak tersedia: fallback tingkat demo, yaitu client menulis `loginEvents` (waktu, `uid`, peran, user-agent) tanpa IP dengan label "tercatat dari browser".

**Privasi (MUST):** IP dan perangkat adalah data pribadi; disamarkan di UI, hanya Super Admin yang melihat, retensi 30 hari (hapus otomatis atau saat Reset data demo), dan tidak dikirim ke Gemini maupun ke peran lain.

**AC:** [P2] Login sebagai PDAM, lalu buka halaman ini sebagai Super Admin: entri baru muncul dalam ≤ 5 detik dengan peran, waktu, dan perangkat. [P2] Filter peran bekerja. [P3] Lencana `Perangkat baru` dan tab Sesi aktif berfungsi.

---

## 8. Komponen Global

### 8.1 Layout internal
Sidebar: `Ringkasan`, `Rencana proyek`, `Deteksi konflik`, `Rekomendasi AI`, `Portal publik` (membuka `/publik` di tab baru; bagi Admin berfungsi sebagai pratinjau). Header: breadcrumb, **lonceng notifikasi**, **role switcher** (mode demo), nama/peran pengguna. Di dasar sidebar: `Mode demo • Data simulasi`. Responsif untuk tablet; ponsel boleh *drawer*. Judul halaman `/konflik` dan `/rekomendasi` mengikuti varian peran (7.10A). **Sidebar Super Admin (v2.1):** `Ringkasan`, `Pengguna`, `Peran & akses`, `Aktivitas login`; tanpa menu operasional.

### 8.2 Role switcher (mode demo) — P2
Dropdown di header; keluar dari sesi lalu masuk ke akun demo peran lain, tetap di rute sekarang bila diizinkan, selain itu halaman awal peran (`/dashboard`, atau `/superadmin` untuk Super Admin). Daftar peran mencakup Super Admin, dan setiap pergantian tercatat sebagai login (`metode = MODE_DEMO`). Tujuannya agar satu orang bisa memerankan PDAM lalu Dinas PU saat demo.

### 8.3 Reset data demo — P2
Tombol tersembunyi untuk Admin (hanya `DEMO_MODE`): menghapus dan mengisi ulang seed dengan tanggal relatif terhadap hari ini, lalu menghitung ulang semua konflik.

### 8.4 Notifikasi in-app — P2 (menjawab inti filosofi *Sipakainge*)
Firestore `onSnapshot` pada `notifications` untuk instansi pengguna. Lonceng menampilkan jumlah belum dibaca; *toast* muncul untuk notifikasi baru selama sesi. Jenis: konflik baru, koordinasi diajukan, instansi menyetujui, instansi minta penyesuaian, konflik terselesaikan, izin diubah. Klik → rute terkait. Tanpa email/WhatsApp.

### 8.5 Badge dan warna

| Konteks | Nilai → warna |
| --- | --- |
| Tingkat konflik | Tinggi = merah, Sedang = kuning, Gali-tutup-gali = ungu |
| Status izin | Dalam pengajuan = abu, Berizin = hijau, Perlu revisi = oranye |
| Status publik | Sedang berjalan = oranye, Segera dimulai = biru, Baru selesai = hijau |
| Dampak akses | Tidak ada = abu, Penyempitan = kuning, Penutupan sebagian = oranye, Penutupan total = merah |

Warna tidak boleh menjadi satu-satunya pembeda; selalu sertakan teks atau ikon.

### 8.6 Label wajib

| Teks | Lokasi |
| --- | --- |
| `Mode demo • Data simulasi` | Sidebar internal, `/login` |
| `Data simulasi bukan informasi aktual` | Landing, seluruh `/publik`, detail publik |
| `Keputusan tetap pada manusia` | `/rekomendasi/:id` |
| `Disusun oleh Gemini • {waktu}` | Kotak usulan Gemini |
| `Status izin (simulasi — sinkron dari sistem perizinan)` | Kontrol izin di `/proyek/:id` |

### 8.6.1 Status UI standar
Setiap halaman yang membaca data punya: *loading* (skeleton), *kosong*, *galat + coba lagi*. Aksi tulis menampilkan *toast* sukses/gagal dan menonaktifkan tombol saat berjalan.

---

## 9. Aturan Bisnis dan Deteksi Konflik

### 9.1 Konstanta (`src/lib/config.ts`, jangan di-hardcode di komponen)
`DISTANCE_M = 50` • `NEAR_DAYS = 14` • `POST_PAVING_DAYS = 90` • `SOON_DAYS = 30` • `RECENT_DONE_DAYS = 14` • `TZ = "Asia/Makassar"` • `DEMO_TODAY` (opsional, menimpa "hari ini" untuk demo).

### 9.2 Tanggal
Simpan sebagai string `YYYY-MM-DD` (bukan Timestamp) dan bandingkan sebagai tanggal kalender. "Hari ini" dihitung di zona `Asia/Makassar` (WITA, UTC+8). Rentang tanggal bersifat **inklusif**.

### 9.3 Jarak koridor
Koridor = polyline berisi ≥ 1 titik (1 titik = proyek titik). Jarak dua koridor = jarak minimum segmen-ke-segmen dalam meter, dihitung setelah memproyeksikan lat/lng ke bidang lokal (equirectangular di sekitar titik pusat; memadai untuk skala kota). Jika segmen berpotong, jarak = 0. Implementasi sebagai fungsi murni tanpa ketergantungan peta.

### 9.4 Tiga jenis konflik (diuji untuk setiap pasangan proyek berbeda)

Syarat dasar: jarak koridor ≤ `DISTANCE_M` (atau beririsan).

| # | Jenis | Tingkat | Aturan |
| --- | --- | --- | --- |
| 1 | `LOKASI_JADWAL` | Tinggi / merah | Jarak ≤ 50 m **dan** `startA <= endB && startB <= endA`. |
| 3 | `GALI_TUTUP_GALI` | Tinggi / ungu | Jarak ≤ 50 m; salah satu proyek berjenis `PENGASPALAN`, yang lain **galian**; `0 < startGalian − endPengaspalan <= 90` hari. Berlaku walau pengaspalan masih `Direncanakan`/`Sedang berjalan`. |
| 2 | `JADWAL_BERDEKATAN` | Sedang / kuning | Jarak ≤ 50 m; tidak beririsan; `gap = startYangLebihAkhir − endYangLebihAwal` dengan `1 <= gap <= 14` hari (dua arah). |

**Prioritas bila satu pasangan memenuhi lebih dari satu jenis:** 1 > 3 > 2 (satu pasangan = satu konflik).

**Pengecualian:** proyek berstatus `Selesai` dikeluarkan dari jenis 1 dan 2. Proyek `Selesai` yang berjenis `PENGASPALAN` **tetap dipakai** untuk jenis 3. Pasangan dari instansi yang sama tetap dievaluasi (satu instansi dapat menggali dua kali), tetapi panel tinjauan hanya menampilkan satu baris.

**Galian** = `PIPA_AIR`, `KABEL_LISTRIK`, `FIBER_OPTIK`, `DRAINASE`, `LAINNYA`.

### 9.5 Kapan detektor berjalan
Pada penyimpanan atau perubahan proyek (koridor, tanggal, jenis, status pelaksanaan) dan saat seed/reset. Untuk proyek P: evaluasi P terhadap semua proyek lain → *upsert* konflik yang ditemukan (mempertahankan status dan tinjauan yang sudah ada); konflik melibatkan P yang tidak lagi ditemukan → `Terselesaikan` (`resolvedAt`, alasan "Jadwal/koridor diubah"); konflik `Terselesaikan` yang muncul lagi → `Baru`. Perubahan *status izin* tidak memengaruhi deteksi (semua proyek dihitung).

### 9.6 Konsekuensi lain
- Konflik baru/berubah → notifikasi ke semua instansi pihak konflik dan Admin.
- Admin melihat `Perlu verifikasi` = proyek `Dalam pengajuan`.
- (P3) Proyek yang `tanggalMulai` sudah lewat tetapi masih `Direncanakan` ditandai "Perlu update" untuk pemiliknya (internal saja).

### 9.7 Tes unit wajib untuk detektor (`detector.test.ts`)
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

---

## 10. Integrasi Gemini

### 10.1 Rekomendasi koordinasi (`/rekomendasi`)
- **Dipanggil dari server** (Cloud Function *callable* atau API route), terautentikasi peran internal, dengan pembatasan laju per pengguna. Kunci hanya di environment server.
- **Model:** isi lewat variabel `GEMINI_MODEL` dengan model Gemini yang tersedia (cek dokumentasi terbaru; jangan di-hardcode).
- **Masukan (hanya data terstruktur dari konflik):** jenis konflik, tingkat, tanggal hari ini; untuk tiap proyek: instansi, jenis pekerjaan, ruas jalan, tanggal mulai-selesai, status izin, status pelaksanaan, progres, dampak akses; jarak koridor (m), irisan hari atau gap hari. **Dilarang:** nama/kontak PIC, email, UID.
- **System prompt (Bahasa Indonesia):** berperan sebagai asisten koordinasi infrastruktur kota; keluarkan **hanya JSON** sesuai skema; tidak menentukan ada/tidaknya konflik (itu sudah diberikan); tidak mengarang fakta atau instansi; tanggal usulan tidak boleh sebelum hari ini; tidak membuat keputusan final; gunakan bahasa lugas.
- **Skema keluaran (validasi dengan zod/JSON schema; gunakan mode keluaran JSON bila tersedia, suhu rendah ±0.3):**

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
      { "instansi": "PDAM", "mulai": "YYYY-MM-DD", "selesai": "YYYY-MM-DD", "catatan": "string" }
    ]
  },
  "pertimbangan": [
    { "aspek": "Kesiapan izin | Kebutuhan teknis | Akses warga | Ketersediaan tim", "catatan": "string" }
  ]
}
```

- **Setelah respons:** validasi skema; bila `opsi2.urutanKerja` berisi tanggal, jalankan detektor pada jadwal usulan (proyek lain tetap) → simpan `validasiAlgoritma: { konflikBaru: boolean, rincian: string[] }`.
- **Penyimpanan dan cache:** `conflicts/{id}/recommendations/{recId}` berisi keluaran, `inputHash`, `model`, `createdAt`. Rekomendasi dibuat ulang otomatis hanya bila `inputHash` berubah, atau lewat tombol `Buat ulang rekomendasi`.
- **Kegagalan:** timeout 20 detik, 1 kali coba ulang. Bila tetap gagal, tampilkan pesan jelas dan hasil tersimpan sebelumnya (berlabel waktu pembuatannya). **Jangan** menyajikan teks tulisan tangan sebagai keluaran Gemini. Untuk antisipasi jaringan demo: **pra-hasilkan** rekomendasi nyata untuk konflik seed sebelum demo dan simpan sebagai cache (tetap berlabel `Disusun oleh Gemini • {waktu asli}`).

### 10.1A Sudut pandang per peran (v2.1, P2)

Opsi 1, Opsi 2, dan Pertimbangan (10.1) dibuat **sekali per konflik** dan identik untuk semua peran. Halaman tiap peran menambahkan blok **Sudut pandang {Peran}** yang dibuat Gemini secara *lazy* (saat peran itu pertama kali membuka rekomendasi) dengan skema:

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
- **Cache:** `conflicts/{id}/recommendations/{recId}/perspectives/{role}`, kunci `inputHash` rekomendasi inti. Biaya: 1 panggilan inti + maksimal 4 panggilan sudut pandang per konflik.
- **Kegagalan:** blok disembunyikan dengan pesan "Sudut pandang belum tersedia"; halaman tetap berfungsi penuh.
- (P3) **Ringkasan eksekutif Pemkot:** dari data agregat (jumlah konflik per jenis dan status), tanpa PIC; disimpan dan dibuat ulang hanya atas permintaan Admin.

---

### 10.2 Ringkasan bahasa awam untuk warga
- Dibuat **sekali** saat Admin mengubah izin ke `Berizin` (dan dibuat ulang bila jadwal/dampak berubah signifikan), disimpan di `publicProjects.ringkasanWarga`. **Tidak** dibuat per kunjungan warga (hemat kuota, aman dari penyalahgunaan portal tanpa login).
- Masukan: hanya field yang sudah publik. Keluaran: ≤ 60 kata, bahasa awam, tanpa jargon, netral, memakai kata "estimasi" (tanpa janji pasti), menyebut dampak akses.
- **Fallback deterministik:** templat teks ("{Instansi} mengerjakan {jenis} di {ruas}, {kelurahan}, sekitar {mulai}–{selesai}. {Dampak}. Estimasi dapat berubah.") bila Gemini gagal.

---

## 11. Model Data

### 11.1 Koleksi Firestore

| Koleksi | Isi utama |
| --- | --- |
| `users/{uid}` | `role`, `instansi`, `displayName`, `email`, `aktif`, `lastLoginAt`, `createdAt`, `createdBy` (plus *custom claims* `role`, `instansi`; sumber kebenaran peran = claims yang diubah server) |
| `projects/{id}` | `nama`, `instansi`, `jenisPekerjaan`, `ruasJalan`, `kelurahanIds[]`, `picNama`, `picKontak`, `tanggalMulai`, `tanggalSelesai`, `koridor[{lat,lng}]`, `statusIzin`, `catatanAdmin?`, `statusPelaksanaan`, `progres`, `dampakAkses`, `dampakKeterangan?`, `createdBy`, `createdAt`, `updatedAt` |
| `corridors/{projectId}` | `instansi`, `jenisPekerjaan`, `ruasJalan`, `kelurahanIds[]`, `tanggalMulai`, `tanggalSelesai`, `statusPelaksanaan`, `koridor[]` — **tanpa** nama, PIC, dan status izin. Dipakai detektor dan sebagai "zona terpakai". |
| `publicProjects/{projectId}` | Hanya bila `Berizin`: `nama`, `ruasJalan`, `kelurahanIds[]`, `instansi`, `jenisPekerjaanPublik`, `tanggalMulai`, `tanggalSelesai`, `progres`, `statusPelaksanaan`, `dampakAkses`, `dampakKeterangan?`, `koridor` (disederhanakan), `ringkasanWarga`, `updatedAt` |
| `conflicts/{pairId}` | `tipe`, `tingkat`, `projectAId`, `projectBId`, `snapshot` (nama, instansi, jenis, ruas, tanggal, **PIC** kedua proyek), `kelurahanIds[]`, `jarakM`, `irisanMulai?`, `irisanSelesai?`, `irisanHari?`, `gapHari?`, `status`, `opsiDipilih?`, `diajukanOleh?`, `reviews{instansi:{status,alasan,uid,at}}`, `detectedAt`, `resolvedAt?` |
| `conflicts/{id}/recommendations/{recId}` | Keluaran Gemini + `validasiAlgoritma`, `inputHash`, `model`, `createdAt`; subkoleksi `perspectives/{role}` (10.1A) |
| `notifications/{id}` | `toInstansi`, `tipe`, `conflictId?`, `projectId?`, `pesan`, `createdAt`, `readBy[]` |
| `conflicts/{pairId}` (tambahan v2.1) | `tinjauanTeknis?{sikap, catatan, oleh, at}` (hanya ditulis Dinas PU), `checklist?{instansi:[{item, selesai}]}` (P3) |
| `loginEvents/{id}` (v2.1) | `uid`, `role`, `instansi`, `at`, `status` (`BERHASIL`/`GAGAL`), `metode` (`EMAIL`/`MODE_DEMO`), `ua{browser,os,tipe}`, `uaHash`, `ipMasked`, `kotaPerkiraan?`. Retensi 30 hari. |
| `auditRole/{id}` (v2.1) | `oleh`, `target`, `field` (`role`/`instansi`/`aktif`), `dari`, `ke`, `at` |

Statis (bukan Firestore): `src/data/kelurahan.json`, daftar ruas master.

### 11.2 Enum

| Enum | Nilai (kode → label) |
| --- | --- |
| `instansi` | `PEMKOT` Admin Pemkot/Kominfo • `DINAS_PU` Dinas PU • `PDAM` • `PLN` • `ISP` |
| `role` (v2.1) | `SUPER_ADMIN` • `ADMIN_PEMKOT` • `DINAS_PU` • `PDAM` • `PLN` • `ISP` |
| `tinjauanTeknis.sikap` (v2.1) | `MENDUKUNG` • `MENDUKUNG_DENGAN_SYARAT` • `KEBERATAN` |
| `login.status` / `login.metode` (v2.1) | `BERHASIL` • `GAGAL` / `EMAIL` • `MODE_DEMO` |
| `jenisPekerjaan` | `PIPA_AIR` Pemasangan pipa air • `KABEL_LISTRIK` Kabel listrik • `FIBER_OPTIK` Fiber optik • `DRAINASE` Drainase • `PENGASPALAN` Pengaspalan/perbaikan jalan • `PAVING_TROTOAR` Paving/trotoar • `LAINNYA` Lainnya |
| `statusIzin` | `DALAM_PENGAJUAN` • `BERIZIN` • `PERLU_REVISI` |
| `statusPelaksanaan` | `DIRENCANAKAN` • `SEDANG_BERJALAN` • `SELESAI` |
| `dampakAkses` | `TIDAK_ADA` • `PENYEMPITAN_LAJUR` • `PENUTUPAN_SEBAGIAN` • `PENUTUPAN_TOTAL` |
| `konflik.tipe` | `LOKASI_JADWAL` • `JADWAL_BERDEKATAN` • `GALI_TUTUP_GALI` |
| `konflik.status` | `BARU` • `DALAM_KOORDINASI` • `DISEPAKATI` • `TERSELESAIKAN` |
| `review.status` | `MENUNGGU` • `SEPAKAT` • `MINTA_PENYESUAIAN` |

Saran jenis default per instansi (hanya sebagai nilai awal form): PDAM → `PIPA_AIR`, PLN → `KABEL_LISTRIK`, ISP → `FIBER_OPTIK`, Dinas PU → `DRAINASE`.

### 11.3 Keamanan dan Firestore Security Rules (MUST)

RBAC ditegakkan di **Firestore Security Rules** dengan *custom claims* (diatur lewat Admin SDK pada skrip seed), bukan hanya di UI.

| Koleksi | Baca | Tulis |
| --- | --- | --- |
| `publicProjects` | Siapa saja (tanpa login) | Admin; pemilik hanya field progres/status/tanggal/dampak (atau lewat Cloud Function) |
| `projects` | Admin; instansi pemilik | Admin; instansi pemilik |
| `corridors` | Semua peran internal | Admin; instansi pemilik (sinkron dengan `projects`) |
| `conflicts` | Admin; instansi pihak konflik | Detektor (server) atau pemilik proyek pemicu pada mode demo; baris `reviews` hanya oleh instansi bersangkutan |
| `notifications` | Penerima (sesuai instansi) | Sistem |
| `users` | Diri sendiri; Super Admin | **Hanya server** (Admin SDK; perubahan peran/instansi/aktif oleh Super Admin lewat fungsi) dan seed |
| `loginEvents` | Super Admin | **Hanya server** (`logLogin`); client tidak boleh menulis (kecuali fallback demo) |
| `auditRole` | Super Admin | Hanya server |
| `conflicts.tinjauanTeknis` | Pihak konflik | Hanya peran `DINAS_PU` |
| `projects`, `conflicts`, `recommendations` | **Tidak** untuk Super Admin | Tidak untuk Super Admin |

**Aturan lain:** kunci Gemini hanya di server; kunci Google Maps dibatasi *HTTP referrer* dan API yang dipakai, dengan *budget alert*; jangan menaruh kunci atau token di repo; Mode Demo dimatikan pada build non-demo. Sinkronisasi `corridors`/`publicProjects` lebih baik lewat **Cloud Function trigger** (butuh paket Firebase Blaze); bila tidak tersedia, gunakan *batched write* dari client dengan rules yang memvalidasi bentuk data.

**Super Admin dan sisi server (v2.1, MUST):** mengubah *custom claims*, membuat akun, menonaktifkan akun, dan mencabut sesi **hanya bisa lewat Admin SDK di server**. Sediakan fungsi `createUser`, `setUserRole`, `setUserActive`, `revokeSessions`, dan `logLogin` (Cloud Functions *callable*, atau API route server dengan kredensial servis yang tidak dibundel ke client). Tiap fungsi **memverifikasi sendiri bahwa pemanggil berperan `SUPER_ADMIN`**. Setelah peran berubah, token pengguna dicabut agar claims baru berlaku. Kunci servis tidak boleh masuk repo.

---

## 12. Peta

- **Google Maps JavaScript API** via loader resmi; `AdvancedMarkerElement` (memerlukan Map ID). Landing `/` **tidak** memuat Maps.
- **2D adalah default** di semua tampilan; **3D** (Photorealistic 3D / Maps 3D) hanya tombol toggle di `/konflik` dan `/proyek/:id` (internal). **Cek sejak awal** apakah cakupan 3D untuk koordinat Makassar memadai; bila tidak, sembunyikan toggle atau tampilkan 2D/satelit. Demo **tidak boleh** bergantung pada 3D.
- **Menggambar koridor:** implementasikan manual lewat klik peta + Polyline. **Jangan** bergantung pada Drawing Library (setahu saya akan dihentikan oleh Google; verifikasi di dokumentasi terbaru).
- **Zona merah:** `Circle` radius 50 m di titik terdekat kedua koridor (atau titik tengah irisan), isi merah transparan.
- Koordinat seed **harus mengikuti ruas jalan sebenarnya** di peta (tracing manual di atas peta).

---

## 13. Data Seed (delapan proyek simulasi)

Semua tanggal relatif terhadap "hari ini" (dihitung saat seed/reset dijalankan). Pilih koordinat nyata pada tiga-empat ruas jalan berbeda; koridor A di sekitar **Jl. Aroepala**. Tempatkan koridor di **minimal 3 kelurahan berbeda** dan tetapkan `kelurahanIds` sesuai peta (agent memverifikasi pemetaan kelurahan–ruas dari data wilayah resmi, tidak menebak). **Satu kelurahan sengaja tidak punya proyek berjalan** untuk menguji empty state di landing.

| ID | Instansi | Jenis | Koridor | Mulai → Selesai | Izin | Pelaksanaan | Progres | Dampak | Peran dalam demo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | PDAM | PIPA_AIR | **A** (Jl. Aroepala) | −3 → +11 | Berizin | Sedang berjalan | 35% | Penyempitan lajur | Jangkar konflik merah |
| S2 | DINAS_PU | DRAINASE | **A** (≤ 50 m dari S1) | +5 → +20 | Dalam pengajuan | Direncanakan | 0% | Penyempitan lajur | **Merah** dengan S1 (irisan +5 s.d. +11) |
| S3 | PLN | KABEL_LISTRIK | **B** | +2 → +12 | Berizin | Direncanakan | 0% | Tidak ada | Muncul sebagai "Segera dimulai" |
| S4 | ISP | FIBER_OPTIK | **B** (≤ 50 m dari S3) | +20 → +30 | Dalam pengajuan | Direncanakan | 0% | Tidak ada | **Kuning** dengan S3 (gap 8 hari) |
| S5 | DINAS_PU | PENGASPALAN | **C** | −40 → −10 | Berizin | Selesai | 100% | Tidak ada | Tampil sebagai "Baru selesai" (selesai 10 hari lalu, masih ≤ 14 hari) |
| S6 | ISP | FIBER_OPTIK | **C** (≤ 50 m dari S5) | +30 → +40 | Dalam pengajuan | Direncanakan | 0% | Tidak ada | **Ungu** gali-tutup-gali (40 hari setelah aspal) |
| S7 | PDAM | PIPA_AIR | **D** (jauh dari lainnya) | +15 → +45 | Berizin | Direncanakan | 0% | Tidak ada | Aman |
| S8 | PLN | KABEL_LISTRIK | **E** (jauh) | −10 → +5 | Berizin | Sedang berjalan | 70% | Penutupan sebagian | Aman; "sedang dikerjakan" di kelurahan lain |

**Hasil yang diharapkan dari seed (dipakai sebagai AC):**
- Konflik aktif: **3** (S1×S2 merah, S3×S4 kuning, S5×S6 ungu). Proyek unik terlibat: **6**.
- Dashboard Admin: `Total proyek 8`, `Sedang berjalan 2`, `Potensi konflik 3`, `Perlu koordinasi 6`.
- `Perlu verifikasi` (Admin): 3 proyek (S2, S4, S6).
- Portal publik/landing hanya menampilkan S1, S3, S5, S7, S8 (yang `Berizin`).
- Angka di mockup slide 7 (24/12/3/5) bersifat ilustrasi; tim boleh menambah proyek "aman" hingga 10 bila ingin angka lebih ramai, tanpa mengubah tiga konflik di atas.

**Skenario tambahan untuk demo langkah 2:** ISP menambah `FIBER_OPTIK` di koridor A, `+8 → +18`, → 2 konflik merah baru (dengan S1 dan S2). Metrik menjadi Total 9, Potensi konflik 5, Perlu koordinasi 7.

**Akun demo:** satu akun per peran (**Super Admin**, Admin Pemkot, Dinas PU, PDAM, PLN, ISP) dengan *custom claims* `role` dan `instansi`. Tambahkan beberapa akun simulasi lain agar `/superadmin/pengguna` terlihat nyata (mis. 2 akun PDAM, 2 akun ISP, 1 akun `Nonaktif`; total ± 9 pengguna) dan ± 15 entri `loginEvents` simulasi untuk 7 hari terakhir dengan variasi peran dan perangkat (ditandai simulasi).

**KPI halaman laporan per peran dari seed (AC 7.10A)**, dengan semua konflik berstatus `Baru`:

| Peran | KPI 1 | KPI 2 | KPI 3 | KPI 4 |
| --- | --- | --- | --- | --- |
| Admin Pemkot | Konflik aktif **3** | Menunggu tanggapan **0** | Belum diajukan **3** | Terselesaikan 7 hari **0** |
| Dinas PU | Konflik melibatkan PU **2** | Gali-tutup-gali di ruas PU **1** | Pengaspalan PU berjalan/direncanakan **0** | Menunggu tinjauan teknis **2** |
| PDAM | Konflik **1** | Menunggu tanggapan **0** | Proyek berjalan **1** | Menunggu izin **0** |
| PLN | Konflik **1** | Menunggu tanggapan **0** | Proyek berjalan **1** | Galian pihak lain berdekatan **0** |
| ISP | Konflik **2** | Menunggu tanggapan **0** | Peluang menumpang galian **1** (S3) | Potensi gali-tutup-gali **1** |

Setelah satu pihak menekan `Ajukan koordinasi` pada konflik S1×S2, `Menunggu tanggapan` bagi Admin menjadi 1 dan `Belum diajukan` menjadi 2.

---

## 14. Persyaratan Non-Fungsional

- **Bahasa:** UI seluruhnya Bahasa Indonesia; zona waktu WITA.
- **Responsif:** *mobile-first*; landing dan `/publik` diuji di 360 px; halaman internal nyaman di layar ≥ 1024 px dan layak di tablet.
- **Performa (target):** LCP ≤ 2,5 detik di 4G pada landing; Google Maps hanya dimuat di halaman yang memerlukannya (*lazy*); deteksi konflik dan hasilnya ≤ 3 detik untuk puluhan proyek; hindari pustaka besar (Gantt, parallax, dll. dibuat ringan).
- **Aksesibilitas:** kontras WCAG AA; seluruh kontrol bisa dioperasikan keyboard; label ARIA pada combobox kelurahan; fokus terlihat; lapisan parallax dekoratif disembunyikan dari pembaca layar; informasi tidak hanya lewat warna.
- **Ketahanan demo:** semua panggilan jaringan (Gemini, Maps) punya *timeout* dan pesan galat yang jelas; data seed dapat di-reset kapan saja.
- **Privasi:** PIC tidak dipublikasikan atau dikirim ke Gemini; lokasi pengguna tidak disimpan. Data login (IP, perangkat) disamarkan, hanya untuk Super Admin, retensi 30 hari, dan mengacu pada ketentuan pelindungan data pribadi yang berlaku.

---

## 15. Stack Acuan dan Struktur Kode (boleh disesuaikan, batasan lain tetap berlaku)

**Stack:** React + TypeScript (Vite atau Next.js) + Tailwind • Firebase (Auth, Firestore, Hosting, Cloud Functions bila Blaze) • Google Maps Platform • Gemini API. Pembangunan dapat dipercepat dengan Antigravity (sesuai proposal).

```
src/
  data/kelurahan.json        # daftar kelurahan + kecamatan + centroid
  data/ruas-master.json      # daftar ruas jalan untuk saran
  lib/config.ts              # konstanta aturan (Bagian 9.1)
  lib/detector.ts            # fungsi murni: jarak, irisan, tiga jenis konflik
  lib/detector.test.ts       # tes unit (Bagian 9.7)
  lib/dates.ts               # tanggal WITA, hari ini, selisih hari
  lib/visibility.ts          # aturan tampil publik (Bagian 6/7.2)
  features/landing/          # hero parallax, KelurahanPicker, hasil, penjelasan
  features/public/           # peta, daftar, detail, info
  features/projects/         # daftar, form (tambah/edit), detail
  features/conflicts/        # daftar, detail, peta, Gantt
  features/recommendations/  # kotak Gemini, tinjauan instansi
  features/reports/          # ReportPageByRole + 5 varian (komposisi blok, KPI, modul khas)
  features/superadmin/       # ringkasan, pengguna, peran, aktivitas login
  components/                # badge, layout internal, notifikasi, role switcher
functions/                   # generateRecommendation, generatePerspective, summarizePublic, sync trigger,
                             # createUser, setUserRole, setUserActive, revokeSessions, logLogin
scripts/seed.ts              # seed + custom claims + reset
firestore.rules
```

`detector.ts` dipakai bersama oleh client (mode demo) dan Cloud Function.

---

## 16. Prioritas dan Urutan Pengerjaan

1. **Fondasi (P1):** `config`, `dates`, `detector` + tes unit, data `kelurahan.json`, skrip seed, Firebase Auth + *custom claims*, Firestore rules dasar.
2. **Inti demo (P1):** `/login` Mode Demo → `/dashboard` → `/proyek/tambah` (**Simpan & cek konflik**) → `/konflik` → `/rekomendasi/:id` (Gemini nyata + **Ajukan koordinasi**) → **`/publik` tab Peta** → **`/` versi dasar** (picker + hasil + penjelasan + footer, tanpa parallax).
3. **Pelengkap (P2):** `/proyek`, `/proyek/:id` (validasi izin & progres), edit proyek, tab Proyek dan detail publik, **parallax landing**, notifikasi, role switcher, reset demo, toggle 3D, validasi algoritma atas usulan Gemini, geolokasi.
4. **Terakhir (P3):** tab Info, 403/404, rapikan landing, "Perlu update", polesan visual.

**Tambahan v2.1:** setelah inti demo (P1) selesai, kerjakan **P2**: lima varian halaman laporan (7.10A, berbasis konfigurasi dari blok bersama) dan halaman Super Admin (pengguna, peran baca saja, riwayat login) beserta fungsi server-nya. **P3**: blok sudut pandang Gemini per peran, daftar periksa, sesi aktif/paksa keluar, pencatatan login gagal, perkiraan lokasi dari IP.

**Pembagian peran tim (acuan proposal 3H):** Hacker — detektor, Firebase, Gemini, rules; Hipster — UI/UX, landing + parallax, peta; Hustler — seed data, naskah demo, validasi alur dan label.

---

## 17. Out of Scope (jangan dibangun)

- Integrasi API produksi ke Lontara+, Satu Data Kota Makassar, atau sistem perizinan Pemkot. (Kelurahan dan ruas hanya memakai data statis; Lontara+ hanya tautan konsep.)
- Alur perizinan legal penuh (unggah PDF, tanda tangan elektronik, retribusi PAD, skenario darurat). Status izin di MVP hanyalah simulasi.
- Panel admin versi penuh: editor aturan konflik dan audit log menyeluruh. (Sejak v2.1, **pengelolaan pengguna/peran dan riwayat login masuk lingkup** lewat `/superadmin`, versi minimal.)
- Editor matriks hak akses dari UI (hak akses ditegakkan di Firestore Rules).
- Pembatasan login berdasarkan IP/lokasi (allowlist) dan geolokasi IP yang akurat.
- Dasbor analitik KPI 12 bulan, ekspor PDF/CSV.
- Aplikasi native; cukup web responsif.
- Penghapusan/pembatalan proyek (gunakan **Reset data demo**).
- Email/WhatsApp/SMS notifikasi.
- Akun atau pelaporan oleh warga di dalam SIPAKAINGE (pelaporan lewat Lontara+).
- Parallax atau animasi berat di halaman selain `/`.

---

## 18. Definition of Done — Uji End-to-End Live Demo

Aplikasi dianggap berhasil bila **sepuluh langkah** berikut berjalan tanpa error (langkah 1–5 adalah DoD asli, 6–10 ditambahkan):

1. Membuka `/dashboard` sebagai Admin: metrik (8 / 2 / 3 / 6), peta, dan peringatan dini muncul dari seed.
2. Masuk sebagai ISP → `/proyek/tambah` → koridor di koridor A, tanggal `+8 → +18`, kelurahan sesuai → **`Simpan & cek konflik`**.
3. Muncul peringatan baru di `/konflik`: zona merah di peta, batang bertumpuk di Linimasa; metrik dashboard bertambah; lonceng instansi terkait berbunyi/menampilkan notifikasi.
4. Membuka `/rekomendasi/:id`: keluaran **nyata Gemini** tampil; klik **`Ajukan koordinasi`** → `Tinjauan instansi` dan status konflik berubah di database; label `Keputusan tetap pada manusia` terlihat.
5. Admin mengubah proyek ke **`Berizin`**; buka `/publik` (tampilan ponsel): proyek muncul di peta, daftar, dan hasil pencarian.
6. Buka **`/`** (tanpa login, ponsel): hero parallax tampil; pilih kelurahan proyek tersebut → bagian "Sedang dikerjakan" menampilkan kartu proyek; kelurahan tanpa proyek menampilkan empty state; penjelasan singkat dan label simulasi terlihat.
7. Ganti peran ke instansi lawan (role switcher): terlihat notifikasi, `Setujui usulan` / `Minta penyesuaian` berfungsi dan tercatat.
8. Edit jadwal proyek agar tidak lagi beririsan → konflik menjadi `Terselesaikan` dan metrik dashboard turun tanpa muat ulang.
9. **Laporan per peran:** login bergantian sebagai Dinas PU, PDAM, dan ISP, lalu buka `/konflik`: tiga halaman berbeda (judul, KPI, modul khas) dengan nilai KPI sesuai Bagian 13. Buka `/rekomendasi/:id` untuk konflik yang sama: Opsi 1/2 Gemini identik, blok sudut pandang dan modul peran berbeda; Dinas PU dapat menyimpan Tinjauan teknis.
10. **Super Admin:** login sebagai Super Admin → `/superadmin/aktivitas-login` menampilkan login yang barusan dilakukan (peran, waktu, perangkat); di `/superadmin/pengguna` ubah peran satu pengguna, lalu pengguna itu login ulang dan mendapat halaman sesuai peran barunya; perubahan tercatat di `auditRole`; Super Admin yang membuka `/dashboard` atau `/proyek` mendapat 403.

**Checklist keselamatan sebelum demo:** Gemini tidak menerima data PIC • kunci tidak ada di bundel client • proyek `Dalam pengajuan` tidak terlihat di `/` maupun `/publik` • non-admin tidak bisa membaca detail proyek instansi lain • `prefers-reduced-motion` mematikan parallax • rekomendasi nyata sudah dipanaskan di cache • peran hanya bisa diubah lewat fungsi server (coba ubah `role` dari client: harus ditolak) • Super Admin tidak bisa membaca `projects`/`conflicts` • IP pada riwayat login disamarkan.

---

## 19. Risiko dan Mitigasi

| Risiko | Mitigasi |
| --- | --- |
| Cakupan Photorealistic 3D di Makassar kurang | 2D default; 3D hanya toggle opsional dengan fallback |
| Gemini lambat/gagal saat demo | Timeout, coba ulang, cache rekomendasi nyata yang sudah dipanaskan, label waktu pembuatan |
| Paket Firebase tanpa Cloud Functions (Blaze) | API route server pada hosting lain, atau *batched write* client dengan rules ketat |
| Kuota/biaya Google Maps | Batasi kunci, *budget alert*, muat peta hanya saat perlu |
| Data batas kelurahan tidak tersedia | Pakai daftar nama + centroid; pilihan kelurahan di form tetap manual |
| Parallax berat di ponsel kelas menengah | Maksimal 3 lapisan di ponsel, hanya `transform`, bisa dimatikan; fungsi tidak bergantung pada animasi |
| Koordinat seed melenceng dari jalan | Tracing manual di peta; periksa visual sebelum demo |
| Juri membandingkan angka slide dengan demo | Sebut mockup sebagai ilustrasi; KPI sebagai target |
| Juri mempertanyakan peran Kominfo dalam izin | Label `Status izin (simulasi — sinkron dari sistem perizinan)` |
| Super Admin membutuhkan sisi server (Admin SDK) | Cloud Functions (Blaze) atau API route server; tanpa itu, peran hanya bisa diatur lewat skrip seed dan halaman Super Admin dibuat baca saja |
| Lima varian halaman laporan memperlambat pengerjaan | Komposisi berbasis konfigurasi dari blok bersama; selesaikan versi dasar (P1) dulu, varian menyusul |
| Data login adalah data pribadi | IP disamarkan, retensi 30 hari, hanya Super Admin; jangan kirim ke Gemini |
| Isi "sudut pandang" AI terdengar meyakinkan tetapi keliru secara teknis | Hanya sebagai pertimbangan untuk dikonfirmasi tim teknis; skema tanpa tanggal; fakta konflik tetap dari algoritma |

---

## 20. Pertanyaan Terbuka (asumsi default sudah dipilih; konfirmasi bila berbeda)

1. **Data kelurahan:** default = daftar nama + centroid (cepat). Apakah GeoJSON batas wilayah resmi dari Satu Data tersedia untuk pencocokan titik-dalam-poligon?
2. **Tautan "Petugas instansi" di footer landing:** default = dipertahankan kecil di footer agar juri mudah ke `/login`. Boleh dihapus; internal tetap masuk lewat URL `/login`.
3. **"Segera dimulai" di landing:** default = tampil sebagai bagian sekunder yang dilipat.
4. **Branding:** logo dan nama font belum ditentukan (palet navy + amber dari proposal).
5. **Firebase Blaze** tersedia atau tidak (menentukan Cloud Functions vs API route).
6. **Model Gemini** yang dipakai (diisi lewat `GEMINI_MODEL`).
7. **Arti "pelaporan" (v2.1):** default = bagian peringatan dini konflik + linimasa + rekomendasi AI + tinjauan instansi (`/konflik`, `/rekomendasi`). Dashboard, daftar/form proyek, dan portal publik tetap bersama. Konfirmasi bila dashboard juga harus berbeda per peran.
8. **Arti "dimana saja login" (v2.1):** default = riwayat login (siapa, kapan, perangkat, IP disamarkan, perkiraan lokasi P3). Konfirmasi bila yang dimaksud membatasi login hanya dari lokasi/IP tertentu (di luar lingkup saat ini).
9. **"Mengatur role" (v2.1):** default = menetapkan peran ke pengguna; matriks hak akses hanya dilihat, tidak diedit dari UI.
10. **Super Admin tanpa akses data proyek** (pemisahan tugas) adalah default; ubah bila perlu akses baca.

---

## 21. Glosarium

| Istilah | Arti |
| --- | --- |
| **Sipakainge** | Filosofi lokal "saling mengingatkan" |
| **Dig once / gali sekali** | Menggabungkan atau mengurutkan pekerjaan lintas instansi agar jalan dibongkar dan dipulihkan sekali |
| **Gali-tutup-gali** | Jalan yang baru diaspal/diperbaiki dibongkar lagi oleh instansi lain |
| **Koridor** | Garis (polyline) lokasi pekerjaan di peta |
| **Zona terpakai** | Tampilan terbatas proyek instansi lain: lokasi, jenis, dan rentang tanggal, tanpa data sensitif |
| **PIC** | Penanggung jawab proyek |
| **Konflik aktif** | Konflik dengan status selain `Terselesaikan` |
| **OPD** | Organisasi Perangkat Daerah |
| **Lontara+** | Superapps layanan Pemkot Makassar (rujukan integrasi, bukan integrasi nyata di MVP) |
| **Super Admin** | Peran pengelola akun, peran, dan keamanan akses; terpisah dari Admin Pemkot dan tidak membaca data proyek |
| **Varian laporan** | Halaman `/konflik` dan `/rekomendasi` yang penyajiannya berbeda per peran dengan fakta yang sama |
| **Sudut pandang (AI)** | Blok tambahan dari Gemini yang menyoroti konflik dari lensa satu peran, tanpa mengubah rekomendasi inti |
| **Tinjauan teknis** | Catatan dan sikap Dinas PU atas konflik, terpisah dari status Sepakat/Minta penyesuaian |
