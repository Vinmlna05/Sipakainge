import {mountPanorama} from './panorama.js';

function loadScript(filename) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = new URL(`./vendor/${filename}`, import.meta.url).href;
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
    });
}

function splitHeadingWords(heading) {
    if (heading.dataset.wordsSplit === 'true') return;
    heading.dataset.wordsSplit = 'true';

    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach(node => {
        const parts = node.nodeValue.split(/(\s+)/);
        const fragment = document.createDocumentFragment();
        parts.forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
                fragment.append(document.createTextNode(part));
                return;
            }
            const word = document.createElement('span');
            word.className = 'atlas-word';
            const inner = document.createElement('span');
            inner.className = 'atlas-word-inner';
            inner.textContent = part;
            word.append(inner);
            fragment.append(word);
        });
        node.replaceWith(fragment);
    });
}

export async function startLandingMotion() {
    const atlas = document.querySelector('.atlas');
    const panels = [...atlas.querySelectorAll('.atlas-panel')];
    const links = [...atlas.querySelectorAll('.atlas-nav a')];
    const backdrop = atlas.querySelector('.atlas-backdrop');
    const fallback = atlas.querySelector('.atlas-fallback');

    function setActive(index) {
        links.forEach((link, current) => {
            if (current === index) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });
    }

    // Keep the section indicator useful even when motion is disabled.
    const observer = new IntersectionObserver(entries => {
        const current = entries.find(entry => entry.isIntersecting);
        if (current) setActive(panels.indexOf(current.target));
    }, {rootMargin: '-32% 0px -61% 0px'});
    panels.forEach(panel => observer.observe(panel));

    await loadScript('gsap.min.js');
    await loadScript('ScrollTrigger.min.js');
    await loadScript('lenis.min.js');
    const {gsap, ScrollTrigger, Lenis} = window;
    gsap.registerPlugin(ScrollTrigger);

    let lenis = null;
    const lenisTicker = time => lenis?.raf(time * 1000);

    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        if (!Lenis) return;

        lenis = new Lenis({smoothWheel: true, lerp: 0.1, wheelMultiplier: 0.9});
        window.__sipakaingeLenis = lenis;
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(lenisTicker);
        gsap.ticker.lagSmoothing(0);

        const onAnchorClick = e => {
            const link = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
            if (!link) return;
            const hash = link.getAttribute('href');
            if (!hash || hash === '#') return;
            const target = atlas.querySelector(hash) ?? document.querySelector(hash);
            if (!target) return;
            e.preventDefault();
            lenis.scrollTo(target, {duration: 1.15});
            history.replaceState(null, '', hash);
        };
        document.addEventListener('click', onAnchorClick);

        return () => {
            document.removeEventListener('click', onAnchorClick);
            gsap.ticker.remove(lenisTicker);
            gsap.ticker.lagSmoothing(500, 33);
            lenis?.destroy();
            lenis = null;
            delete window.__sipakaingeLenis;
        };
    });

    gsap.matchMedia().add({
        motion: '(prefers-reduced-motion: no-preference)',
        wide: '(min-width: 800px)',
    }, ({conditions}) => {
        if (!conditions.motion) return;

        const wide = conditions.wide;

        [...atlas.querySelectorAll('.atlas-opening h1, .atlas-results h2, .atlas-story h2')].forEach(heading => {
            splitHeadingWords(heading);
            const words = [...heading.querySelectorAll('.atlas-word-inner')];
            if (!words.length) return;
            gsap.fromTo(words, {yPercent: 115, opacity: 0}, {
                yPercent: 0,
                opacity: 1,
                duration: 0.85,
                ease: 'power3.out',
                stagger: 0.055,
                scrollTrigger: {
                    trigger: heading,
                    start: 'top 88%',
                    toggleActions: 'play none none reverse',
                },
            });
        });

        const camera = {yaw: -0.11, pitch: -0.04, roll: -0.05, lens: wide ? 0.96 : 0.85};
        const panorama = mountPanorama(backdrop.querySelector('canvas'), camera);
        const setFallbackX = gsap.quickSetter(fallback, 'xPercent');

        function renderCamera() {
            panorama?.render();
            if (!backdrop.classList.contains('atlas-backdrop--panorama')) setFallbackX(-camera.yaw * 12);
        }

        const openingView = {...camera};
        const middleView = {yaw: wide ? 0.67 : 0.45, pitch: -0.17, roll: 0.16, lens: wide ? 0.89 : 0.79};
        const lastView = {yaw: wide ? 1.46 : 1.15, pitch: 0.05, roll: -0.10, lens: wide ? 0.93 : 0.82};
        const scroll = {progress: 0};
        let distance, midpoint;

        function measure() {
            distance = Math.max(1, panels[2].offsetTop - innerHeight * 0.40);
            midpoint = gsap.utils.clamp(0.15, 0.85, (panels[1].offsetTop - innerHeight * 0.37) / distance);
            return `+=${distance}`;
        }

        gsap.to(scroll, {
            progress: 1,
            ease: 'none',
            onUpdate() {
                const firstTurn = scroll.progress < midpoint;
                const from = firstTurn ? openingView : middleView;
                const to = firstTurn ? middleView : lastView;
                const amount = firstTurn ? scroll.progress / midpoint : (scroll.progress - midpoint) / (1 - midpoint);
                Object.keys(camera).forEach(key => { camera[key] = gsap.utils.interpolate(from[key], to[key], amount); });
                renderCamera();
            },
            scrollTrigger: {id: 'panorama-journey', trigger: atlas, start: 'top top', end: measure, scrub: 0.34},
        });

        gsap.timeline({
            defaults: {ease: 'none'},
            scrollTrigger: {
                trigger: panels[0], start: 'top top', end: 'bottom 43%', scrub: 0.28,
            },
        }).to('.atlas-foreground img', {xPercent: wide ? 31 : 18, yPercent: -18, scale: wide ? 1.27 : 1.14, opacity: 0}, 0)
            .to('.atlas-copy', {y: wide ? -42 : -20}, 0);

        gsap.from('.atlas-story-picture img', {
            scale: 1.13, ease: 'none',
            scrollTrigger: {trigger: panels[2], start: 'top bottom', end: 'center center', scrub: 0.4},
        });

        // Search results can change the height of the second chapter.
        let pendingRefresh = 0;
        const resize = new ResizeObserver(() => {
            cancelAnimationFrame(pendingRefresh);
            pendingRefresh = requestAnimationFrame(() => ScrollTrigger.refresh());
        });
        resize.observe(panels[1]);

        return () => {
            cancelAnimationFrame(pendingRefresh);
            resize.disconnect();
            panorama?.destroy();
            gsap.set(fallback, {clearProps: 'transform'});
        };
    });
}
