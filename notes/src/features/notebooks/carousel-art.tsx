import type { ReactNode } from "react";

/**
 * Illustrations for the Library carousel. Each fills its card edge to edge
 * (the viewBox is 240 x 220 and the picture is cropped to the card), with the
 * subject in the middle so it still reads when the card is squeezed to a sliver.
 */
const svg = (children: ReactNode) => (
	<svg
		viewBox="0 0 240 220"
		preserveAspectRatio="xMidYMid slice"
		className="size-full"
		aria-hidden
	>
		{children}
	</svg>
);

const shadow = (id: string, dy = 6, blur = 7, opacity = 0.28) => (
	<filter id={id} x="-30%" y="-30%" width="160%" height="170%">
		<feDropShadow
			dx="0"
			dy={dy}
			stdDeviation={blur}
			floodColor="#1b0a2e"
			floodOpacity={opacity}
		/>
	</filter>
);

/** Search: a lens held over a night landscape, magnifying a sunrise. */
const search = svg(
	<>
		<defs>
			<linearGradient id="sr-sky" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" style={{ stopColor: "#1e1b5e" }} />
				<stop offset="0.6" style={{ stopColor: "#4c3aa8" }} />
				<stop offset="1" style={{ stopColor: "#d0679a" }} />
			</linearGradient>
			<linearGradient id="sr-lens" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" style={{ stopColor: "#ffd9a8" }} />
				<stop offset="0.55" style={{ stopColor: "#ff9a7a" }} />
				<stop offset="1" style={{ stopColor: "#c14a8f" }} />
			</linearGradient>
			<radialGradient id="sr-sun" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0" style={{ stopColor: "#fff6d6" }} />
				<stop offset="0.5" style={{ stopColor: "#ffd37a" }} />
				<stop offset="1" style={{ stopColor: "#ffd37a", stopOpacity: 0 }} />
			</radialGradient>
			<clipPath id="sr-clip">
				<circle cx="112" cy="96" r="52" />
			</clipPath>
			{shadow("sr-sh", 8, 8, 0.4)}
		</defs>
		<rect width="240" height="220" fill="url(#sr-sky)" />
		{[
			[22, 24, 1.6],
			[58, 52, 1.1],
			[200, 30, 1.8],
			[214, 74, 1.2],
			[34, 120, 1],
			[190, 150, 1.4],
			[96, 14, 1.2],
		].map(([x, y, r]) => (
			<circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#fff" opacity="0.8" />
		))}
		<path
			d="M0 170 L40 140 L78 166 L124 128 L176 164 L212 142 L240 158 L240 220 L0 220Z"
			fill="#2a1f78"
			opacity="0.75"
		/>
		<path
			d="M0 190 L52 164 L100 188 L150 160 L204 186 L240 172 L240 220 L0 220Z"
			fill="#1a1450"
		/>
		<g clipPath="url(#sr-clip)">
			<rect x="60" y="44" width="104" height="104" fill="url(#sr-lens)" />
			<circle cx="112" cy="112" r="40" fill="url(#sr-sun)" />
			<circle cx="112" cy="112" r="15" fill="#fff3c9" />
			<path
				d="M56 124 Q82 100 112 116 T170 108 L170 150 L56 150Z"
				fill="#7d2f7d"
			/>
			<path
				d="M56 136 Q90 118 124 132 T172 126 L172 150 L56 150Z"
				fill="#3f1d63"
			/>
			<path
				d="M72 60 Q100 48 128 58"
				stroke="#fff"
				strokeOpacity="0.55"
				strokeWidth="5"
				fill="none"
				strokeLinecap="round"
			/>
		</g>
		<g filter="url(#sr-sh)">
			<circle
				cx="112"
				cy="96"
				r="52"
				fill="none"
				stroke="#f4e9ff"
				strokeWidth="9"
			/>
			<circle
				cx="112"
				cy="96"
				r="47.5"
				fill="none"
				stroke="#ffffff"
				strokeOpacity="0.35"
				strokeWidth="1.5"
			/>
			<path
				d="M150 134 L186 172"
				stroke="#7a52c8"
				strokeWidth="15"
				strokeLinecap="round"
			/>
			<path
				d="M150 134 L186 172"
				stroke="#a98bff"
				strokeWidth="5"
				strokeLinecap="round"
				transform="translate(-2 -2)"
			/>
		</g>
	</>,
);

