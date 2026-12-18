export type MetricColumn = {
    label: string;
    value: number | string;
    hint?: string;
    dotColor?: string;
};

export default function MetricStrip({ items }: { items: MetricColumn[] }) {
    return (
        <div className="mx-3 -mt-6 grid grid-cols-2 gap-1 rounded-[28px] border border-white/80 bg-white/90 p-1.5 shadow-[0_34px_80px_-42px_rgba(16,45,37,0.5)] backdrop-blur-xl sm:mx-6 sm:grid-cols-4 sm:p-2">
            {items.map((item) => (
                <div
                    key={item.label}
                    className="group relative overflow-hidden rounded-[22px] px-4 py-3.5 transition-colors duration-300 hover:bg-[#f3f6ec] sm:px-5 sm:py-4"
                >
                    <div className="flex items-center gap-2 text-[12px] font-medium text-[#6d7f75]">
                        {item.dotColor && (
                            <span
                                className="size-2 shrink-0 rounded-full"
                                style={{
                                    backgroundColor: item.dotColor,
                                    boxShadow: `0 0 0 4px ${item.dotColor}1f`,
                                }}
                            />
                        )}
                        <span className="truncate">{item.label}</span>
                    </div>
                    <p className="mt-2 text-[32px] leading-none font-extrabold tracking-[-0.055em] text-[#12261f] tabular-nums sm:text-[38px]">
                        {item.value}
                    </p>
                    {item.hint && (
                        <p className="mt-2 line-clamp-2 text-[11px] leading-snug text-[#7d8e84]">
                            {item.hint}
                        </p>
                    )}
                </div>
            ))}
        </div>
    );
}
