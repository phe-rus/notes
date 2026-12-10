import { cn } from "@passui/react/cn";
import {
	type CSSProperties,
	type ReactNode,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import type { PaperDoc, PaperParty, PaperStyle } from "./paper-model";
import { SealCode, usePaperSeal } from "./paper-seal";

/** A4 at 96 dpi: the paper is laid out at this size, then scaled down to fit its pane. */
export const PAPER_WIDTH = 794;
export const PAPER_HEIGHT = 1123;

const MUTED = "#77716a";
const RULE = "#efebe4";
const INK = "#1f1d1a";

/**
 * The document as it prints: always light, always on A4. Three looks share one structure
 * (modern, classic with a coloured band, minimal); the accent colours the rules and the total.
 */
export function InvoicePaper({
	doc,
	style,
	logo,
}: {
	doc: PaperDoc;
	style: PaperStyle;
	logo: string;
}) {
	const { layout, accent, font } = style;
	const sealed = usePaperSeal(doc);
	const isReceipt = doc.kind === "receipt";
	const title = isReceipt ? "Receipt" : "Invoice";
	const headline = isReceipt
		? `${doc.total} paid${doc.date ? ` on ${doc.date}` : ""}`
		: `${doc.total} due ${doc.due || "on receipt"}`;

	return (
		<article
			className={cn(
				"invoice-paper relative isolate flex min-h-[1123px] w-[794px] flex-col bg-white text-[#1f1d1a] antialiased [&_dd]:m-0 [&_h1]:m-0 [&_h2]:m-0 [&_p]:text-[#1f1d1a]!",
				font === "serif" ? "font-serif" : "font-sans",
			)}
			style={
				{
					padding: layout === "minimal" ? "76px 80px 60px" : "68px 72px 56px",
				} as CSSProperties
			}
		>
			{layout === "classic" && (
				<div
					className="invoice-band absolute inset-x-0 top-0 h-3"
					style={{ background: accent }}
				/>
			)}

			<header
				className={cn(
					"flex items-start justify-between gap-8",
					layout === "classic" && "border-b-2 pb-8",
				)}
				style={layout === "classic" ? { borderColor: accent } : undefined}
			>
				<div className="flex flex-col gap-2">
					<h1
						className={cn(
							"leading-none tracking-tight",
							layout === "minimal"
								? "text-[32px] font-medium"
								: "text-[42px] font-semibold",
						)}
						style={{ color: layout === "modern" ? undefined : accent }}
					>
						{title}
					</h1>
					<span className="text-[14px]" style={{ color: MUTED }}>
						No. {doc.number || "—"}
					</span>
				</div>
				{logo ? (
					<img
						src={logo}
						alt=""
						className="max-h-[72px] max-w-[200px] object-contain"
					/>
				) : (
					doc.issuer.name && (
						<span className="max-w-[300px] text-right text-[20px] leading-tight font-semibold tracking-tight">
							{doc.issuer.name}
						</span>
					)
				)}
			</header>

			<section className="mt-10 grid grid-cols-2 gap-12 text-[14px] leading-[1.6]">
				<Party title="From" party={doc.issuer} />
				<Party
					title={isReceipt ? "Received from" : "Bill to"}
					party={doc.client}
				/>
			</section>

			<div className="mt-8 flex gap-10 text-[14px]">
				<Meta label={isReceipt ? "Date paid" : "Date of issue"}>
					{doc.date}
				</Meta>
				{doc.due && <Meta label="Date due">{doc.due}</Meta>}
			</div>

			<p
				className={cn(
					"mt-10 font-semibold tracking-tight",
					layout === "minimal" ? "text-[22px]" : "text-[26px]",
				)}
				style={{ color: INK }}
			>
				{headline}
			</p>

			<table className="mt-8 w-full border-collapse text-[14px]">
				<thead>
					<tr
						className="border-b text-left text-[12px]"
						style={{
							borderColor: layout === "minimal" ? "#e8e4dc" : accent,
							color: MUTED,
						}}
					>
						<th className="py-2.5 pr-4 font-medium">Description</th>
						<th className="w-[64px] py-2.5 pr-4 text-right font-medium">Qty</th>
						<th className="w-[120px] py-2.5 pr-4 text-right font-medium">
							{isReceipt ? "Price" : "Rate"}
						</th>
						<th className="w-[130px] py-2.5 text-right font-medium">Amount</th>
					</tr>
				</thead>
				<tbody>
					{doc.items.length === 0 ? (
						<tr>
							<td className="py-6" colSpan={4} style={{ color: MUTED }}>
								No items yet. Add them in the note and they appear here.
							</td>
						</tr>
					) : (
						doc.items.map((item, index) => (
							<tr
								// biome-ignore lint/suspicious/noArrayIndexKey: rows have no id, order is the identity
								key={index}
								className="align-top"
								style={{ borderBottom: `1px solid ${RULE}` }}
							>
								<td className="py-3.5 pr-4 whitespace-pre-wrap">
									{item.description || "—"}
								</td>
								<td className="py-3.5 pr-4 text-right tabular-nums">
									{item.qty}
								</td>
								<td className="py-3.5 pr-4 text-right tabular-nums">
									{item.price}
								</td>
								<td className="py-3.5 text-right tabular-nums">
									{item.amount}
								</td>
							</tr>
						))
					)}
				</tbody>
			</table>

			<div className="mt-6 ml-auto flex w-[320px] flex-col text-[14px]">
				{doc.totals.map((row) => (
					<div key={row.label} className="flex justify-between py-1.5">
						<span style={{ color: MUTED }}>{row.label}</span>
						<span className="tabular-nums">{row.value}</span>
					</div>
				))}
				<div
					className="mt-2 flex items-baseline justify-between border-t pt-3.5 text-[17px] font-semibold"
					style={{ borderColor: accent }}
				>
					<span>{isReceipt ? "Amount paid" : "Amount due"}</span>
					<span
						className="tabular-nums"
						style={{ color: layout === "minimal" ? undefined : accent }}
					>
						{doc.total}
					</span>
				</div>
			</div>

			{doc.payment && (
				<section className="mt-12 text-[14px] leading-[1.6]">
					<h2 className="mb-1 text-[12px] font-medium" style={{ color: MUTED }}>
						{doc.paymentTitle}
					</h2>
					<p className="whitespace-pre-wrap" style={{ color: INK }}>
						{doc.payment}
					</p>
				</section>
			)}

			<footer
				className="mt-auto pt-10 text-center text-[13px]"
				style={{ color: MUTED }}
			>
				<div
					className="flex items-center justify-between gap-6 border-t pt-5 text-left"
					style={{ borderColor: RULE }}
				>
					<span className="text-[15px]" style={{ color: INK }}>
						Thank you
					</span>
					{sealed && (
						<div className="flex items-center gap-4 text-[11px] leading-snug">
							<div className="text-right">
								<div className="uppercase tracking-wide">Check code</div>
								<div
									className="font-mono text-[15px] font-semibold"
									style={{ color: INK }}
								>
									{sealed.check_code}
								</div>
								<div className="mt-1 font-mono">
									Issued by {sealed.issuer_id}
								</div>
							</div>
							<SealCode sealed={sealed} ink={INK} size={116} />
						</div>
					)}
				</div>
			</footer>
		</article>
	);
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex flex-col gap-0.5">
			<span className="text-[12px]" style={{ color: MUTED }}>
				{label}
			</span>
			<span className="font-medium">{children || "—"}</span>
		</div>
	);
}