/** Calendar: a sunrise over layered hills with a torn-off day page. */
const calendar = svg(
	<>
		<defs>
			<linearGradient id="ca-sky" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" style={{ stopColor: "#ff8a7a" }} />
				<stop offset="0.55" style={{ stopColor: "#ffb06a" }} />
				<stop offset="1" style={{ stopColor: "#ffe0a3" }} />
			</linearGradient>
			<radialGradient id="ca-glow" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0" style={{ stopColor: "#fff7d9", stopOpacity: 0.95 }} />
				<stop offset="1" style={{ stopColor: "#fff7d9", stopOpacity: 0 }} />
			</radialGradient>
			{shadow("ca-sh", 7, 6, 0.32)}
		</defs>
		<rect width="240" height="220" fill="url(#ca-sky)" />
		<circle cx="120" cy="120" r="96" fill="url(#ca-glow)" />
		<circle cx="120" cy="116" r="30" fill="#fff4cf" />
		<path
			d="M0 142 Q60 112 120 134 T240 124 L240 220 L0 220Z"
			fill="#f26b6b"
			opacity="0.85"
		/>
		<path d="M0 164 Q70 136 130 158 T240 148 L240 220 L0 220Z" fill="#c9456a" />
		<path d="M0 188 Q80 166 140 184 T240 176 L240 220 L0 220Z" fill="#7b2d6b" />
		<g transform="rotate(-6 120 110)" filter="url(#ca-sh)">
			<rect x="64" y="52" width="112" height="116" rx="14" fill="#fffaf3" />
			<path
				d="M64 66 a14 14 0 0 1 14 -14 h84 a14 14 0 0 1 14 14 v22 h-112z"
				fill="#e5484d"
			/>
			<rect x="88" y="42" width="8" height="22" rx="4" fill="#4a2540" />
			<rect x="144" y="42" width="8" height="22" rx="4" fill="#4a2540" />
			<text
				x="120"
				y="82"
				textAnchor="middle"
				fontSize="11"
				fontWeight="700"
				letterSpacing="2"
				fill="#ffe3df"
			>
				DECEMBER
			</text>
			<text
				x="120"
				y="140"
				textAnchor="middle"
				fontSize="52"
				fontWeight="800"
				fill="#3a2038"
			>
				11
			</text>
			<path d="M164 168 l12 -12 v12z" fill="#e8dccf" />
		</g>
	</>,
);

