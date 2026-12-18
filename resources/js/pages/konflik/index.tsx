import { usePoll } from '@inertiajs/react';
import ConflictWorkspace from '@/components/konflik/conflict-workspace';
import { JEDA_POLLING } from '@/lib/polling';
import type { KonflikWorkspaceProps } from '@/types/sipakainge';

export default function KonflikIndex(props: KonflikWorkspaceProps) {
    usePoll(JEDA_POLLING, {}, { background: 'pause' });

    return <ConflictWorkspace {...props} />;
}