function Party({ title, party }: { title: string; party: PaperParty }) {
	return (
		<div>
			<h2 className="mb-1 text-[12px] font-medium" style={{ color: MUTED }}>
				{title}
			</h2>
			<p className="font-semibold" style={{ color: INK }}>
				{party.name || "—"}
			</p>
			{party.lines.map((line) => (
				<p key={line} style={{ color: INK }}>
					{line}
				</p>
			))}
		</div>
	);
}

/** The A4 page scaled to fit its pane, resting on a soft shadow. */
export function PaperPreview(props: Parameters<typeof InvoicePaper>[0]) {
	const frame = useRef<HTMLDivElement>(null);
	const page = useRef<HTMLDivElement>(null);
	const [scale, setScale] = useState(0.7);
	const [height, setHeight] = useState(PAPER_HEIGHT);

	useLayoutEffect(() => {
		const outer = frame.current;
		const inner = page.current;
		if (!outer || !inner) return;
		const fit = () => {
			setScale(Math.min(1, (outer.clientWidth - 64) / PAPER_WIDTH));
			setHeight(inner.offsetHeight);
		};
		fit();
		const observer = new ResizeObserver(fit);
		observer.observe(outer);
		observer.observe(inner);

		return () => observer.disconnect();
	}, []);

	return (
		<div
			ref={frame}
			className="paper-frame flex w-full justify-center px-8 py-10"
		>
			<div
				className="paper-scale overflow-hidden rounded-sm shadow-[0_1px_3px_rgba(0,0,0,0.06),0_28px_64px_rgba(70,45,10,0.16)]"
				style={{ width: PAPER_WIDTH * scale, height: height * scale }}
			>
				<div
					ref={page}
					className="paper-sheet"
					style={{
						transform: `scale(${scale})`,
						transformOrigin: "top left",
						width: PAPER_WIDTH,
					}}
				>
					<InvoicePaper {...props} />
				</div>
			</div>
		</div>
	);
}