/** All notes: a fanned stack of written pages with a pencil, on a warm desk. */
const notes = svg(
	<>
		<defs>
			<linearGradient id="no-bg" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" style={{ stopColor: "#ff9ccf" }} />
				<stop offset="0.6" style={{ stopColor: "#e556c4" }} />
				<stop offset="1" style={{ stopColor: "#8a3ad1" }} />
			</linearGradient>
			<linearGradient id="no-pencil" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0" style={{ stopColor: "#ffd34e" }} />
				<stop offset="0.5" style={{ stopColor: "#ffe488" }} />
				<stop offset="1" style={{ stopColor: "#f0a91f" }} />
			</linearGradient>
			{shadow("no-sh", 8, 7, 0.35)}
		</defs>
		<rect width="240" height="220" fill="url(#no-bg)" />
		<circle cx="38" cy="40" r="46" fill="#fff" opacity="0.1" />
		<circle cx="214" cy="190" r="62" fill="#fff" opacity="0.09" />
		<g filter="url(#no-sh)">
			<rect
				x="58"
				y="34"
				width="112"
				height="140"
				rx="10"
				fill="#fde7f6"
				transform="rotate(-12 114 104)"
			/>
			<rect
				x="66"
				y="30"
				width="112"
				height="140"
				rx="10"
				fill="#fff0fa"
				transform="rotate(7 122 100)"
			/>
			<rect x="64" y="30" width="112" height="144" rx="10" fill="#fffafd" />
		</g>
		<rect x="80" y="50" width="58" height="9" rx="4.5" fill="#c23fa0" />
		{[72, 86, 100, 114, 128].map((y, i) => (
			<rect
				key={y}
				x="80"
				y={y}
				width={i === 4 ? 40 : 80 - (i % 2) * 14}
				height="5"
				rx="2.5"
				fill="#d9b9d6"
			/>
		))}
		<rect
			x="80"
			y="146"
			width="12"
			height="12"
			rx="3"
			fill="none"
			stroke="#c23fa0"
			strokeWidth="2"
		/>
		<path
			d="M83 152 l3 3 l5 -6"
			fill="none"
			stroke="#c23fa0"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
		/>
		<rect x="98" y="149" width="46" height="5" rx="2.5" fill="#d9b9d6" />
		<g transform="rotate(38 176 150)" filter="url(#no-sh)">
			<rect
				x="120"
				y="140"
				width="92"
				height="17"
				rx="3"
				fill="url(#no-pencil)"
			/>
			<path d="M212 140 l22 8.5 l-22 8.5z" fill="#f6d9b4" />
			<path d="M226 145.5 l8 3 l-8 3z" fill="#3a2038" />
			<rect x="120" y="140" width="14" height="17" rx="3" fill="#ff6b8a" />
			<rect x="134" y="140" width="5" height="17" fill="#c9cdd6" />
		</g>
	</>,
);

/** Books: a lamp-lit shelf of spines in varied heights and tones. */
const books = svg(
	<>
		<defs>
			<linearGradient id="bo-bg" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" style={{ stopColor: "#7a3a12" }} />
				<stop offset="1" style={{ stopColor: "#c8741f" }} />
			</linearGradient>
			<radialGradient id="bo-lamp" cx="0.5" cy="0" r="0.9">
				<stop offset="0" style={{ stopColor: "#ffe9a8", stopOpacity: 0.95 }} />
				<stop offset="1" style={{ stopColor: "#ffb347", stopOpacity: 0 }} />
			</radialGradient>
			{shadow("bo-sh", 3, 3, 0.35)}
		</defs>
		<rect width="240" height="220" fill="url(#bo-bg)" />
		<ellipse cx="120" cy="0" rx="150" ry="170" fill="url(#bo-lamp)" />
		<rect x="0" y="108" width="240" height="8" fill="#3d1c08" />
		<rect x="0" y="200" width="240" height="8" fill="#3d1c08" />
		<g filter="url(#bo-sh)">
			{(
				[
					[14, 22, 76, "#2d7a6b"],
					[38, 18, 80, "#f2c14e"],
					[62, 24, 70, "#d9534f"],
					[88, 16, 84, "#f7ead2"],
					[110, 26, 66, "#3f5fb4"],
					[138, 18, 78, "#e08a3c"],
					[160, 22, 72, "#8f3f8f"],
					[186, 20, 80, "#f2c14e"],
					[210, 22, 68, "#2d7a6b"],
				] as const
			).map(([x, w, h, c]) => (
				<g key={x}>
					<rect x={x} y={108 - h} width={w} height={h} rx="3" fill={c} />
					<rect
						x={x}
						y={108 - h}
						width={w}
						height="5"
						rx="2"
						fill="#fff"
						opacity="0.28"
					/>
					<rect
						x={x + 4}
						y={108 - h + 14}
						width={w - 8}
						height="3"
						rx="1.5"
						fill="#fff"
						opacity="0.55"
					/>
					<rect
						x={x + 4}
						y={108 - h + 22}
						width={w - 8}
						height="3"
						rx="1.5"
						fill="#fff"
						opacity="0.3"
					/>
				</g>
			))}
		</g>
		<g filter="url(#bo-sh)">
			<rect
				x="30"
				y="140"
				width="110"
				height="20"
				rx="3"
				fill="#f7ead2"
				transform="rotate(-3 85 150)"
			/>
			<rect
				x="30"
				y="138"
				width="110"
				height="6"
				rx="2"
				fill="#d9534f"
				transform="rotate(-3 85 150)"
			/>
			<path d="M146 200 l-30 -62 l62 -4 z" fill="#fffaf0" opacity="0.0" />
			<rect
				x="70"
				y="168"
				width="130"
				height="30"
				rx="3"
				fill="#3f5fb4"
				transform="rotate(2 135 183)"
			/>
			<rect
				x="76"
				y="172"
				width="118"
				height="5"
				rx="2.5"
				fill="#fff"
				opacity="0.4"
				transform="rotate(2 135 183)"
			/>
			<rect
				x="76"
				y="182"
				width="80"
				height="5"
				rx="2.5"
				fill="#fff"
				opacity="0.25"
				transform="rotate(2 135 183)"
			/>
		</g>
	</>,
);

