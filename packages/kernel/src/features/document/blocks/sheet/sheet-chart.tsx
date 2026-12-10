import type { ChartData, ChartKind } from "./sheet-model";

const PALETTE = [
	"#c2456b",
	"#3b7dd8",
	"#2f9e63",
	"#d98b1f",
	"#8a63c9",
	"#4aa3a2",
];

const W = 360;
const H = 210;
const LEFT = 44;
const RIGHT = 12;
const TOP = 12;
const BOTTOM = 36;

/** A step for axis marks that reads well: 1, 2, 5 times a power of ten. */
function niceStep(raw: number) {
	if (raw <= 0) return 1;
	const power = 10 ** Math.floor(Math.log10(raw));
	const f = raw / power;

	return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * power;
}

const short = (n: number) =>
	Math.abs(n) >= 1e6
		? `${+(n / 1e6).toFixed(1)}M`
		: Math.abs(n) >= 1e3
			? `${+(n / 1e3).toFixed(1)}k`
			: String(+n.toFixed(2));

/** A chart drawn from a sheet's numbers: bars, lines or a pie. Plain SVG, so it needs nothing else. */
export function SheetChart({
	kind,
	data,
}: {
	kind: ChartKind;
	data: ChartData;
}) {
	const { labels, series } = data;
	if (!labels.length || !series.length)
		return (
			<p className="grid h-full place-items-center text-caption text-label-tertiary">
				Nothing to draw: select numbers first.
			</p>
		);

	if (kind === "pie") {
		const values = series[0].values.map((v) => Math.max(0, v));
		const total = values.reduce((a, b) => a + b, 0) || 1;
		let angle = -Math.PI / 2;
		const cx = 100;
		const cy = H / 2;
		const radius = 80;

		return (
			<svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img">
				<title>{`${kind} chart`}</title>
				{values.map((v, i) => {
					const sweep = (v / total) * Math.PI * 2;
					const start = angle;
					angle += sweep;
					if (v === 0) return null;
					if (sweep >= Math.PI * 2 - 1e-6)
						return (
							<circle
								key={labels[i] + i}
								cx={cx}
								cy={cy}
								r={radius}
								fill={PALETTE[i % PALETTE.length]}
							/>
						);
					const [x1, y1] = [
						cx + radius * Math.cos(start),
						cy + radius * Math.sin(start),
					];
					const [x2, y2] = [
						cx + radius * Math.cos(angle),
						cy + radius * Math.sin(angle),
					];

					return (
						<path
							key={labels[i] + i}
							d={`M${cx},${cy} L${x1},${y1} A${radius},${radius} 0 ${sweep > Math.PI ? 1 : 0} 1 ${x2},${y2} Z`}
							fill={PALETTE[i % PALETTE.length]}
							stroke="var(--color-paper, #fff)"
							strokeWidth="1.5"
						/>
					);
				})}
				{labels.slice(0, 9).map((label, i) => (
					<g key={label + i} transform={`translate(205, ${22 + i * 20})`}>
						<rect
							width="10"
							height="10"
							rx="2"
							fill={PALETTE[i % PALETTE.length]}
						/>
						<text
							x="16"
							y="9"
							fontSize="11"
							className="fill-current text-label-secondary"
						>
							{label.length > 14 ? `${label.slice(0, 13)}…` : label} ·{" "}
							{Math.round(((values[i] ?? 0) / total) * 100)}%
						</text>
					</g>
				))}
			</svg>
		);
	}

	const all = series.flatMap((s) => s.values);
	const lo = Math.min(0, ...all);
	const hi = Math.max(0, ...all, lo + 1);
	const step = niceStep((hi - lo) / 4);
	const top = Math.ceil(hi / step) * step;
	const bottom = Math.floor(lo / step) * step;
	const span = top - bottom || 1;
	const plotW = W - LEFT - RIGHT;
	const plotH = H - TOP - BOTTOM;
	const y = (v: number) => TOP + plotH - ((v - bottom) / span) * plotH;
	const band = plotW / labels.length;
	const ticks: number[] = [];
	for (let t = bottom; t <= top + 1e-9; t += step) ticks.push(t);
	const every = Math.ceil(labels.length / 8);

	return (
		<svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img">
			<title>{`${kind} chart`}</title>
			{ticks.map((t) => (
				<g key={t}>
					<line
						x1={LEFT}
						x2={W - RIGHT}
						y1={y(t)}
						y2={y(t)}
						className="stroke-current text-separator"
						strokeWidth={t === 0 ? 1 : 0.5}
					/>
					<text
						x={LEFT - 6}
						y={y(t) + 3.5}
						fontSize="10"
						textAnchor="end"
						className="fill-current text-label-tertiary"
					>
						{short(t)}
					</text>
				</g>
			))}
			{labels.map((label, i) =>
				i % every === 0 ? (
					<text
						key={label + i}
						x={LEFT + band * i + band / 2}
						y={H - BOTTOM + 14}
						fontSize="10"
						textAnchor="middle"
						className="fill-current text-label-secondary"
					>
						{label.length > 9 ? `${label.slice(0, 8)}…` : label}
					</text>
				) : null,
			)}
			{kind === "bar" &&
				series.map((s, k) => {
					const width = (band * 0.8) / series.length;

					return s.values.map((v, i) => (
						<rect
							key={`${k}-${labels[i]}-${i}`}
							x={LEFT + band * i + band * 0.1 + width * k}
							y={Math.min(y(v), y(0))}
							width={Math.max(1, width - 1)}
							height={Math.abs(y(v) - y(0))}
							rx="1.5"
							fill={PALETTE[k % PALETTE.length]}
						/>
					));
				})}
			{kind === "line" &&
				series.map((s, k) => (
					<g key={s.name + k}>
						<polyline
							fill="none"
							stroke={PALETTE[k % PALETTE.length]}
							strokeWidth="2"
							strokeLinejoin="round"
							points={s.values
								.map((v, i) => `${LEFT + band * i + band / 2},${y(v)}`)
								.join(" ")}
						/>
						{s.values.map((v, i) => (
							<circle
								key={`${k}-${labels[i]}-${i}`}
								cx={LEFT + band * i + band / 2}
								cy={y(v)}
								r="2.5"
								fill={PALETTE[k % PALETTE.length]}
							/>
						))}
					</g>
				))}
			{series.length > 1 &&
				series.map((s, k) => (
					<g
						key={s.name + k}
						transform={`translate(${LEFT + k * 80}, ${H - 8})`}
					>
						<rect
							y="-8"
							width="8"
							height="8"
							rx="2"
							fill={PALETTE[k % PALETTE.length]}
						/>
						<text
							x="12"
							fontSize="10"
							className="fill-current text-label-secondary"
						>
							{s.name.length > 10 ? `${s.name.slice(0, 9)}…` : s.name}
						</text>
					</g>
				))}
		</svg>
	);
}
