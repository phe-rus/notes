import { CheckListIcon } from "@passui/icons/check-list";
import { CodeIcon } from "@passui/icons/code";
import { HighlighterIcon } from "@passui/icons/highlighter";
import { ListIcon } from "@passui/icons/list";
import { QuoteIcon } from "@passui/icons/quote";
import { TextAlignCenterIcon } from "@passui/icons/text-align-center";
import { TextAlignJustifyCenterIcon } from "@passui/icons/text-align-justify-center";
import { TextAlignLeftIcon } from "@passui/icons/text-align-left";
import { TextAlignRightIcon } from "@passui/icons/text-align-right";
import { TextBoldIcon } from "@passui/icons/text-bold";
import { TextItalicIcon } from "@passui/icons/text-italic";
import { TextStrikethroughIcon } from "@passui/icons/text-strikethrough";
import { TextUnderlineIcon } from "@passui/icons/text-underline";
import { cn } from "@passui/react/cn";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { BlockType } from "./document";
import type { SelectionState } from "./selection";
import { FONTS, SPACINGS, setTypography, useTypography } from "./typography";

export type TextMark =
	| "bold"
	| "italic"
	| "underline"
	| "strikethrough"
	| "highlight"
	| "subscript"
	| "superscript";

export type Alignment = SelectionState["align"];

type Props = {
	on: SelectionState;
	onBlock: (type: BlockType) => void;
	onMark: (mark: TextMark) => void;
	onAlign: (align: Alignment) => void;
};

/** A caption over a section, quiet, in the small caps of a specimen sheet. */
function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className="grid gap-1.5">
			<h3 className="px-1 text-caption2 font-medium tracking-wide text-label-tertiary uppercase">
				{title}
			</h3>
			{children}
		</section>
	);
}

/**
 * A row of icon choices on one capsule. Pressed ones sit on the accent tint;
 * for a single-choice row the tint glides to the new choice.
 */
function Capsule<Value extends string>({
	label,
	id,
	options,
	isOn,
	onPick,
}: {
	label: string;
	id: string;
	options: Array<{ value: Value; label: string; glyph: ReactNode }>;
	isOn: (value: Value) => boolean;
	onPick: (value: Value) => void;
}) {
	return (
		<fieldset className="m-0 flex min-w-0 rounded-full border-0 bg-fill p-0.5 shadow-[inset_0_0_0_1px_var(--color-separator)]">
			<legend className="sr-only">{label}</legend>
			{options.map((option) => {
				const pressed = isOn(option.value);

				return (
					<button
						key={option.value}
						type="button"
						aria-label={option.label}
						title={option.label}
						aria-pressed={pressed}
						onMouseDown={(event) => event.preventDefault()}
						onClick={() => onPick(option.value)}
						className={cn(
							"relative grid h-8 min-w-0 flex-1 place-items-center rounded-full text-base outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent/70 [&_svg]:size-4.5",
							pressed ? "text-accent-text" : "text-label hover:bg-surface/60",
						)}
					>
						{pressed && (
							<motion.span
								layoutId={id}
								aria-hidden
								className="absolute inset-0 rounded-full bg-accent-soft shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-accent)_22%,transparent)]"
								transition={{ type: "spring", stiffness: 520, damping: 38 }}
							/>
						)}
						<span className="relative grid place-items-center">
							{option.glyph}
						</span>
					</button>
				);
			})}
		</fieldset>
	);
}

const MARKS: Array<{ value: TextMark; label: string; glyph: ReactNode }> = [
	{
		value: "bold",
		label: "Bold",
		glyph: <TextBoldIcon className="stroke-2" />,
	},
	{ value: "italic", label: "Italic", glyph: <TextItalicIcon /> },
	{ value: "underline", label: "Underline", glyph: <TextUnderlineIcon /> },
	{
		value: "strikethrough",
		label: "Strikethrough",
		glyph: <TextStrikethroughIcon />,
	},
	{ value: "highlight", label: "Highlight", glyph: <HighlighterIcon /> },
	{
		value: "subscript",
		label: "Subscript",
		glyph: (
			<span className="text-sm leading-none font-medium">
				x<sub className="text-[0.6rem]">2</sub>
			</span>
		),
	},
	{
		value: "superscript",
		label: "Superscript",
		glyph: (
			<span className="text-sm leading-none font-medium">
				x<sup className="text-[0.6rem]">2</sup>
			</span>
		),
	},
];

