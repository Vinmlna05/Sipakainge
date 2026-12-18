import RevealTitle from '@/components/reveal-title';

export default function Heading({
    title,
    description,
    variant = 'default',
}: {
    title: string;
    description?: string;
    variant?: 'default' | 'small';
}) {
    return (
        <header className={variant === 'small' ? '' : 'mb-8 space-y-0.5'}>
            <RevealTitle
                as="h2"
                className={
                    variant === 'small'
                        ? 'mb-0.5 text-lg font-medium'
                        : 'text-2xl font-semibold tracking-tight'
                }
            >
                {title}
            </RevealTitle>
            {description && (
                <p className="text-base text-muted-foreground">{description}</p>
            )}
        </header>
    );
}
