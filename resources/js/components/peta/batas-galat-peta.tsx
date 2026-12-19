import { Component } from 'react';
import type { ReactNode } from 'react';

type Props = { children: ReactNode; onGalat: () => void };

/** Galat peta tidak boleh ikut menjatuhkan dashboard. */
export class BatasGalatPeta extends Component<Props, { galat: boolean }> {
    state = { galat: false };

    static getDerivedStateFromError() {
        return { galat: true };
    }

    componentDidCatch() {
        this.props.onGalat();
    }

    render() {
        return this.state.galat ? null : this.props.children;
    }
}