const ALIGNMENTS: Array<{ value: Alignment; label: string; glyph: ReactNode }> =
	[
		{ value: "left", label: "Align left", glyph: <TextAlignLeftIcon /> },
		{ value: "center", label: "Align center", glyph: <TextAlignCenterIcon /> },
		{ value: "right", label: "Align right", glyph: <TextAlignRightIcon /> },
		{
			value: "justify",
			label: "Justify",
			glyph: <TextAlignJustifyCenterIcon />,
		},
	];

/** Every block a line can become, each named in its own look, as the first Notables listed them. */
const STYLES: Array<{
	value: BlockType;
	label: string;
	look: string;
	icon?: ReactNode;
}> = [
	{ value: "title", label: "Title", look: "text-xl font-bold" },
	{ value: "heading", label: "Heading", look: "text-[1.0625rem] font-bold" },
	{ value: "subheading", label: "Subheading", look: "font-semibold" },
	{ value: "body", label: "Body", look: "" },
	{ value: "quote", label: "Quote", look: "italic", icon: <QuoteIcon /> },
	{
		value: "code",
		label: "Monospaced",
		look: "font-mono text-sm",
		icon: <CodeIcon />,
	},
	{ value: "bullet", label: "Bulleted list", look: "", icon: <ListIcon /> },
	{
		value: "number",
		label: "Numbered list",
		look: "",
		icon: <span className="text-sm font-semibold">1.</span>,
	},
	{ value: "check", label: "Checklist", look: "", icon: <CheckListIcon /> },
];

/** A paragraph shown as bars: more air between them, taller lines. */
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

/** A face or spacing to choose; the accent pill glides to the chosen one. */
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

/**
 * The Text style panel. The concept is the first Notables' menu (marks, then
 * every block, then alignment) drawn as PassUI sheets: marks and alignment as
 * icon capsules, each block named in its own look with the accent pill gliding
 * between them, and this app's own choices of face and spacing underneath.
 */
export function FormatPanel({ on, onBlock, onMark, onAlign }: Props) {
	const typography = useTypography();

	return (
		<div className="grid max-h-[min(80dvh,38rem)] gap-3 overflow-y-auto p-1">
			<Section title="Text">
				<Capsule
					label="Text formatting"
					id="format-marks"
					options={MARKS}
					isOn={(mark) => on[mark]}
					onPick={onMark}
				/>
			</Section>

			<Section title="Style">
				<div className="grid grid-cols-2 gap-x-0.5 gap-y-px">
					{STYLES.map((style) => {
						const chosen = on.block === style.value;

						return (
							<button
								key={style.value}
								type="button"
								aria-pressed={chosen}
								onMouseDown={(event) => event.preventDefault()}
								onClick={() => onBlock(style.value)}
								className={cn(
									"relative flex h-8 min-w-0 items-center gap-1.5 rounded-xl px-2 text-start text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent/70",
									chosen ? "text-accent-text" : "text-label hover:bg-fill/70",
								)}
							>
								{chosen && (
									<motion.span
										layoutId="format-style"
										aria-hidden
										className="absolute inset-0 rounded-xl bg-accent-soft"
										transition={{ type: "spring", stiffness: 520, damping: 38 }}
									/>
								)}
								{style.icon && (
									<span className="relative grid size-4.5 shrink-0 place-items-center text-label-secondary [&_svg]:size-4">
										{style.icon}
									</span>
								)}
								<span
									className={cn(
										"note-serif relative min-w-0 truncate leading-none",
										!style.icon && "ps-0.5",
										style.look,
									)}
								>
									{style.label}
								</span>
							</button>
						);
					})}
				</div>
			</Section>

			<Section title="Align">
				<Capsule
					label="Alignment"
					id="format-align"
					options={ALIGNMENTS}
					isOn={(align) => on.align === align}
					onPick={onAlign}
				/>
			</Section>

			<Section title="Font">
				<div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5">
					{FONTS.map((font) => (
						<Tile
							key={font.id}
							id="format-font"
							chosen={typography.font === font.id}
							label={font.label}
							onClick={() => setTypography({ font: font.id })}
							className="h-14 w-16"
						>
							<span
								className="text-xl leading-none"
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
			</Section>

			<Section title="Spacing">
				<div className="grid grid-cols-3 gap-1">
					{SPACINGS.map((air) => (
						<Tile
							key={air.id}
							id="format-spacing"
							chosen={typography.spacing === air.id}
							label={air.label}
							onClick={() => setTypography({ spacing: air.id })}
							className="h-12"
						>
							<SpacingGlyph gap={Math.round(air.gap * 5)} lines={2} />
							<span className="text-[0.625rem] leading-none opacity-80">
								{air.label}
							</span>
						</Tile>
					))}
				</div>
			</Section>
		</div>
	);
}
