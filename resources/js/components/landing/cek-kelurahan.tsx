import { Link } from '@inertiajs/react';
import {
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent,
} from 'react';
import { Panah } from '@/components/landing/landing-parts';
import {
    tanggalPanjang,
    type Kelurahan,
    type Pekerjaan,
} from '@/components/landing/landing-data';

const KUNCI = 'sipakainge.kel';

const rapikan = (s: string) =>
    s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[^a-z0-9]/g, '');

function bacaSimpanan(): string | null {
    const dariUrl = new URLSearchParams(window.location.search).get('kel');
    if (dariUrl) return dariUrl;
    try {
        return localStorage.getItem(KUNCI);
    } catch {
        return null;
    }
}

function simpan(id: string) {
    const url = new URL(window.location.href);
    url.searchParams.set('kel', id);
    // State milik Inertia ikut dibawa supaya tombol kembali tetap berfungsi.
    window.history.replaceState(window.history.state, '', url);
    try {
        localStorage.setItem(KUNCI, id);
    } catch {
        // Penyimpanan diblokir: pilihan tetap berlaku di halaman ini.
    }
}

/** Awalan nama didahulukan, lalu nama yang memuat, lalu kecamatan. */
function saring(daftar: Kelurahan[], ketikan: string): Kelurahan[] {
    const q = rapikan(ketikan);
    if (!q) return daftar;
    const nilai = (k: Kelurahan) => {
        const nama = rapikan(k.nama);
        if (nama.startsWith(q)) return 0;
        if (nama.includes(q)) return 1;
        return rapikan(k.kecamatan).includes(q) ? 2 : 3;
    };
    return daftar
        .map((k) => ({ k, n: nilai(k) }))
        .filter((x) => x.n < 3)
        .sort((a, b) => a.n - b.n)
        .map((x) => x.k);
}

function Pemilih({
    daftar,
    terpilih,
    onPilih,
}: {
    daftar: Kelurahan[];
    terpilih: Kelurahan | undefined;
    onPilih: (k: Kelurahan) => void;
}) {
    const id = useId();
    const list = useRef<HTMLUListElement>(null);
    const [buka, setBuka] = useState(false);
    const [ketikan, setKetikan] = useState('');
    const [sorot, setSorot] = useState(0);
    const hasil = useMemo(() => saring(daftar, ketikan), [daftar, ketikan]);

    useEffect(() => {
        if (!buka) return;
        const ul = list.current;
        const el = ul?.children[sorot];
        if (!ul || !(el instanceof HTMLElement)) return;
        // Hanya daftar yang digulir, bukan halamannya.
        if (el.offsetTop < ul.scrollTop) ul.scrollTop = el.offsetTop;
        const bawah = el.offsetTop + el.offsetHeight - ul.clientHeight;
        if (bawah > ul.scrollTop) ul.scrollTop = bawah;
    }, [buka, sorot]);

    const tutup = () => {
        setBuka(false);
        setKetikan('');
        setSorot(0);
    };
    const pilih = (k: Kelurahan) => {
        onPilih(k);
        tutup();
    };

    const tekan = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!buka) {
                setBuka(true);
                return;
            }
            const arah = e.key === 'ArrowDown' ? 1 : -1;
            setSorot(
                (s) =>
                    (s + arah + hasil.length) % Math.max(hasil.length, 1) || 0,
            );
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (buka && hasil[sorot]) pilih(hasil[sorot]);
        } else if (e.key === 'Escape') {
            tutup();
        }
    };

    return (
        <div className="ld-pilih">
            <label htmlFor={`${id}-input`}>Kelurahanmu</label>
            <div className="ld-pilih__kotak">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                        d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                    />
                    <circle cx="12" cy="9.5" r="2.5" fill="currentColor" />
                </svg>
                <input
                    id={`${id}-input`}
                    type="text"
                    role="combobox"
                    autoComplete="off"
                    spellCheck={false}
                    aria-expanded={buka}
                    aria-controls={`${id}-list`}
                    aria-autocomplete="list"
                    aria-activedescendant={
                        buka && hasil[sorot] ? `${id}-${sorot}` : undefined
                    }
                    placeholder={
                        buka && terpilih
                            ? terpilih.nama
                            : 'Ketik nama kelurahan…'
                    }
                    value={buka ? ketikan : (terpilih?.nama ?? '')}
                    onFocus={() => setBuka(true)}
                    onClick={() => setBuka(true)}
                    onBlur={tutup}
                    onChange={(e) => {
                        // Setelah memilih, huruf baru memulai pencarian baru.
                        const nama = terpilih?.nama ?? '';
                        setKetikan(
                            !buka && nama && e.target.value.startsWith(nama)
                                ? e.target.value.slice(nama.length)
                                : e.target.value,
                        );
                        setSorot(0);
                        setBuka(true);
                    }}
                    onKeyDown={tekan}
                />
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                        d="m6 9 6 6 6-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                    />
                </svg>
            </div>
            <ul
                ref={list}
                id={`${id}-list`}
                role="listbox"
                aria-label="Daftar kelurahan"
                hidden={!buka || hasil.length === 0}
                data-lenis-prevent
                // Menjaga fokus di kolom ketik saat daftar diklik atau digulir.
                onMouseDown={(e) => e.preventDefault()}
            >
                {buka &&
                    hasil.map((k, i) => (
                        <li
                            key={k.id}
                            id={`${id}-${i}`}
                            role="option"
                            aria-selected={i === sorot}
                            onMouseMove={() => setSorot(i)}
                            onClick={() => pilih(k)}
                        >
                            <b>{k.nama}</b>
                            <span>Kec. {k.kecamatan}</span>
                        </li>
                    ))}
            </ul>
            {buka && hasil.length === 0 && (
                <p className="ld-pilih__nihil" role="status">
                    Kelurahan “{ketikan}” tidak ditemukan.
                </p>
            )}
        </div>
    );
}

