import { Head, usePoll } from '@inertiajs/react';
import AdminPemkotDashboard from '@/components/dashboards/admin-pemkot-dashboard';
import DinasPuDashboard from '@/components/dashboards/dinas-pu-dashboard';
import IspDashboard from '@/components/dashboards/isp-dashboard';
import PdamDashboard from '@/components/dashboards/pdam-dashboard';
import PlnDashboard from '@/components/dashboards/pln-dashboard';
import { JEDA_POLLING } from '@/lib/polling';
import { dashboard } from '@/routes';
import type { DashboardProps } from '@/types/sipakainge';

const PAGE_TITLES: Record<string, string> = {
    ADMIN_PEMKOT: 'Dashboard infrastruktur kota',
    DINAS_PU: 'Dashboard Dinas PU',
    PDAM: 'Dashboard PDAM',
    PLN: 'Dashboard PLN',
    ISP: 'Dashboard ISP',
};

export default function Dashboard(props: DashboardProps) {
    usePoll(JEDA_POLLING, {}, { background: 'pause' });
    const title = PAGE_TITLES[props.role] ?? 'Dashboard infrastruktur';

    const renderRoleView = () => {
        switch (props.role) {
            case 'DINAS_PU':
                return <DinasPuDashboard {...props} />;
            case 'PDAM':
                return <PdamDashboard {...props} />;
            case 'PLN':
                return <PlnDashboard {...props} />;
            case 'ISP':
                return <IspDashboard {...props} />;
            case 'ADMIN_PEMKOT':
            default:
                return <AdminPemkotDashboard {...props} />;
        }
    };

    return (
        <>
            <Head title={title} />
            {renderRoleView()}
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Ringkasan',
            href: dashboard(),
        },
    ],
};
