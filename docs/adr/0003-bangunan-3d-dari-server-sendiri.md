# Bangunan 3D disajikan dari server sendiri

Server bangunan BIG yang dipilih di ADR 0002 mati pada 19 Desember 2026, sehingga semua peta jatuh ke 2D. Kami mengganti sumbernya dengan Overture Maps, memotongnya ke wilayah Makassar, dan menyimpannya sebagai ubin vektor di `public/peta/bangunan`. Peta 3D tetap menjadi tampilan utama.

## Considered Options

- Menunggu BIG pulih: tidak ada kepastian sebelum final.
- GlobalBuildingAtlas: tingginya lebih lengkap, tetapi lisensinya nonkomersial dan layanannya menolak akses.

## Consequences

- Peta 3D tidak lagi bergantung pada server bangunan pihak lain. Peta dasar masih dari OpenFreeMap.
- Hanya sekitar 2.300 dari 484.000 bangunan memiliki tinggi atau jumlah lantai dari sumber. Sisanya perkiraan dari jenis dan luas bangunan, dan hal ini ditulis di bawah peta.
- Data berlisensi ODbL, jadi atribusi dan `public/peta/LISENSI.md` harus dipertahankan.
- Repo bertambah sekitar 12 MB.
