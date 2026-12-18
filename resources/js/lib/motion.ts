import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

let lenisInstance: Lenis | null = null;
let tickerHandler: ((time: number) => void) | null = null;

export function setupGlobalMotion(): () => void {
    if (typeof window === 'undefined') {
        return () => {};
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const onAnchorClick = (e: MouseEvent) => {
        if (
            e.defaultPrevented ||
            e.button !== 0 ||
            e.metaKey ||
            e.ctrlKey ||
            e.shiftKey ||
            e.altKey
        ) {
            return;
        }
        const link =
            e.target instanceof Element
                ? e.target.closest<HTMLAnchorElement>('a[href]')
                : null;
        if (!link) return;

        const href = link.getAttribute('href') ?? '';
        if (!href.startsWith('#') || href === '#') return;

        let target: Element | null = null;
        try {
            target = document.querySelector(href);
        } catch {
            return;
        }
        if (!target || !lenisInstance) return;

        e.preventDefault();
        lenisInstance.scrollTo(target, { duration: 1.15 });
        history.replaceState(null, '', href);
    };

    const start = () => {
        if (reducedMotion.matches || lenisInstance) return;

        const lenis = new Lenis({
            smoothWheel: true,
            lerp: 0.1,
            wheelMultiplier: 0.9,
        });
        lenisInstance = lenis;
        lenis.on('scroll', () => ScrollTrigger.update());

        tickerHandler = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(tickerHandler);
        gsap.ticker.lagSmoothing(0);
        document.addEventListener('click', onAnchorClick);
    };

    const stop = () => {
        document.removeEventListener('click', onAnchorClick);
        if (tickerHandler) {
            gsap.ticker.remove(tickerHandler);
            tickerHandler = null;
        }
        gsap.ticker.lagSmoothing(500, 33);
        lenisInstance?.destroy();
        lenisInstance = null;
    };

    const onPreferenceChange = () => {
        if (reducedMotion.matches) stop();
        else start();
    };

    start();
    reducedMotion.addEventListener('change', onPreferenceChange);

    return () => {
        reducedMotion.removeEventListener('change', onPreferenceChange);
        stop();
    };
}

export function scrollToTarget(
    target: number | HTMLElement,
    options: { duration?: number; immediate?: boolean } = {},
): void {
    if (lenisInstance) {
        lenisInstance.scrollTo(target, {
            duration: options.duration ?? 1.5,
            easing: (t) => 1 - Math.pow(1 - t, 4),
            immediate: options.immediate,
            force: true,
        });
        return;
    }
    const top =
        typeof target === 'number'
            ? target
            : target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top, behavior: 'instant' });
}

export function setScrollLocked(locked: boolean): void {
    document.body.style.overflow = locked ? 'hidden' : '';
    if (locked) lenisInstance?.stop();
    else lenisInstance?.start();
}

export function refreshScrollTriggers(): void {
    requestAnimationFrame(() => {
        ScrollTrigger.refresh();
    });
}

export { gsap, ScrollTrigger };
