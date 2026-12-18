import { Head } from '@inertiajs/react';
import AdminPemkotDashboard from '@/components/dashboards/admin-pemkot-dashboard';
import DinasPuDashboard from '@/components/dashboards/dinas-pu-dashboard';
import IspDashboard from '@/components/dashboards/isp-dashboard';
import PdamDashboard from '@/components/dashboards/pdam-dashboard';
import PlnDashboard from '@/components/dashboards/pln-dashboard';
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
