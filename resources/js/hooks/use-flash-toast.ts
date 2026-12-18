import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import type { FlashToast } from '@/types/ui';

export function useFlashToast(): void {
    useEffect(() => {
        return router.on('flash', (event) => {
            const incoming = (event as CustomEvent).detail?.flash;
            const toastPayload = incoming?.toast as FlashToast | undefined;
            const data: FlashToast | undefined =
                toastPayload ??
                (incoming?.error
                    ? { type: 'error', message: String(incoming.error) }
                    : incoming?.success
                      ? { type: 'success', message: String(incoming.success) }
                      : undefined);

            if (!data) {
                return;
            }

            toast[data.type](data.message);
        });
    }, []);
}
