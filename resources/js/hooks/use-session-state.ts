import { useEffect, useState } from 'react';

function readSession<T>(key: string): T | null {
    try {
        const stored = window.sessionStorage.getItem(key);
        return stored === null ? null : (JSON.parse(stored) as T);
    } catch {
        return null;
    }
}

function writeSession(key: string, value: unknown): void {
    try {
        window.sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
        return;
    }
}

export function useSessionState<T>(key: string, initialValue: T | (() => T)) {
    const [value, setValue] = useState<T>(() =>
        typeof initialValue === 'function'
            ? (initialValue as () => T)()
            : initialValue,
    );
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        const stored = readSession<T>(key);
        if (stored !== null) {
            setValue(stored);
        }
        setHydrated(true);
    }, [key]);

    useEffect(() => {
        if (hydrated) {
            writeSession(key, value);
        }
    }, [hydrated, key, value]);

    return [value, setValue] as const;
}
