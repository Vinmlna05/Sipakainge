export default function LoginIllustration() {
    return (
        <svg
            viewBox="0 0 1040 600"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full select-none"
        >
            <defs>
                {/* Continuous Studio Backdrop (#ccdc41 -> #1bab65) across entire container */}
                <linearGradient
                    id="skyBackdrop"
                    x1="0"
                    y1="0"
                    x2="1040"
                    y2="600"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#dff06e" />
                    <stop offset="45%" stopColor="#7cd057" />
                    <stop offset="100%" stopColor="#1bab65" />
                </linearGradient>

                <radialGradient
                    id="sunGlow"
                    cx="0"
                    cy="0"
                    r="1"
                    gradientUnits="userSpaceOnUse"
                    gradientTransform="translate(260 140) rotate(90) scale(260 360)"
                >
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </radialGradient>

                {/* Asphalt & Curb */}
                <linearGradient
                    id="asphaltGrad"
                    x1="40"
                    y1="300"
                    x2="960"
                    y2="540"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#334155" />
                    <stop offset="55%" stopColor="#1e293b" />
                    <stop offset="100%" stopColor="#0f172a" />
                </linearGradient>

                <linearGradient
                    id="freshAsphaltGrad"
                    x1="210"
                    y1="365"
                    x2="600"
                    y2="510"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#1e293b" />
                    <stop offset="100%" stopColor="#0b1324" />
                </linearGradient>

                <linearGradient
                    id="sidewalkTop"
                    x1="0"
                    y1="260"
                    x2="1040"
                    y2="420"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#f8fafc" />
                    <stop offset="100%" stopColor="#dbe9e1" />
                </linearGradient>

                <linearGradient
                    id="curbDepth"
                    x1="0"
                    y1="420"
                    x2="1040"
                    y2="600"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#125537" />
                    <stop offset="100%" stopColor="#0b3823" />
                </linearGradient>

                {/* Machinery & Brand Gradients */}
                <linearGradient id="machineLime" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#d9eb4e" />
                    <stop offset="100%" stopColor="#1bab65" />
                </linearGradient>

                <linearGradient id="rollerDrum" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e2e8f0" />
                    <stop offset="45%" stopColor="#94a3b8" />
                    <stop offset="100%" stopColor="#475569" />
                </linearGradient>

                <linearGradient id="cabGlass" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#e0f2fe" />
                    <stop offset="100%" stopColor="#7dd3fc" />
                </linearGradient>

                <linearGradient id="coneGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fb923c" />
                    <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>

                <linearGradient id="treeCrownA" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8ce063" />
                    <stop offset="100%" stopColor="#168d53" />
                </linearGradient>

                <linearGradient id="treeCrownB" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5dc86f" />
                    <stop offset="100%" stopColor="#126e41" />
                </linearGradient>

                <filter
                    id="dropSoft"
                    x="-20%"
                    y="-20%"
                    width="145%"
                    height="145%"
                >
                    <feDropShadow
                        dx="0"
                        dy="10"
                        stdDeviation="8"
                        floodColor="#09291a"
                        floodOpacity="0.24"
                    />
                </filter>

                <filter
                    id="pinGlow"
                    x="-30%"
                    y="-30%"
                    width="160%"
                    height="160%"
                >
                    <feDropShadow
                        dx="0"
                        dy="6"
                        stdDeviation="6"
                        floodColor="#0f3d28"
                        floodOpacity="0.28"
                    />
                </filter>
            </defs>

            {/* Full-Width Studio Gradient Wall */}
            <rect width="1040" height="600" fill="url(#skyBackdrop)" />
            <rect width="1040" height="600" fill="url(#sunGlow)" />

            {/* Soft Distant City Skyline Silhouettes */}
            <g opacity="0.15" fill="#0d442b">
                <rect x="34" y="138" width="42" height="145" rx="6" />
                <rect x="86" y="102" width="54" height="181" rx="6" />
                <rect x="150" y="152" width="38" height="131" rx="6" />
                <rect x="200" y="88" width="60" height="195" rx="8" />
                <rect x="272" y="128" width="46" height="155" rx="6" />
                <rect x="330" y="110" width="52" height="173" rx="6" />
                <rect x="394" y="145" width="44" height="138" rx="6" />
                <rect x="452" y="96" width="58" height="187" rx="8" />
                <path d="M530 220 C544 166 566 138 584 128 C576 168 574 198 578 220 Z" />
                <rect x="640" y="124" width="50" height="160" rx="6" />
                <rect x="740" y="96" width="64" height="188" rx="8" />
                <rect x="860" y="132" width="48" height="152" rx="6" />
                <rect x="940" y="110" width="62" height="174" rx="8" />
            </g>

            {/* Soft Horizon Grass / Park Strip */}
            <path
                d="M0 268 Q260 242 540 264 T1040 256 L1040 360 L0 360 Z"
                fill="#166941"
                opacity="0.3"
            />

            {/* Continuous Bottom Base */}
            <path
                d="M0 398 L1040 370 L1040 600 L0 600 Z"
                fill="url(#curbDepth)"
            />

            {/* Continuous Far Sidewalk */}
            <path
                d="M-20 302 L1060 252 L1060 306 L-20 356 Z"
                fill="url(#sidewalkTop)"
            />
            <path d="M-20 356 L1060 306 L1060 318 L-20 368 Z" fill="#b8cdc1" />

            {/* Street Trees along Far Sidewalk (positioned cleanly in left scene) */}
            <g filter="url(#dropSoft)">
                <rect
                    x="64"
                    y="252"
                    width="10"
                    height="58"
                    rx="5"
                    fill="#4e372c"
                />
                <circle cx="69" cy="232" r="32" fill="url(#treeCrownA)" />
                <circle cx="88" cy="242" r="22" fill="url(#treeCrownB)" />
                <circle cx="50" cy="244" r="20" fill="url(#treeCrownB)" />

                <rect
                    x="174"
                    y="246"
                    width="9"
                    height="54"
                    rx="4.5"
                    fill="#4e372c"
                />
                <circle cx="178" cy="228" r="26" fill="url(#treeCrownB)" />
                <circle cx="194" cy="236" r="18" fill="url(#treeCrownA)" />

                <rect
                    x="498"
                    y="226"
                    width="10"
                    height="58"
                    rx="5"
                    fill="#4e372c"
                />
                <circle cx="503" cy="206" r="30" fill="url(#treeCrownA)" />
                <circle cx="522" cy="216" r="20" fill="url(#treeCrownB)" />
            </g>

            {/* Modern Streetlamps */}
            <g>
                <path
                    d="M126 322 V190 Q126 176 140 176 H158"
                    stroke="#f1f5f9"
                    strokeWidth="5"
                    strokeLinecap="round"
                    fill="none"
                />
                <rect
                    x="150"
                    y="172"
                    width="18"
                    height="6"
                    rx="3"
                    fill="#0f172a"
                />
                <ellipse
                    cx="159"
                    cy="181"
                    rx="12"
                    ry="4"
                    fill="#ccdc41"
                    opacity="0.7"
                />

                <path
                    d="M398 310 V182 Q398 168 412 168 H430"
                    stroke="#f1f5f9"
                    strokeWidth="5"
                    strokeLinecap="round"
                    fill="none"
                />
                <rect
                    x="422"
                    y="164"
                    width="18"
                    height="6"
                    rx="3"
                    fill="#0f172a"
                />
                <ellipse
                    cx="431"
                    cy="173"
                    rx="12"
                    ry="4"
                    fill="#ccdc41"
                    opacity="0.7"
                />
            </g>

            {/* Continuous Main Asphalt Highway Surface */}
            <path
                d="M-20 368 L1060 318 L1060 508 L-20 568 Z"
                fill="url(#asphaltGrad)"
            />

            {/* Freshly Paved / Repaired Lane Strip (Left-Center Work Zone) */}
            <path
                d="M205 434 L570 416 L580 498 L215 520 Z"
                fill="url(#freshAsphaltGrad)"
                opacity="0.9"
            />
            <path
                d="M205 434 L570 416"
                stroke="#ccdc41"
                strokeWidth="2.5"
                strokeDasharray="10 8"
                opacity="0.75"
            />

            {/* White Dashed Center Road Markings */}
            <g
                stroke="#f8fafc"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.9"
            >
                <line x1="22" y1="456" x2="72" y2="453" />
                <line x1="112" y1="451" x2="162" y2="448" />
                <line x1="202" y1="446" x2="246" y2="444" opacity="0.35" />
                <line x1="518" y1="429" x2="568" y2="426" />
                <line x1="940" y1="406" x2="996" y2="403" />
            </g>

            {/* Continuous Near Sidewalk / Foreground Curb */}
            <path d="M-20 554 L1060 494 L1060 546 L-20 600 Z" fill="#dbe9e1" />
            <path d="M-20 554 L1060 494 L1060 502 L-20 562 Z" fill="#94b5a3" />

            {/* 3D Road Roller (Compacting Fresh Asphalt) */}
            <g filter="url(#dropSoft)" transform="translate(76, 306)">
                <ellipse
                    cx="112"
                    cy="118"
                    rx="96"
                    ry="16"
                    fill="#071322"
                    opacity="0.48"
                />
                <circle cx="52" cy="90" r="27" fill="#0f172a" />
                <circle cx="52" cy="90" r="14" fill="#cbd5e1" />
                <circle cx="52" cy="90" r="6" fill="#475569" />
                <path
                    d="M28 52 C28 42 36 36 46 36 H134 C144 36 150 44 150 54 V84 H36 C30 84 28 78 28 72 Z"
                    fill="url(#machineLime)"
                />
                <rect
                    x="38"
                    y="48"
                    width="34"
                    height="18"
                    rx="4"
                    fill="#0f3d28"
                    opacity="0.55"
                />
                <path d="M72 36 L82 4 H132 L138 36 Z" fill="#ffffff" />
                <path d="M84 10 H126 L130 34 H78 Z" fill="url(#cabGlass)" />
                <rect
                    x="99"
                    y="-3"
                    width="14"
                    height="8"
                    rx="4"
                    fill="#fb923c"
                />
                <path
                    d="M138 56 L174 74"
                    stroke="#334155"
                    strokeWidth="12"
                    strokeLinecap="round"
                />
                <ellipse
                    cx="182"
                    cy="90"
                    rx="28"
                    ry="28"
                    fill="url(#rollerDrum)"
                />
                <ellipse cx="182" cy="90" rx="18" ry="18" fill="#64748b" />
                <circle cx="182" cy="90" r="7" fill="#e2e8f0" />
            </g>

            {/* Striped Roadwork Safety Barrier */}
            <g filter="url(#dropSoft)" transform="translate(320, 336)">
                <ellipse
                    cx="52"
                    cy="56"
                    rx="50"
                    ry="7"
                    fill="#071322"
                    opacity="0.4"
                />
                <path
                    d="M18 16 L10 54 M86 16 L94 54"
                    stroke="#e2e8f0"
                    strokeWidth="6"
                    strokeLinecap="round"
                />
                <rect
                    x="4"
                    y="8"
                    width="96"
                    height="22"
                    rx="5"
                    fill="#ffffff"
                />
                <path
                    d="M16 8 L28 8 L18 30 L6 30 Z M42 8 L54 8 L44 30 L32 30 Z M68 8 L80 8 L70 30 L58 30 Z"
                    fill="#1bab65"
                />
                <circle cx="18" cy="5" r="4" fill="#ccdc41" />
                <circle cx="86" cy="5" r="4" fill="#ccdc41" />
            </g>

            {/* Worker 1 (Civil Engineer with Digital Tablet) */}
            <g filter="url(#dropSoft)" transform="translate(272, 360)">
                <ellipse
                    cx="26"
                    cy="116"
                    rx="22"
                    ry="7"
                    fill="#071322"
                    opacity="0.42"
                />
                <rect
                    x="13"
                    y="72"
                    width="11"
                    height="36"
                    rx="5"
                    fill="#1e3a8a"
                />
                <rect
                    x="28"
                    y="72"
                    width="11"
                    height="36"
                    rx="5"
                    fill="#2548a8"
                />
                <rect
                    x="10"
                    y="102"
                    width="15"
                    height="10"
                    rx="5"
                    fill="#0f172a"
                />
                <rect
                    x="27"
                    y="102"
                    width="15"
                    height="10"
                    rx="5"
                    fill="#0f172a"
                />
                <rect
                    x="9"
                    y="34"
                    width="34"
                    height="44"
                    rx="12"
                    fill="#f8fafc"
                />
                <path
                    d="M11 36 H41 V74 C41 77 38 79 34 79 H18 C14 79 11 77 11 74 Z"
                    fill="#ccdc41"
                />
                <rect
                    x="11"
                    y="56"
                    width="30"
                    height="4"
                    fill="#ffffff"
                    opacity="0.9"
                />
                <rect
                    x="11"
                    y="65"
                    width="30"
                    height="4"
                    fill="#ffffff"
                    opacity="0.9"
                />
                <path
                    d="M12 44 C6 54 10 62 18 62"
                    stroke="#f8fafc"
                    strokeWidth="9"
                    strokeLinecap="round"
                    fill="none"
                />
                <path
                    d="M40 44 C46 54 42 62 34 62"
                    stroke="#f8fafc"
                    strokeWidth="9"
                    strokeLinecap="round"
                    fill="none"
                />
                <rect
                    x="15"
                    y="52"
                    width="24"
                    height="17"
                    rx="3.5"
                    fill="#0f172a"
                />
                <rect
                    x="17.5"
                    y="54.5"
                    width="19"
                    height="12"
                    rx="2"
                    fill="#1bab65"
                />
                <path
                    d="M20 62 L26 58 L33 60"
                    stroke="#ccdc41"
                    strokeWidth="2"
                    strokeLinecap="round"
                    fill="none"
                />
                <circle cx="26" cy="20" r="13" fill="#f3c6a5" />
                <circle cx="22" cy="20" r="1.6" fill="#0f172a" />
                <circle cx="30" cy="20" r="1.6" fill="#0f172a" />
                <path
                    d="M22 25 Q26 28 30 25"
                    stroke="#7c4a2d"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    fill="none"
                />
                <path
                    d="M12 17 C12 7 18 2 26 2 C34 2 40 7 40 17 Z"
                    fill="#ffffff"
                />
                <rect
                    x="9"
                    y="15"
                    width="34"
                    height="5"
                    rx="2.5"
                    fill="#e2e8f0"
                />
                <rect
                    x="23"
                    y="2"
                    width="6"
                    height="12"
                    rx="3"
                    fill="#1bab65"
                />
            </g>

            {/* Worker 2 (Site Technician) */}
            <g filter="url(#dropSoft)" transform="translate(422, 372)">
                <ellipse
                    cx="26"
                    cy="112"
                    rx="22"
                    ry="7"
                    fill="#071322"
                    opacity="0.42"
                />
                <rect
                    x="13"
                    y="68"
                    width="11"
                    height="36"
                    rx="5"
                    fill="#1e293b"
                />
                <rect
                    x="28"
                    y="68"
                    width="11"
                    height="36"
                    rx="5"
                    fill="#334155"
                />
                <rect
                    x="10"
                    y="98"
                    width="15"
                    height="10"
                    rx="5"
                    fill="#0f172a"
                />
                <rect
                    x="27"
                    y="98"
                    width="15"
                    height="10"
                    rx="5"
                    fill="#0f172a"
                />
                <rect
                    x="9"
                    y="32"
                    width="34"
                    height="42"
                    rx="12"
                    fill="#f8fafc"
                />
                <path
                    d="M11 34 H41 V70 C41 73 38 75 34 75 H18 C14 75 11 73 11 70 Z"
                    fill="#1bab65"
                />
                <rect x="11" y="54" width="30" height="4" fill="#ccdc41" />
                <rect
                    x="11"
                    y="62"
                    width="30"
                    height="4"
                    fill="#ffffff"
                    opacity="0.9"
                />
                <path
                    d="M12 40 C4 48 6 58 10 64"
                    stroke="#f8fafc"
                    strokeWidth="9"
                    strokeLinecap="round"
                    fill="none"
                />
                <path
                    d="M40 40 C48 46 50 56 46 64"
                    stroke="#f8fafc"
                    strokeWidth="9"
                    strokeLinecap="round"
                    fill="none"
                />
                <circle cx="26" cy="18" r="13" fill="#eab38f" />
                <circle cx="22" cy="18" r="1.6" fill="#0f172a" />
                <circle cx="30" cy="18" r="1.6" fill="#0f172a" />
                <path
                    d="M22 23 Q26 26 30 23"
                    stroke="#7c4a2d"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    fill="none"
                />
                <path
                    d="M12 15 C12 5 18 0 26 0 C34 0 40 5 40 15 Z"
                    fill="#ccdc41"
                />
                <rect
                    x="9"
                    y="13"
                    width="34"
                    height="5"
                    rx="2.5"
                    fill="#b4c632"
                />
            </g>

            {/* 3D Traffic Cones */}
            <g filter="url(#dropSoft)">
                <g transform="translate(226, 466)">
                    <ellipse
                        cx="14"
                        cy="30"
                        rx="14"
                        ry="5"
                        fill="#071322"
                        opacity="0.45"
                    />
                    <rect
                        x="2"
                        y="24"
                        width="24"
                        height="6"
                        rx="3"
                        fill="#ea580c"
                    />
                    <path
                        d="M6 25 L12 2 C13 0 15 0 16 2 L22 25 Z"
                        fill="url(#coneGrad)"
                    />
                    <path d="M8.5 16 H19.5 L18.2 11 H9.8 Z" fill="#ffffff" />
                </g>

                <g transform="translate(356, 456)">
                    <ellipse
                        cx="14"
                        cy="30"
                        rx="14"
                        ry="5"
                        fill="#071322"
                        opacity="0.45"
                    />
                    <rect
                        x="2"
                        y="24"
                        width="24"
                        height="6"
                        rx="3"
                        fill="#ea580c"
                    />
                    <path
                        d="M6 25 L12 2 C13 0 15 0 16 2 L22 25 Z"
                        fill="url(#coneGrad)"
                    />
                    <path d="M8.5 16 H19.5 L18.2 11 H9.8 Z" fill="#ffffff" />
                </g>

                <g transform="translate(486, 444)">
                    <ellipse
                        cx="14"
                        cy="30"
                        rx="14"
                        ry="5"
                        fill="#071322"
                        opacity="0.45"
                    />
                    <rect
                        x="2"
                        y="24"
                        width="24"
                        height="6"
                        rx="3"
                        fill="#ea580c"
                    />
                    <path
                        d="M6 25 L12 2 C13 0 15 0 16 2 L22 25 Z"
                        fill="url(#coneGrad)"
                    />
                    <path d="M8.5 16 H19.5 L18.2 11 H9.8 Z" fill="#ffffff" />
                </g>
            </g>

            {/* Floating Smart-City Location Pin */}
            <g filter="url(#pinGlow)" transform="translate(272, 224)">
                <path
                    d="M26 0 C11.6 0 0 11.6 0 26 C0 44.5 26 66 26 66 C26 66 52 44.5 52 26 C52 11.6 40.4 0 26 0 Z"
                    fill="#ffffff"
                />
                <circle cx="26" cy="25" r="14" fill="url(#machineLime)" />
                <path
                    d="M20 25 L24.5 29.5 L33 20.5"
                    stroke="#0f172a"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                />
            </g>
        </svg>
    );
}
