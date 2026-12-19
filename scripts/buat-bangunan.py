"""Buat ubin bangunan 3D Makassar dari Overture Maps ke public/peta/bangunan.

Cukup dijalankan bila datanya ingin diperbarui; hasilnya sudah ada di repo.

    pip install duckdb shapely mapbox-vector-tile
    python scripts/buat-bangunan.py

Unduhannya sekitar 500 MB karena Overture menyimpan satu wilayah besar per
berkas. Cari nama berkas rilis lain di https://stac.overturemaps.org.
"""

import math
import shutil
import sys
import zlib
from collections import defaultdict
from pathlib import Path

import duckdb
import mapbox_vector_tile
import numpy as np
import shapely
from shapely.affinity import affine_transform
from shapely.geometry import box

SUMBER = (
    "s3://overturemaps-us-west-2/release/2026-12-16.0/theme=buildings/type=building/"
    "part-00345-702bd76e-fe4e-5f4d-9c6e-616513f20da2-c000.zstd.parquet"
)
BARAT, SELATAN, TIMUR, UTARA = 119.36, -5.25, 119.56, -5.04
TUJUAN = Path(__file__).parent.parent / "public/peta/bangunan"
LEBAR = 4096

TINGGI_LANTAI = 3.3
# Jumlah lantai di OpenStreetMap kadang keliru untuk jenis ini.
BATAS_LANTAI = {"school": 4, "house": 3, "commercial": 8, "retail": 6}
# Perkiraan tinggi (meter) bila sumber tidak mencatatnya.
TINGGI_JENIS = {
    "apartments": 30, "hotel": 24, "hospital": 14, "university": 12,
    "office": 13, "college": 11, "dormitory": 10, "mosque": 10, "church": 10,
    "commercial": 9, "retail": 8, "warehouse": 8, "industrial": 8,
    "hangar": 12, "school": 7, "public": 8, "roof": 4, "hut": 3,
}


def ambil(berkas: Path) -> None:
    db = duckdb.connect()
    db.execute("install spatial; load spatial; install httpfs; load httpfs")
    db.execute("set s3_region = 'us-west-2'")
    db.execute(
        f"""
        copy (
            select id, height, num_floors, class, names.primary as nama,
                   ST_AsWKB(geometry) as wkb
            from read_parquet('{SUMBER}')
            where bbox.xmin > {BARAT} and bbox.xmax < {TIMUR}
              and bbox.ymin > {SELATAN} and bbox.ymax < {UTARA}
        ) to '{berkas.as_posix()}' (format parquet)
        """
    )


def tinggi(id_, tercatat, lantai, jenis, nama, luas) -> float:
    if lantai:
        return min(lantai, BATAS_LANTAI.get(jenis, 40)) * TINGGI_LANTAI
    # Angka besar tanpa nama gedung hampir pasti salah ketik.
    if tercatat and (tercatat <= 30 or nama):
        return tercatat
    if jenis in TINGGI_JENIS:
        return TINGGI_JENIS[jenis]
    # Variasi tetap per bangunan agar deretan rumah tidak rata.
    acak = zlib.crc32(id_.encode()) % 100 / 100
    if luas < 60:
        return 3.2 + acak
    if luas < 180:
        return 3.8 + acak * 3.2
    if luas < 600:
        return 5 + acak * 4
    return 7 + acak * 4


def ke_dunia(titik):
    """Bujur dan lintang menjadi koordinat Web Mercator 0..1."""
    bujur, lintang = titik[:, 0], titik[:, 1]
    hasil = titik.copy()
    hasil[:, 0] = (bujur + 180) / 360
    sin = [math.sin(math.radians(v)) for v in lintang]
    hasil[:, 1] = [0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi) for s in sin]
    return hasil


def tulis(bangunan, zoom: int, luas_minimum: float) -> None:
    n = 2**zoom
    ubin = defaultdict(list)
    for geom, luas, h in bangunan:
        if luas < luas_minimum:
            continue
        x0, y0, x1, y1 = geom.bounds
        for x in range(int(x0 * n), int(x1 * n) + 1):
            for y in range(int(y0 * n), int(y1 * n) + 1):
                lokal = affine_transform(
                    geom, [n * LEBAR, 0, 0, n * LEBAR, -x * LEBAR, -y * LEBAR]
                )
                # Dipotong pas di tepi ubin supaya dindingnya tidak hilang.
                potongan = lokal.intersection(box(0, 0, LEBAR, LEBAR)).simplify(0.6)
                if potongan.area > 1:
                    ubin[x, y].append(
                        {"geometry": potongan, "properties": {"t": round(h * 2) / 2}}
                    )
    # Laut dan tepi kota mendapat ubin kosong agar peta tidak menerima 404.
    b, a = ke_dunia(np.array([[BARAT, UTARA], [TIMUR, SELATAN]])) * n
    for x in range(int(b[0]), int(a[0]) + 1):
        for y in range(int(b[1]), int(a[1]) + 1):
            ubin[x, y]
    for (x, y), fitur in ubin.items():
        berkas = TUJUAN / str(zoom) / str(x) / f"{y}.pbf"
        berkas.parent.mkdir(parents=True, exist_ok=True)
        berkas.write_bytes(
            mapbox_vector_tile.encode(
                [{"name": "bangunan", "features": fitur}],
                default_options={"y_coord_down": True, "extents": LEBAR},
            )
        )
    print(zoom, len(ubin), "ubin", [min(ubin), max(ubin)])


def utama() -> None:
    berkas = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("makassar.parquet")
    if not berkas.exists():
        ambil(berkas)
    baris = duckdb.execute(
        f"select id, height, num_floors, class, nama, wkb from '{berkas.as_posix()}'"
    ).fetchall()
    meter = 111_000 * 110_600
    bangunan = []
    for id_, tercatat, lantai, jenis, nama, wkb in baris:
        geom = shapely.make_valid(shapely.from_wkb(wkb))
        luas = geom.area * meter
        if luas >= 10:
            h = tinggi(id_, tercatat, lantai, jenis, nama, luas)
            bangunan.append((shapely.transform(geom, ke_dunia), luas, h))
    shutil.rmtree(TUJUAN, ignore_errors=True)
    tulis(bangunan, 13, 250)
    tulis(bangunan, 14, 0)


if __name__ == "__main__":
    utama()
