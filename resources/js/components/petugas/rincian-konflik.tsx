import { rentang, selisihHari } from '@/components/petugas/data-petugas';
import { labelInstansi } from '@/lib/instansi';
import type {
    ConflictDetailItem,
    RecommendationCoreData,
    RecommendationPayload,
} from '@/types/sipakainge';

export const SIKAP: Record<string, string> = {
    MENDUKUNG: 'Setuju',
    MENDUKUNG_DENGAN_SYARAT: 'Setuju dengan syarat',
    KEBERATAN: 'Keberatan',
};

/** Pendapat satu instansi, dalam satu kalimat. */
export function teksPendapat(k: ConflictDetailItem, instansi: string): string {
    const p = k.pendapat[instansi];

    return p
        ? [SIKAP[p.sikap] ?? p.sikap, p.catatan].filter(Boolean).join('. ')
        : 'Belum memberi pendapat';
}

export function judulJarak(k: ConflictDetailItem): string {
    const waktu = k.interval
        ? `Bertumpuk ${k.interval.days} hari`
        : `Selang ${k.gapDays} hari`;

    return `${waktu}, lokasi berjarak ${k.jarakM} m`;
}

export function DuaJadwal({ k }: { k: ConflictDetailItem }) {
    const { projectA, projectB, interval } = k;
    const awal = [projectA.tanggalMulai, projectB.tanggalMulai].sort()[0];
    const akhir = [projectA.tanggalSelesai, projectB.tanggalSelesai].sort()[1];
    const lebar = selisihHari(awal, akhir) + 1;
    const letak = (mulai: string, selesai: string) => ({
        left: `${(selisihHari(awal, mulai) / lebar) * 100}%`,
        width: `${((selisihHari(mulai, selesai) + 1) / lebar) * 100}%`,
    });

    return (
        <div className="pt-garis">
            {[projectA, projectB].map((p) => (
                <div key={p.id}>
                    <p>
                        {p.instansiLabel}
                        <small>
                            {rentang(p.tanggalMulai, p.tanggalSelesai)}
                        </small>
                    </p>
                    <span className="pt-garis__jalur" aria-hidden="true">
                        <b style={letak(p.tanggalMulai, p.tanggalSelesai)} />
                        {interval && (
                            <i style={letak(interval.start, interval.end)} />
                        )}
                    </span>
                </div>
            ))}
        </div>
    );
}

export function DuaPilihan({
    inti,
    nilai,
    onUbah,
    terkunci,
}: {
    inti: RecommendationCoreData;
    nilai: 1 | 2 | null;
    onUbah?: (nilai: 1 | 2) => void;
    terkunci: boolean;
}) {
    return (
        <div className="pt-opsi" role="radiogroup" aria-label="Cara kerja">
            {([1, 2] as const).map((n) => {
                const opsi = n === 1 ? inti.opsi1 : inti.opsi2;

                return (
                    <label key={n}>
                        <input
                            type="radio"
                            name="opsi"
                            checked={nilai === n}
                            disabled={terkunci}
                            onChange={() => onUbah?.(n)}
                        />
                        <small>Opsi {n}</small>
                        <b>{opsi.judul}</b>
                        <span>{opsi.uraian}</span>
                        {'urutanKerja' in opsi && (
                            <dl className="pt-data">
                                {opsi.urutanKerja.map((u) => (
                                    <div
                                        key={u.projectId ?? u.instansi}
                                        className="contents"
                                    >
                                        <dt>{labelInstansi(u.instansi)}</dt>
                                        <dd>{rentang(u.mulai, u.selesai)}</dd>
                                    </div>
                                ))}
                            </dl>
                        )}
                    </label>
                );
            })}
        </div>
    );
}

export function Butir({ judul, isi }: { judul: string; isi: string[] }) {
    return isi.length > 0 ? (
        <>
            <h3>{judul}</h3>
            <ul>
                {isi.map((teks) => (
                    <li key={teks}>{teks}</li>
                ))}
            </ul>
        </>
    ) : null;
}

/** Aturan yang dipakai AI, dengan tautan ke sumber resminya. */
export function Dasar({ dasar }: { dasar: RecommendationPayload['dasar'] }) {
    if (dasar.length === 0) return null;

    return (
        <div className="pt-dasar">
            <h3>Berdasarkan</h3>
            <ul>
                {dasar.map((d) => (
                    <li key={d.id}>
                        <small>{d.instansi}</small>
                        <a href={d.url} target="_blank" rel="noreferrer">
                            {d.judul}
                            {d.pasal && `, ${d.pasal}`}
                        </a>
                        <p>{d.penerapan}</p>
                    </li>
                ))}
            </ul>
            <p>
                Ditambah jadwal, lokasi, dan cara kerja kedua proyek. SOP galian
                internal PDAM, PLN, dan ISP belum kami temukan di situs
                resminya.
            </p>
        </div>
    );
}