function KartuPekerjaan({ p }: { p: Pekerjaan }) {
    return (
        <Link href={`/publik/proyek/${p.id}`} className="ld-hasil__kartu">
            <span className="ld-hasil__atas">
                <b>{p.nama}</b>
                <Panah />
            </span>
            <span className="ld-hasil__info">
                {p.ruas} · dikerjakan {p.instansi}
            </span>
            {p.berjalan && (
                <span className="ld-hasil__progres">
                    <i>
                        <i style={{ width: `${p.progres}%` }} />
                    </i>
                    <b>{p.progres}%</b>
                </span>
            )}
            <span className="ld-hasil__bawah">
                <span>
                    {p.berjalan ? 'Estimasi selesai' : 'Mulai'}{' '}
                    <b>{tanggalPanjang(p.berjalan ? p.selesai : p.mulai)}</b>
                </span>
                <em data-dampak={p.dampak}>{p.dampakLabel}</em>
            </span>
        </Link>
    );
}

/** Pemilih kelurahan di hero. Hasilnya langsung tampil di bawahnya. */
export function CekKelurahan({
    kelurahan,
    pekerjaan,
}: {
    kelurahan: Kelurahan[];
    pekerjaan: Pekerjaan[];
}) {
    /** Kelurahan yang punya pekerjaan, untuk contoh dan pilihan cepat. */
    const ramai = useMemo(() => {
        const nama = [...new Set(pekerjaan.flatMap((p) => p.kelurahan))];
        return nama.flatMap((n) => kelurahan.find((k) => k.nama === n) ?? []);
    }, [kelurahan, pekerjaan]);

    const [pilihan, setPilihan] = useState<string | null>(null);

    useEffect(() => {
        const id = bacaSimpanan();
        if (id && kelurahan.some((k) => k.id === id)) setPilihan(id);
    }, [kelurahan]);

    // Sebelum warga memilih, tampilkan contoh agar kegunaannya langsung jelas.
    const terpilih = kelurahan.find((k) => k.id === pilihan);
    const tampil = terpilih ?? ramai[0];

    const pilih = (k: Kelurahan) => {
        setPilihan(k.id);
        simpan(k.id);
    };

    const cocok = tampil
        ? pekerjaan.filter((p) => p.kelurahan.includes(tampil.nama))
        : [];
    const berjalan = cocok.filter((p) => p.berjalan);
    const segera = cocok.filter((p) => !p.berjalan);

    return (
        <section className="ld-cek" aria-label="Cek pekerjaan jalan">
            <div className="ld-cek__kepala">
                <h2>Cek pekerjaan jalan di kelurahanmu</h2>
                <p>Lihat siapa yang mengerjakan dan kapan selesai.</p>
                <Pemilih
                    daftar={kelurahan}
                    terpilih={terpilih}
                    onPilih={pilih}
                />
                <div className="ld-cek__cepat">
                    <span>Coba:</span>
                    {ramai.slice(0, 4).map((k) => (
                        <button
                            key={k.id}
                            type="button"
                            aria-pressed={k.id === pilihan}
                            onClick={() => pilih(k)}
                        >
                            {k.nama}
                        </button>
                    ))}
                </div>
            </div>

            {tampil && (
                <div className="ld-hasil" aria-live="polite">
                    {/* Kunci baru memutar ulang animasi setiap kali pilihan berganti. */}
                    <div key={tampil.id} className="ld-hasil__isi">
                        <div className="ld-hasil__judul">
                            <h3>
                                {!terpilih && <small>Contoh</small>}
                                Kel. {tampil.nama}
                                <span>Kec. {tampil.kecamatan}</span>
                            </h3>
                            <p>
                                <b>{berjalan.length}</b> sedang berjalan ·{' '}
                                <b>{segera.length}</b> segera dimulai
                            </p>
                        </div>

                        {berjalan.length > 0 ? (
                            <>
                                <h4 data-status="berjalan">
                                    Sedang dikerjakan
                                </h4>
                                {berjalan.map((p) => (
                                    <KartuPekerjaan key={p.id} p={p} />
                                ))}
                            </>
                        ) : (
                            <p className="ld-hasil__kosong">
                                Tidak ada pekerjaan jalan berizin yang sedang
                                berjalan di Kel. {tampil.nama}.
                            </p>
                        )}

                        {segera.length > 0 && (
                            <>
                                <h4 data-status="segera">Segera dimulai</h4>
                                {segera.map((p) => (
                                    <KartuPekerjaan key={p.id} p={p} />
                                ))}
                            </>
                        )}
                    </div>
                </div>
            )}

            <div className="ld-cek__kaki">
                <p>Data simulasi bukan informasi aktual</p>
                <Link
                    href={
                        tampil && cocok.length > 0
                            ? `/publik?kel=${tampil.id}`
                            : '/publik'
                    }
                >
                    {cocok.length > 0
                        ? 'Lihat di peta'
                        : 'Lihat seluruh Makassar'}
                    <Panah />
                </Link>
            </div>
        </section>
    );
}
