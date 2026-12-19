import { Link } from '@inertiajs/react';
import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { Panah } from '@/components/landing/landing-parts';

export function Kepala({
    judul,
    angka,
    status,
    keterangan,
    kembali,
    children,
}: {
    judul: string;
    /** Satu angka terpenting di halaman ini. */
    angka?: { nilai: number; teks: string };
    status?: { teks: string; warna: string };
    keterangan?: ReactNode;
    kembali?: { teks: string; href: string };
    /** Tombol di sisi kanan. */
    children?: ReactNode;
}) {
    return (
        <header className="pt-kepala">
            <div>
                {kembali && (
                    <Link href={kembali.href} className="pt-kembali">
                        {kembali.teks}
                    </Link>
                )}
                {status && (
                    <p className="pb-status">
                        <i style={{ backgroundColor: status.warna }} />
                        {status.teks}
                    </p>
                )}
                {angka && (
                    <p className="pb-judul__angka">
                        <b>{angka.nilai}</b>
                        <span>{angka.teks}</span>
                    </p>
                )}
                <h1>{judul}</h1>
                {keterangan && (
                    <p className="pb-judul__pekerjaan">{keterangan}</p>
                )}
            </div>
            {children && <div className="pt-aksi">{children}</div>}
        </header>
    );
}

/** Satu baris yang seluruhnya bisa diklik. */
export function Baris({
    href,
    kiri,
    judul,
    isi,
    lencana,
}: {
    href: string;
    kiri: { kecil: string; teks: string; status?: string };
    judul: string;
    isi: ReactNode;
    lencana?: { teks: string; nada: string };
}) {
    return (
        <li>
            <Link href={href} className="pb-baris">
                <span className="pb-baris__tgl" data-status={kiri.status}>
                    <small>{kiri.kecil}</small>
                    {kiri.teks}
                </span>
                <span className="pb-baris__isi">
                    <b>{judul}</b>
                    <span>{isi}</span>
                </span>
                {lencana && (
                    <span className="pb-dampak" data-nada={lencana.nada}>
                        {lencana.teks}
                    </span>
                )}
                <Panah />
            </Link>
        </li>
    );
}

export function Progres({ nilai }: { nilai: number }) {
    return (
        <span
            className="pb-progres"
            role="progressbar"
            aria-label="Kemajuan pekerjaan"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={nilai}
        >
            <i style={{ width: `${nilai}%` }} />
        </span>
    );
}

/** Label, isian, dan pesan galat. `children` menerima atribut untuk isiannya. */
export function Isian({
    label,
    galat,
    bantuan,
    children,
}: {
    label: string;
    galat?: string;
    bantuan?: string;
    children: (atribut: {
        id: string;
        'aria-invalid': boolean;
        'aria-describedby': string | undefined;
    }) => ReactNode;
}) {
    const id = useId();

    return (
        <div className="pt-isian">
            <label htmlFor={id}>{label}</label>
            {children({
                id,
                'aria-invalid': galat !== undefined,
                'aria-describedby':
                    (galat ?? bantuan) ? `${id}-pesan` : undefined,
            })}
            {galat ? (
                <p id={`${id}-pesan`} role="alert" className="pt-salah">
                    {galat}
                </p>
            ) : (
                bantuan && <small id={`${id}-pesan`}>{bantuan}</small>
            )}
        </div>
    );
}

/** Pilihan tunggal berbentuk deretan tombol. */
export function Pilihan<T extends string>({
    judul,
    nilai,
    pilihan,
    onUbah,
}: {
    judul: string;
    nilai: T | '';
    pilihan: { nilai: T; teks: string; mati?: boolean }[];
    onUbah: (nilai: T) => void;
}) {
    const nama = useId();

    return (
        <fieldset>
            <legend>{judul}</legend>
            <div className="pt-pilih">
                {pilihan.map((p) => (
                    <label key={p.nilai}>
                        <input
                            type="radio"
                            name={nama}
                            checked={p.nilai === nilai}
                            disabled={p.mati}
                            onChange={() => onUbah(p.nilai)}
                        />
                        {p.teks}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

export function Dialog({
    judul,
    onTutup,
    children,
}: {
    judul: string;
    onTutup: () => void;
    children: ReactNode;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const idJudul = useId();

    useEffect(() => ref.current?.showModal(), []);

    return (
        <dialog
            ref={ref}
            className="pt-dialog"
            aria-labelledby={idJudul}
            data-lenis-prevent
            onClose={onTutup}
        >
            <h2 id={idJudul}>{judul}</h2>
            {children}
        </dialog>
    );
}
