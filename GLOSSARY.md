# SIPAKAINGE

Sistem peringatan dini dan koordinasi proyek infrastruktur jalan Kota Makassar. Instansi saling diingatkan sebelum pekerjaannya bentrok, dan warga tahu pekerjaan apa yang berlangsung di sekitarnya.

## Pekerjaan

**Proyek**:
Rencana atau pelaksanaan pekerjaan jalan milik satu instansi, dengan satu **Koridor** dan satu rentang tanggal.
_Avoid_: Tiket, kegiatan

**Koridor**:
Garis lokasi sebuah **Proyek** di sepanjang ruas jalan.
_Avoid_: Titik galian, rute

**Berizin**:
Status izin yang membuat **Proyek** boleh dilihat warga. Tidak dapat diberikan selama proyek itu punya **Konflik** merah atau ungu yang belum **Disepakati** atau **Terselesaikan**.
_Avoid_: Disetujui, aktif

## Koordinasi

**Konflik**:
Sepasang **Proyek** yang lokasi dan jadwalnya bertabrakan menurut aturan deteksi. Ditentukan oleh perhitungan, bukan oleh AI.
_Avoid_: Masalah, bentrokan

**Disepakati**:
Keadaan **Konflik** ketika semua instansi yang terlibat menyetujui usulan koordinasi.
_Avoid_: Selesai, disetujui

**Terselesaikan**:
Keadaan **Konflik** yang tidak lagi ditemukan setelah jadwal, lokasi, atau status **Proyek** berubah.
_Avoid_: Disepakati, ditutup

## Jadwal

**Simulasi jadwal**:
Memutar atau mencoba jadwal **Proyek** di peta tanpa mengubah jadwal yang sebenarnya.
_Avoid_: Prediksi, pratinjau

**Tanggal aman**:
Tanggal mulai hasil perhitungan yang tidak menimbulkan **Konflik** merah atau ungu bagi sebuah **Proyek**.
_Avoid_: Rekomendasi AI, tanggal usulan Gemini
