import {
    Fragment,
    cloneElement,
    createElement,
    isValidElement,
    useLayoutEffect,
    useRef,
    type HTMLAttributes,
    type ReactElement,
    type ReactNode,
} from 'react';
import { gsap } from '@/lib/motion';

type Props = HTMLAttributes<HTMLElement> & {
    as?: 'h1' | 'h2' | 'h3' | 'p' | 'div';
    children: ReactNode;
};

function revealWords(
    children: ReactNode,
    counter: { value: number },
): ReactNode {
    if (typeof children === 'string' || typeof children === 'number') {
        return String(children)
            .split(/(\s+)/)
            .map((part) => {
                if (!part) return null;
                if (/^\s+$/.test(part)) return part;
                const key = `reveal-word-${counter.value++}`;
                return (
                    <span className="reveal-word" key={key}>
                        <span className="reveal-word-inner">{part}</span>
                    </span>
                );
            });
    }

    if (Array.isArray(children)) {
        return children.map((child, index) => (
            <Fragment key={`reveal-fragment-${index}`}>
                {revealWords(child, counter)}
            </Fragment>
        ));
    }

    if (isValidElement(children)) {
        const element = children as ReactElement<{ children?: ReactNode }>;
        if (element.type === 'br') return element;
        const childContent = element.props.children;
        if (childContent === undefined) return element;
        return cloneElement(
            element,
            undefined,
            revealWords(childContent, counter),
        );
    }

    return children;
}

export default function RevealTitle({ as = 'h2', children, ...rest }: Props) {
    const ref = useRef<HTMLElement | null>(null);
    const counter = { value: 0 };
    const content = revealWords(children, counter);

    useLayoutEffect(() => {
        const element = ref.current;
        if (!element) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const words =
            element.querySelectorAll<HTMLElement>('.reveal-word-inner');
        if (!words.length) return;

        const context = gsap.context(() => {
            gsap.fromTo(
                words,
                { yPercent: 115, opacity: 0 },
                {
                    yPercent: 0,
                    opacity: 1,
                    duration: 0.85,
                    ease: 'power3.out',
                    stagger: 0.055,
                    scrollTrigger: {
                        trigger: element,
                        start: 'top 90%',
                        toggleActions: 'play none none reverse',
                    },
                },
            );
        }, element);

        return () => context.revert();
    }, []);

    return createElement(as, { ...rest, ref }, content);
}
