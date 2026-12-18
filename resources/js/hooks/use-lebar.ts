import { useEffect, useRef, useState } from 'react';

/** Lebar elemen dalam piksel, mengikuti perubahan ukurannya. */
export function useLebar<T extends Element>(awal: number) {
    const ref = useRef<T>(null);
    const [lebar, setLebar] = useState(awal);

    useEffect(() => {
        const elemen = ref.current;

        if (!elemen) {
            return;
        }

        const pengamat = new ResizeObserver(([entri]) =>
            setLebar(entri.contentRect.width),
        );
        pengamat.observe(elemen);

        return () => pengamat.disconnect();
    }, []);

    return [ref, lebar] as const;
}
