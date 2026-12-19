import { createInertiaApp, router } from '@inertiajs/react';
import { useEffect } from 'react';
import { LayarPembuka } from '@/components/layar-pembuka';
import PageLoadingSkeleton from '@/components/page-loading-skeleton';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { refreshScrollTriggers, setupGlobalMotion } from '@/lib/motion';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

function MotionBridge() {
    useEffect(() => {
        const cleanupMotion = setupGlobalMotion();
        const removeSuccess = router.on('success', () => {
            refreshScrollTriggers();
        });

        return () => {
            removeSuccess();
            cleanupMotion();
        };
    }, []);

    return null;
}

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case name === 'landing':
            case name === 'auth/login':
            case name.startsWith('publik/'):
            case name.startsWith('errors/'):
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
                <MotionBridge />
                <PageLoadingSkeleton />
                <LayarPembuka />
            </TooltipProvider>
        );
    },
    progress: false,
});

// This will set light / dark mode on load...
initializeTheme();
