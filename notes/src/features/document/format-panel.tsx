import { TextBoldIcon } from "@passui/icons/text-bold";
import { cn } from "@passui/react/cn";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { BlockType } from "@/features/document/document";
import {
	FONTS,
	SPACINGS,
	setTypography,
	useTypography,
} from "@/features/document/typography";

/** What is selected in the note right now. */
export type FormatState = {
	bold: boolean;
	italic: boolean;
	underline: boolean;
	strikethrough: boolean;
	block: BlockType | string;
};

type Props = {
	on: FormatState;
	onBlock: (type: BlockType) => void;
	onMark: (format: "bold" | "italic" | "underline" | "strikethrough") => void;
	/** The list and quote blocks, drawn by the toolbar. */
	blocks: ReactNode;
};

/** A choice on a row. The accent pill glides to whichever is chosen. */
function Tile({
	id,
	chosen,
	label,
	onClick,
	className,
	children,
}: {
	id: string;
	chosen: boolean;
	label: string;
	onClick: () => void;
	className?: string;
	children: ReactNode;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			aria-pressed={chosen}
			onMouseDown={(event) => event.preventDefault()}
			onClick={onClick}
			className={cn(
				"relative grid shrink-0 place-items-center rounded-2xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent/70",
				chosen ? "text-white" : "text-label hover:bg-fill/70",
				className,
			)}
		>
			{chosen && (
				<motion.span
					layoutId={id}
					aria-hidden
					className="absolute inset-0 rounded-2xl bg-accent shadow-[0_6px_16px_-6px_var(--color-accent)]"
					transition={{ type: "spring", stiffness: 520, damping: 38 }}
				/>
			)}
			<span className="relative grid place-items-center gap-0.5">
				{children}
			</span>
		</button>
	);
}

/** A caption over a row, in the quiet small caps of a specimen sheet. */
function Row({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className="grid gap-1.5">
			<h3 className="px-1 text-caption2 font-medium tracking-wide text-label-tertiary uppercase">
				{title}
			</h3>
			{children}
		</section>
	);
}

/** Paragraphs drawn as bars: more air between them, taller lines. */
function SpacingGlyph({ gap, lines }: { gap: number; lines: number }) {
	const rows: number[] = [];
	let y = 2;
	for (let p = 0; p < 2; p++) {
		for (let l = 0; l < lines; l++) {
			rows.push(y);
			y += 4;
		}
		y += gap;
	}

	return (
		<svg
			width="30"
			height="26"
			viewBox="0 0 30 26"
			aria-hidden
			className="overflow-visible"
		>
			{rows.map((top, i) => (
				<rect
					key={top}
					x="3"
					y={top}
					width={i % lines === lines - 1 ? 16 : 24}
					height="2"
					rx="1"
					fill="currentColor"
				/>
			))}
		</svg>
	);
}

const STYLE_TILES: Array<[string, BlockType, string]> = [
	["Title", "title", "text-2xl font-semibold tracking-tight"],
	["Heading", "heading", "text-xl font-bold"],
	["Subhead", "subheading", "text-base font-bold"],
	["Body", "body", "text-xl font-normal"],
	["Mono", "code", "font-mono text-lg"],
];

/**
 * The Format panel: a small type specimen sheet. Each style shows as it will
 * look, fonts show in their own faces, spacing is drawn, and the accent pill
 * slides between choices.
 */
export function FormatPanel({ on, onBlock, onMark, blocks }: Props) {
	const typography = useTypography();

	return (
		<div className="grid gap-3 p-1">
			<Row title="Style">
				<div className="grid grid-cols-5 gap-1">
					{STYLE_TILES.map(([label, type, look]) => (
						<Tile
							key={type}
							id="format-style"
							chosen={on.block === type}
							label={label}
							onClick={() => onBlock(type)}
							className="h-14"
						>
							<span className={cn("note-serif leading-none", look)}>Aa</span>
							<span className="text-[0.625rem] leading-none opacity-80">
								{label}
							</span>
						</Tile>
					))}
				</div>
			</Row>

			<div className="flex gap-2">
				<div className="flex h-11 flex-1 overflow-hidden rounded-full bg-surface shadow-[inset_0_0_0_1px_var(--color-separator)]">
					{(
						[
							[
								"Bold",
								"bold",
								on.bold,
								<TextBoldIcon key="b" className="size-4.5 stroke-2" />,
							],
							[
								"Italic",
								"italic",
								on.italic,
								<span key="i" className="note-serif text-lg italic">
									I
								</span>,
							],
							[
								"Underline",
								"underline",
								on.underline,
								<span
									key="u"
									className="underline decoration-2 underline-offset-4"
								>
									U
								</span>,
							],
							[
								"Strikethrough",
								"strikethrough",
								on.strikethrough,
								<span key="s" className="line-through decoration-2">
									S
								</span>,
							],
						] as const
					).map(([label, format, active, glyph], index) => (
						<button
							key={format}
							type="button"
							aria-label={label}
							aria-pressed={active}
							onMouseDown={(event) => event.preventDefault()}
							onClick={() => onMark(format)}
							className={cn(
								"grid flex-1 place-items-center text-base outline-none transition-colors focus-visible:bg-fill",
								index > 0 && "border-s border-separator/60",
								active ? "bg-accent-soft text-accent-text" : "hover:bg-fill/70",
							)}
						>
							{glyph}
						</button>
					))}
				</div>
				<div className="flex h-11 overflow-hidden rounded-full bg-surface shadow-[inset_0_0_0_1px_var(--color-separator)]">
					{blocks}
				</div>
			</div>

			<Row title="Font">
				<div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5">
					{FONTS.map((font) => (
						<Tile
							key={font.id}
							id="format-font"
							chosen={typography.font === font.id}
							label={font.label}
							onClick={() => setTypography({ font: font.id })}
							className="h-16 w-18"
						>
							<span
								className="text-2xl leading-none"
								style={{ fontFamily: font.stack }}
							>
								{font.sample}
							</span>
							<span className="text-[0.625rem] leading-none opacity-80">
								{font.label}
							</span>
						</Tile>
					))}
				</div>
			</Row>

			<Row title="Spacing">
				<div className="grid grid-cols-3 gap-1">
					{SPACINGS.map((air) => (
						<Tile
							key={air.id}
							id="format-spacing"
							chosen={typography.spacing === air.id}
							label={air.label}
							onClick={() => setTypography({ spacing: air.id })}
							className="h-14"
						>
							<SpacingGlyph gap={Math.round(air.gap * 5)} lines={2} />
							<span className="text-[0.625rem] leading-none opacity-80">
								{air.label}
							</span>
						</Tile>
					))}
				</div>
			</Row>
		</div>
	);
}
