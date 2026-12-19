import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { pakaiTransisi } from '@/lib/pembuka';

const SHOW_DELAY = 120;
const MIN_VISIBLE = 220;

/** Garis tipis di atas layar selama halaman petugas berpindah. */
export default function GarisMuat() {
    const [tampil, setTampil] = useState(false);
    const visibleAtRef = useRef(0);
    const showTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const start = () => {
            if (showTimerRef.current) {
                clearTimeout(showTimerRef.current);
            }
            if (hideTimerRef.current) {
                clearTimeout(hideTimerRef.current);
                hideTimerRef.current = null;
            }

            showTimerRef.current = setTimeout(() => {
                visibleAtRef.current = Date.now();
                setTampil(true);
            }, SHOW_DELAY);
        };

        const stop = () => {
            if (showTimerRef.current) {
                clearTimeout(showTimerRef.current);
                showTimerRef.current = null;
            }
            if (!visibleAtRef.current) {
                return;
            }

            const elapsed = Date.now() - visibleAtRef.current;
            const remaining = Math.max(0, MIN_VISIBLE - elapsed);

            hideTimerRef.current = setTimeout(() => {
                visibleAtRef.current = 0;
                setTampil(false);
            }, remaining);
        };

        // Polling berjalan di belakang layar dan tidak boleh menutupi halaman.
        const removeStart = router.on('start', (event) => {
            const { visit } = event.detail;

            // Halaman warga memakai transisi lingkaran.
            if (!visit.async && !pakaiTransisi(visit)) {
                start();
            }
        });
        const removeFinish = router.on('finish', (event) => {
            if (!event.detail.visit.async) {
                stop();
            }
        });
        const removeError = router.on('error', stop);
        const removeCancel = router.on('cancel', stop);

        return () => {
            removeStart();
            removeFinish();
            removeError();
            removeCancel();
            if (showTimerRef.current) {
                clearTimeout(showTimerRef.current);
            }
            if (hideTimerRef.current) {
                clearTimeout(hideTimerRef.current);
            }
        };
    }, []);

    return (
        tampil && (
            <div role="status" className="pt-muat">
                <i />
                <span className="sr-only">Memuat halaman…</span>
            </div>
        )
    );
}
