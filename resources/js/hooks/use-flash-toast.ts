import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import type { FlashToast } from '@/types/ui';

/**
 * Pesan server tiba lewat dua jalur: `Inertia::flash('toast')` memicu peristiwa
 * `flash`, sedangkan `with('success' | 'error')` ikut sebagai prop bersama.
 */
export function useFlashToast(): void {
    useEffect(() => {
        const lepasFlash = router.on('flash', (event) => {
            const pesan = event.detail.flash.toast as FlashToast | undefined;

            if (pesan) {
                toast[pesan.type](pesan.message);
            }
        });

        const lepasSukses = router.on('success', (event) => {
            const pesan = event.detail.page.props.flash as
                | { success?: string | null; error?: string | null }
                | undefined;

            if (pesan?.error) {
                toast.error(pesan.error);
            } else if (pesan?.success) {
                toast.success(pesan.success);
            }
        });

        return () => {
            lepasFlash();
            lepasSukses();
        };
    }, []);
}