/** Templates: floating page layouts over a soft grid. */
const templates = svg(
	<>
		<defs>
			<linearGradient id="te-bg" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" style={{ stopColor: "#2dd4a3" }} />
				<stop offset="0.55" style={{ stopColor: "#0f9b8e" }} />
				<stop offset="1" style={{ stopColor: "#0b5d6b" }} />
			</linearGradient>
			<pattern
				id="te-grid"
				width="20"
				height="20"
				patternUnits="userSpaceOnUse"
			>
				<path d="M20 0 H0 V20" fill="none" stroke="#fff" strokeOpacity="0.12" />
			</pattern>
			{shadow("te-sh", 8, 7, 0.32)}
		</defs>
		<rect width="240" height="220" fill="url(#te-bg)" />
		<rect width="240" height="220" fill="url(#te-grid)" />
		<g filter="url(#te-sh)">
			<g transform="rotate(-8 90 90)">
				<rect x="44" y="34" width="92" height="116" rx="10" fill="#e9fff8" />
				<rect x="54" y="44" width="72" height="20" rx="5" fill="#0f9b8e" />
				<rect x="54" y="72" width="34" height="34" rx="5" fill="#9fe8d2" />
				<rect x="94" y="72" width="32" height="14" rx="4" fill="#cdf5e9" />
				<rect x="94" y="92" width="32" height="14" rx="4" fill="#cdf5e9" />
				<rect x="54" y="114" width="72" height="6" rx="3" fill="#b6e9d9" />
				<rect x="54" y="126" width="50" height="6" rx="3" fill="#b6e9d9" />
			</g>
			<g transform="rotate(7 150 120)">
				<rect x="108" y="64" width="92" height="116" rx="10" fill="#ffffff" />
				<rect x="118" y="74" width="72" height="12" rx="4" fill="#ffb454" />
				<rect x="118" y="94" width="72" height="44" rx="6" fill="#eefaf6" />
				<path
					d="M124 130 l16 -18 l12 10 l16 -22 l16 20"
					fill="none"
					stroke="#0f9b8e"
					strokeWidth="3.5"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
				<rect x="118" y="146" width="34" height="22" rx="5" fill="#2dd4a3" />
				<rect x="156" y="146" width="34" height="22" rx="5" fill="#cdf5e9" />
			</g>
		</g>
		<circle cx="204" cy="40" r="9" fill="#ffb454" />
		<circle cx="28" cy="188" r="6" fill="#fff" opacity="0.5" />
	</>,
);

export const CAROUSEL_ART = { search, calendar, notes, books, templates };
