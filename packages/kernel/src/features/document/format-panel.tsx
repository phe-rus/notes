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
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@passui/react/tabs";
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
		<section className="grid gap-1">
			<h3 className="px-1 text-caption2 font-medium text-label-secondary">
				{title}
			</h3>
			{children}
		</section>
	);
}

/** A compact group of native buttons for marks or alignment. */
function Capsule<Value extends string>({
	label,
	options,
	isOn,
	onPick,
}: {
	label: string;
	options: Array<{ value: Value; label: string; glyph: ReactNode }>;
	isOn: (value: Value) => boolean;
	onPick: (value: Value) => void;
}) {
	return (
		<fieldset className="m-0 flex min-w-0 gap-0.5 border-0 p-0">
			<legend className="sr-only">{label}</legend>
			{options.map((option) => {
				const pressed = isOn(option.value);

				return (
					<Button
						variant="ghost"
						size="sm"
						key={option.value}
						type="button"
						aria-label={option.label}
						title={option.label}
						aria-pressed={pressed}
						onMouseDown={(event) => event.preventDefault()}
						onClick={() => onPick(option.value)}
						className={cn(
							"h-7! min-w-0 flex-1 bg-transparent! px-0! hover:bg-transparent! [&_svg]:size-4",
							pressed
								? "text-accent-text!"
								: "text-label-secondary hover:text-label!",
						)}
					>
						<span className="grid place-items-center">{option.glyph}</span>
					</Button>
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

/** The text hierarchy reads as type; other block kinds sit in their own glyph row. */
const STYLES: Array<{
	value: BlockType;
	label: string;
	look: string;
}> = [
	{ value: "title", label: "Title", look: "text-[1.5rem] font-semibold" },
	{ value: "heading", label: "Heading", look: "text-[1.125rem] font-semibold" },
	{
		value: "subheading",
		label: "Subheading",
		look: "text-[0.875rem] font-medium",
	},
	{ value: "body", label: "Body", look: "text-[0.9375rem] font-normal" },
];

const BLOCKS: Array<{ value: BlockType; label: string; glyph: ReactNode }> = [
	{ value: "quote", label: "Quote", glyph: <QuoteIcon /> },
	{ value: "code", label: "Monospaced", glyph: <CodeIcon /> },
	{ value: "bullet", label: "Bulleted list", glyph: <ListIcon /> },
	{
		value: "number",
		label: "Numbered list",
		glyph: <span className="text-footnote font-medium">1.</span>,
	},
	{ value: "check", label: "Checklist", glyph: <CheckListIcon /> },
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
			width="20"
			height="17"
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

/** Font and spacing previews use the same ghost and accent states as other tools. */
function Tile({
	chosen,
	label,
	onClick,
	className,
	children,
}: {
	chosen: boolean;
	label: string;
	onClick: () => void;
	className?: string;
	children: ReactNode;
}) {
	return (
		<Button
			variant="ghost"
			size="sm"
			type="button"
			aria-label={label}
			aria-pressed={chosen}
			onMouseDown={(event) => event.preventDefault()}
			onClick={onClick}
			className={cn(
				"gap-1 bg-transparent! px-2! font-normal! hover:bg-transparent!",
				chosen ? "text-accent-text!" : "text-label-secondary hover:text-label!",
				className,
			)}
		>
			<span className="grid min-w-0 max-w-full place-items-center gap-0.5">
				{children}
			</span>
		</Button>
	);
}

/** Native PassUI controls for text, block style, alignment, font and spacing. */
export function FormatPanel({ on, onBlock, onMark, onAlign }: Props) {
	const typography = useTypography();

	return (
		<Tabs defaultValue="text" variant="line" tone="accent" className="gap-2!">
			<TabsList aria-label="Text style options" className="w-full gap-0!">
				<TabsTrigger value="text" className="h-8! flex-1 px-2! text-caption!">
					Text
				</TabsTrigger>
				<TabsTrigger value="page" className="h-8! flex-1 px-2! text-caption!">
					Font & spacing
				</TabsTrigger>
			</TabsList>
			<TabsContent
				value="text"
				className="max-h-[60dvh] space-y-2 overflow-y-auto"
			>
				<Capsule
					label="Text formatting"
					options={MARKS}
					isOn={(mark) => on[mark]}
					onPick={onMark}
				/>

				<div className="border-y border-separator/40 py-1">
					<div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
						{STYLES.map((style) => {
							const chosen = on.block === style.value;

							return (
								<Button
									variant="ghost"
									size="sm"
									key={style.value}
									type="button"
									aria-label={style.label}
									aria-pressed={chosen}
									onMouseDown={(event) => event.preventDefault()}
									onClick={() => onBlock(style.value)}
									className={cn(
										"h-10! min-w-0 justify-start! rounded-md! bg-transparent! px-2! text-start font-normal! hover:bg-transparent!",
										chosen
											? "text-accent-text!"
											: "text-label-secondary hover:text-label!",
									)}
								>
									<span
										style={{
											fontFamily: FONTS.find(
												(font) => font.id === typography.font,
											)?.stack,
										}}
										className={cn("relative min-w-0 leading-none", style.look)}
									>
										{style.label}
									</span>
								</Button>
							);
						})}
					</div>
				</div>

				<fieldset className="m-0 grid grid-cols-2 gap-x-2 gap-y-0.5 border-0 p-0">
					<legend className="sr-only">Lists and blocks</legend>
					{BLOCKS.map((block) => (
						<Button
							key={block.value}
							variant="ghost"
							size="sm"
							aria-label={block.label}
							aria-pressed={on.block === block.value}
							onMouseDown={(event) => event.preventDefault()}
							onClick={() => onBlock(block.value)}
							className={cn(
								"h-7! min-w-0 justify-start! gap-1.5! bg-transparent! px-2! text-caption! font-normal! hover:bg-transparent!",
								on.block === block.value
									? "text-accent-text!"
									: "text-label-secondary hover:text-label!",
							)}
						>
							<span className="grid size-4 shrink-0 place-items-center [&_svg]:size-3.5">
								{block.glyph}
							</span>
							<span>{block.label}</span>
						</Button>
					))}
				</fieldset>

				<div className="border-t border-separator/40 pt-1.5">
					<Capsule
						label="Alignment"
						options={ALIGNMENTS}
						isOn={(align) => on.align === align}
						onPick={onAlign}
					/>
				</div>
			</TabsContent>
			<TabsContent
				value="page"
				className="max-h-[60dvh] space-y-2 overflow-y-auto"
			>
				<Section title="Font">
					<div className="grid grid-cols-2 gap-0.5">
						{FONTS.map((font) => (
							<Tile
								key={font.id}
								chosen={typography.font === font.id}
								label={font.label}
								onClick={() => setTypography({ font: font.id })}
								className="h-8! min-w-0 items-start! px-1! [&>span]:w-full [&>span]:grid-cols-[1.75rem_1fr] [&>span]:text-start [&>span]:justify-items-start"
							>
								<span
									className="text-[1.25rem] leading-none"
									style={{ fontFamily: font.stack }}
								>
									{font.sample}
								</span>
								<span className="text-caption2 leading-none">{font.label}</span>
							</Tile>
						))}
					</div>
				</Section>

				<Section title="Spacing">
					<div className="grid grid-cols-3 gap-1">
						{SPACINGS.map((air) => (
							<Tile
								key={air.id}
								chosen={typography.spacing === air.id}
								label={air.label}
								onClick={() => setTypography({ spacing: air.id })}
								className="h-10!"
							>
								<SpacingGlyph gap={Math.round(air.gap * 5)} lines={2} />
								<span className="text-[0.625rem] leading-none opacity-80">
									{air.label}
								</span>
							</Tile>
						))}
					</div>
				</Section>
			</TabsContent>
		</Tabs>
	);
}
