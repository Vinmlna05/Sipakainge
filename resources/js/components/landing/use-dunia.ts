import { useEffect, useState, type RefObject } from 'react';
import { BAGIAN } from '@/components/landing/landing-data';
import { gsap, ScrollTrigger } from '@/lib/motion';

type Tokoh = {
    nama: string;
    /** Bagian tempat tokoh tampil. */
    bagian: number;
    masuk: [number, number];
    keluar: [number, number];
    dari: { x: number; y: number };
    ke: { x: number; y: number };
};

/** Titik gulir memakai posisi tepi bawah bagian di layar (1 = bawah, 0 = atas). */
const TOKOH: Tokoh[] = [
    {
        nama: 'a',
        bagian: 1,
        masuk: [0.6, 0.1],
        keluar: [0.8, 0.4],
        dari: { x: -40, y: 0 },
        ke: { x: 25, y: 0 },
    },
    {
        nama: 'b',
        bagian: 2,
        masuk: [0.6, 0.2],
        keluar: [0.9, 0.5],
        dari: { x: 12.5, y: 0 },
        ke: { x: 4, y: 20 },
    },
    {
        nama: 'c',
        bagian: 2,
        masuk: [0.5, 0.1],
        keluar: [0.8, 0.4],
        dari: { x: 12.5, y: 12.5 },
        ke: { x: -12.5, y: -12.5 },
    },
    {
        nama: 'd',
        bagian: 3,
        masuk: [0.6, 0.2],
        keluar: [0.8, 0.4],
        dari: { x: -50, y: 0 },
        ke: { x: 25, y: 0 },
    },
    {
        nama: 'e',
        bagian: 4,
        masuk: [0.6, 0.2],
        keluar: [0.8, 0.4],
        dari: { x: 50, y: 0 },
        ke: { x: -25, y: 0 },
    },
];

const SUDUT = 72;

/** Menggerakkan gambar dunia, tokoh, dan pita instansi mengikuti gulir. */
export function useDunia(akar: RefObject<HTMLDivElement | null>): number {
    const [aktif, setAktif] = useState(0);

    useEffect(() => {
        const el = akar.current;
        if (!el) return;
        const cari = (q: string) => el.querySelector<HTMLElement>(q);
        const putar = cari('[data-dunia="putar"]');
        const zoom = [...el.querySelectorAll<HTMLElement>('[data-dunia-zoom]')];
        const isiAwal = [...el.querySelectorAll<HTMLElement>('[data-awal]')];
        const pita = cari('[data-pita]');
        const bingkai = cari('[data-pita-bingkai]');
        const bagian = BAGIAN.map((b) => cari(`#${b.id}`));
        if (!putar || bagian.some((b) => !b)) return;

        const tenang = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;
        const layarLebar = window.matchMedia('(min-width: 769px)');
        const halus = (
            target: HTMLElement | HTMLElement[],
            sifat: string,
            duration: number,
        ) => gsap.quickTo(target, sifat, { duration, ease: 'power3' });

        const lama = tenang ? 0.01 : 0.45;
        const kePutar = halus(putar, 'rotation', lama);
        const keZoomX = halus(zoom, 'scaleX', lama);
        const keZoomY = halus(zoom, 'scaleY', lama);
        const keAwal = halus(isiAwal, 'opacity', lama);
        const keAwalY = halus(isiAwal, 'y', lama);
        const tokoh = TOKOH.flatMap((t) => {
            const n = cari(`[data-tokoh="${t.nama}"]`);
            return n
                ? [
                      {
                          ...t,
                          opacity: halus(n, 'opacity', lama),
                          x: halus(n, 'xPercent', lama),
                          y: halus(n, 'yPercent', lama),
                      },
                  ]
                : [];
        });

        let tepi: number[] = [];
        let vh = window.innerHeight;
        let pitaAwal = 0;
        let pitaJarak = 0;

        const ukur = () => {
            vh = window.innerHeight;
            tepi = bagian.map((b) => (b ? b.offsetTop + b.offsetHeight : 0));
            const instansi = bagian[4];
            if (instansi && pita && bingkai) {
                pitaAwal = instansi.offsetTop;
                pitaJarak = layarLebar.matches
                    ? pita.scrollWidth - bingkai.clientWidth
                    : 0;
                // Tinggi bagian mengikuti panjang pita supaya kecepatannya pas.
                instansi.style.setProperty('--pita', `${pitaJarak}px`);
            }
        };

        const maju = (i: number, dari: number, sampai: number, y: number) =>
            gsap.utils.clamp(
                0,
                1,
                (y - (tepi[i] - vh * dari)) / (vh * (dari - sampai)),
            );

        const gambar = () => {
            const y = window.scrollY;
            let putaran = 0;
            for (let i = 0; i < 5; i++) putaran += maju(i, 0.75, 0.25, y);
            const z = maju(0, 0.875, 0.5, y) - maju(4, 0.75, 0.25, y);
            const besar = layarLebar.matches ? 2 : 1.6;

            if (!tenang) {
                kePutar(-SUDUT * putaran);
                keZoomX(1 + z * (besar - 1));
                keZoomY(1 + z * (besar - 1));
            }
            const a = maju(0, 0.885, 0.65, y);
            keAwal(1 - a);
            if (!tenang) keAwalY(-0.5 * vh * a);
            for (const n of isiAwal) n.inert = a > 0.9;

            for (const t of tokoh) {
                const m = maju(t.bagian - 1, t.masuk[0], t.masuk[1], y);
                const k = maju(t.bagian, t.keluar[0], t.keluar[1], y);
                t.opacity(m * (1 - k));
                if (!tenang) {
                    t.x(t.dari.x * (1 - m) + t.ke.x * k);
                    t.y(t.dari.y * (1 - m) + t.ke.y * k);
                }
            }

            if (pita) {
                const g = gsap.utils.clamp(0, pitaJarak, y - pitaAwal);
                gsap.set(pita, { x: -g });
            }

            const tengah = y + vh / 2;
            const i = tepi.findIndex((t) => tengah < t);
            setAktif(i < 0 ? BAGIAN.length - 1 : i);
        };

        const pemicu = ScrollTrigger.create({
            start: 0,
            end: 'max',
            onUpdate: gambar,
        });
        const segarkan = () => {
            ukur();
            gambar();
        };
        segarkan();
        // Tinggi halaman berubah setelah `--pita` terpasang, jadi ukur ulang.
        const bingkaiAwal = requestAnimationFrame(() => {
            ScrollTrigger.refresh();
            segarkan();
        });
        ScrollTrigger.addEventListener('refresh', segarkan);
        // Di HP tinggi beranda mengikuti jumlah hasil kelurahan.
        let tinggi = bagian[0]?.offsetHeight ?? 0;
        const pengamat = new ResizeObserver(() => {
            const baru = bagian[0]?.offsetHeight ?? 0;
            if (baru === tinggi) return;
            tinggi = baru;
            ScrollTrigger.refresh();
        });
        if (bagian[0]) pengamat.observe(bagian[0]);

        return () => {
            cancelAnimationFrame(bingkaiAwal);
            pengamat.disconnect();
            ScrollTrigger.removeEventListener('refresh', segarkan);
            pemicu.kill();
            gsap.killTweensOf([
                putar,
                ...zoom,
                ...isiAwal,
                ...el.querySelectorAll('[data-tokoh]'),
            ]);
        };
    }, [akar]);

    return aktif;
}
