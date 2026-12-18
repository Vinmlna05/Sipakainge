import { usePage } from '@inertiajs/react';

export default function AppLogo() {
    const { name } = usePage().props;

    return (
        <>
            <div className="flex aspect-square size-8 shrink-0 items-center justify-center">
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 64 64"
                    className="size-8"
                    aria-hidden="true"
                >
                    <defs>
                        <linearGradient id="sipakaingeLogoGrad" x2="1" y2="1">
                            <stop stopColor="#ccdc41" />
                            <stop offset="1" stopColor="#1bab65" />
                        </linearGradient>
                    </defs>
                    <rect
                        width="64"
                        height="64"
                        rx="18"
                        fill="url(#sipakaingeLogoGrad)"
                    />
                    <path
                        d="M14 45 27 15h10l13 30h-9l-3-8H26l-3 8z"
                        fill="#102d25"
                    />
                    <path
                        d="M32 20v6m0 4v5m0 5v5"
                        stroke="#f1f7e8"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                    />
                    <circle cx="49" cy="16" r="5" fill="#fff" />
                </svg>
            </div>
            <div className="ml-1.5 grid flex-1 text-left leading-tight">
                <span className="truncate text-base font-extrabold tracking-wide text-[#102d25]">
                    {name === 'Laravel' ? 'SIPAKAINGE' : name}
                </span>
                <span className="truncate text-[13px] font-semibold tracking-wider text-[#566b61] uppercase">
                    Makassar Infra
                </span>
            </div>
        </>
    );
}
