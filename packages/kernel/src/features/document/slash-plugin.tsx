import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { INSERT_HORIZONTAL_RULE_COMMAND } from "@lexical/react/LexicalHorizontalRuleNode";
import {
	LexicalTypeaheadMenuPlugin,
	MenuOption,
} from "@lexical/react/LexicalTypeaheadMenuPlugin";
import { $setBlocksType } from "@lexical/selection";
import { INSERT_TABLE_COMMAND } from "@lexical/table";
import { CalendarIcon } from "@passui/icons/calendar";
import { CheckListIcon } from "@passui/icons/check-list";
import { ClockIcon } from "@passui/icons/clock";
import { CodeIcon } from "@passui/icons/code";
import { FileIcon } from "@passui/icons/file";
import { FolderIcon } from "@passui/icons/folder";
import { GlobeIcon } from "@passui/icons/globe";
import { GridIcon } from "@passui/icons/grid";
import { ImageIcon } from "@passui/icons/image";
import { InfoIcon } from "@passui/icons/info";
import { LayersIcon } from "@passui/icons/layers";
import { LinkIcon } from "@passui/icons/link";
import { ListIcon } from "@passui/icons/list";
import { LockIcon } from "@passui/icons/lock";
import { MinusSignIcon } from "@passui/icons/minus-sign";
import { NoteIcon } from "@passui/icons/note";
import { ParagraphIcon } from "@passui/icons/paragraph";
import { PenIcon } from "@passui/icons/pen";
import { QuoteIcon } from "@passui/icons/quote";
import { TagIcon } from "@passui/icons/tag";
import { VideoIcon } from "@passui/icons/video";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from "@passui/react/sheet";
import { Text } from "@passui/react/text";
import {
	$createTextNode,
	$getSelection,
	$insertNodes,
	$isRangeSelection,
	FORMAT_TEXT_COMMAND,
	type LexicalEditor,
} from "lexical";
import { motion } from "motion/react";
import {
	type CSSProperties,
	Fragment,
	type ReactNode,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { surfaceMotion } from "../../utils/motion";
import { $createCalloutNode, type CalloutTone } from "./blocks/callout-node";
import { INSERT_COLUMNS_COMMAND } from "./blocks/columns-plugin";
import { INSERT_DATABASE_VIEW_COMMAND } from "./blocks/database-view-node";
import { INSERT_EQUATION_COMMAND } from "./blocks/equation-node";
import { INSERT_FILE_COMMAND } from "./blocks/file-node";
import { INSERT_IMAGE_GRID_COMMAND } from "./blocks/image-grid-node";
import { INSERT_INK_COMMAND } from "./blocks/ink/ink-node";
import { INSERT_LINK_CARD_COMMAND } from "./blocks/link-card-node";
import {
	INSERT_SUBNOTE_COMMAND,
	OPEN_NOTE_REFERENCE_COMMAND,
} from "./blocks/note-reference";
import {
	HIDE_SECRETS_COMMAND,
	TOGGLE_SECRET_COMMAND,
} from "./blocks/secret-plugin";
import { INSERT_SHEET_COMMAND } from "./blocks/sheet/sheet-node";
import { INSERT_SYNCED_BLOCK_COMMAND } from "./blocks/synced-block-node";
import { INSERT_TOC_COMMAND } from "./blocks/toc-node";
import { INSERT_TOGGLE_COMMAND } from "./blocks/toggle-plugin";

import { type BlockType, setBlockType } from "./document";

class SlashOption extends MenuOption {
	constructor(
		readonly label: string,
		readonly hint: string,
		readonly words: string,
		public group: string,
		readonly glyph: ReactNode,
		readonly run: (editor: LexicalEditor) => void,
		/** Found only by searching for it, so the plain list stays short. */
		readonly rare = false,
	) {
		super(label);
	}
}

/**
 * A small drawing of a column layout for the menu: each share is a box, the
 * picture slot is filled and the rest are lines of text, so the shape reads at a glance.
 */
function LayoutThumb({
	shares,
	picture,
}: {
	shares: number[];
	picture?: number;
}) {
	const total = shares.reduce((sum, share) => sum + share, 0);

	return (
		<span aria-hidden className="flex h-4 w-6 items-stretch gap-px">
			{shares.map((share, i) => (
				<span
					// biome-ignore lint/suspicious/noArrayIndexKey: a fixed little drawing
					key={i}
					style={{ flex: `${share / total} 1 0` }}
					className={
						i === picture
							? "rounded-[2px] bg-label-tertiary/70"
							: "flex flex-col justify-center gap-[2px] rounded-[2px] border border-label-tertiary/50 px-[2px]"
					}
				>
					{i === picture ? null : (
						<>
							<span className="h-px bg-label-tertiary/70" />
							<span className="h-px bg-label-tertiary/70" />
							<span className="h-px w-2/3 bg-label-tertiary/70" />
						</>
					)}
				</span>
			))}
		</span>
	);
}

/** "H" with its level set low, the way the headings read in TipTap's menu. */
const level = (n: number) => (
	<span className="text-[0.8125rem] leading-none font-semibold tracking-tight">
		H<span className="align-baseline text-[0.625rem] font-medium">{n}</span>
	</span>
);

const block = (type: BlockType) => (editor: LexicalEditor) =>
	setBlockType(editor, type);

/** Turns the line into a callout of one tone. */
const callout = (tone: CalloutTone) => (editor: LexicalEditor) =>
	editor.update(() => {
		const selection = $getSelection();
		if ($isRangeSelection(selection)) {
			$setBlocksType(selection, () => $createCalloutNode(tone));
		}
	});

const table = (rows: number, columns: number) => (editor: LexicalEditor) =>
	editor.dispatchCommand(INSERT_TABLE_COMMAND, {
		rows: String(rows),
		columns: String(columns),
		includeHeaders: { rows: true, columns: false },
	});

const MONTH_NAMES = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

/** Writes a date as "9 Dec 2026": plain text, so the Calendar reads it like any date typed by hand. */
const dateText = (daysAway: number) => (editor: LexicalEditor) => {
	const day = new Date();
	day.setDate(day.getDate() + daysAway);
	editor.update(() => {
		$insertNodes([
			$createTextNode(
				`${day.getDate()} ${MONTH_NAMES[day.getMonth()]} ${day.getFullYear()}`,
			),
		]);
	});
};

const nowText = (editor: LexicalEditor) =>
	editor.update(() => {
		const now = new Date();
		const pad = (n: number) => String(n).padStart(2, "0");
		$insertNodes([
			$createTextNode(`${pad(now.getHours())}:${pad(now.getMinutes())}`),
		]);
	});

const typeText = (text: string) => (editor: LexicalEditor) =>
	editor.update(() => $insertNodes([$createTextNode(text)]));

/** What the "/" menu offers, in groups. Each replaces the typed "/…" with a block. */
const COMMANDS = [
	new SlashOption(
		"Sub-note",
		"A note inside this one",
		"page subpage sub note child new",
		"Insert",
		<NoteIcon />,
		(editor) => {
			editor.dispatchCommand(INSERT_SUBNOTE_COMMAND, undefined);
		},
	),
	new SlashOption(
		"Note link",
		"Connect another note",
		"reference mention backlink",
		"Insert",
		<LinkIcon />,
		(editor) => {
			editor.dispatchCommand(OPEN_NOTE_REFERENCE_COMMAND, "link");
		},
	),
	new SlashOption(
		"Note embed",
		"Live note preview",
		"reference embed transclusion",
		"Insert",
		<LinkIcon />,
		(editor) => {
			editor.dispatchCommand(OPEN_NOTE_REFERENCE_COMMAND, "embed");
		},
	),
	new SlashOption(
		"Text",
		"Plain paragraph",
		"paragraph body",
		"Text",
		<ParagraphIcon />,
		block("body"),
	),
	...(
		[
			["Heading 1", "Biggest section title", "title h1", "title"],
			["Heading 2", "Section heading", "h2 section", "heading"],
			["Heading 3", "Subsection heading", "h3 subheading", "subheading"],
			["Heading 4", "Small heading", "h4", "heading4"],
			["Heading 5", "Smaller heading", "h5", "heading5"],
			["Heading 6", "Smallest heading", "h6", "heading6"],
		] as const
	).map(
		([label, hint, words, type]) =>
			new SlashOption(
				label,
				hint,
				`heading ${words}`,
				"Text",
				level(Number(label.slice(-1))),
				block(type),
				type === "heading4" || type === "heading5" || type === "heading6",
			),
	),
	new SlashOption(
		"Emoji",
		"Pick an emoji by name",
		"smiley face reaction",
		"Insert",
		<span className="text-[0.9rem] leading-none">☺</span>,
		(e) => e.update(() => $insertNodes([$createTextNode(":")])),
	),
	new SlashOption(
		"Mention",
		"Point at a note or a date",
		"at note link person date",
		"Insert",
		<span className="text-[0.9rem] leading-none font-medium">@</span>,
		(e) => e.update(() => $insertNodes([$createTextNode("@")])),
	),
	new SlashOption(
		"Toggle",
		"A line that hides what is under it",
		"collapse fold expand details accordion",
		"Lists",
		<span className="text-[0.7rem] leading-none">▸</span>,
		(e) => e.dispatchCommand(INSERT_TOGGLE_COMMAND, undefined),
	),
	new SlashOption(
		"Checklist",
		"Things to tick off",
		"todo task check",
		"Lists",
		<CheckListIcon />,
		block("check"),
	),
	new SlashOption(
		"Bulleted list",
		"A simple list",
		"ul bullets",
		"Lists",
		<ListIcon />,
		block("bullet"),
	),
	new SlashOption(
		"Numbered list",
		"A list in order",
		"ol numbers",
		"Lists",
		<span className="text-[0.75rem] leading-none font-semibold">1.</span>,
		block("number"),
	),
	new SlashOption(
		"Image",
		"One or more pictures",
		"photo picture upload gallery collage quilt justified masonry",
		"Blocks",
		<ImageIcon />,
		(e) => e.dispatchCommand(INSERT_IMAGE_GRID_COMMAND, []),
	),
	new SlashOption(
		"Gallery",
		"Arrange one or more images",
		"photos collage quilt justified masonry",
		"Blocks",
		<GridIcon />,
		(e) => e.dispatchCommand(INSERT_IMAGE_GRID_COMMAND, []),
	),
	new SlashOption(
		"Table",
		"Rows and columns",
		"grid sheet",
		"Blocks",
		<GridIcon />,
		(e) =>
			e.dispatchCommand(INSERT_TABLE_COMMAND, {
				rows: "3",
				columns: "3",
				includeHeaders: { rows: true, columns: false },
			}),
	),
	new SlashOption(
		"Spreadsheet",
		"Cells with formulas, formats and sheets",
		"spreadsheet excel sheet cells formulas calculate budget",
		"Blocks",
		<LayersIcon />,
		(e) => e.dispatchCommand(INSERT_SHEET_COMMAND, undefined),
	),
	new SlashOption(
		"Hidden text",
		"A password or PIN, shown only when clicked",
		"secret password pin passcode hidden private code wifi",
		"Blocks",
		<LockIcon />,
		(e) => e.dispatchCommand(TOGGLE_SECRET_COMMAND, undefined),
	),
	new SlashOption(
		"Hide passwords in this note",
		"Find passwords, PINs and codes and hide them",
		"hide passwords pins secrets codes scan",
		"Blocks",
		<LockIcon />,
		(e) => e.dispatchCommand(HIDE_SECRETS_COMMAND, undefined),
	),
	new SlashOption(
		"Table of contents",
		"A list of this note's headings",
		"contents toc outline headings index",
		"Blocks",
		<ListIcon />,
		(e) => e.dispatchCommand(INSERT_TOC_COMMAND, undefined),
	),
	new SlashOption(
		"Quote",
		"Set a passage apart",
		"blockquote",
		"Blocks",
		<QuoteIcon />,
		block("quote"),
	),
	new SlashOption(
		"Divider",
		"A thin line",
		"rule hr line",
		"Blocks",
		<MinusSignIcon />,
		(e) => e.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined),
	),
	new SlashOption(
		"Callout",
		"A shaded box for a remark",
		"callout note info aside highlight box",
		"Callouts",
		<InfoIcon />,
		callout("note"),
	),
	new SlashOption(
		"Tip",
		"A green box for good advice",
		"callout tip success hint idea green",
		"Callouts",
		<InfoIcon />,
		callout("tip"),
	),
	new SlashOption(
		"Warning",
		"An orange box for what must not be missed",
		"callout warning caution danger careful orange",
		"Callouts",
		<InfoIcon />,
		callout("warning"),
	),
	new SlashOption(
		"Code block",
		"Code with line numbers and colours",
		"code snippet program script programming syntax",
		"Code",
		<CodeIcon />,
		block("code"),
	),
	new SlashOption(
		"Inline code",
		"Monospaced words inside a line",
		"code mono monospace inline keyboard command",
		"Code",
		<CodeIcon />,
		(e) => e.dispatchCommand(FORMAT_TEXT_COMMAND, "code"),
	),
	new SlashOption(
		"Synced block",
		"Words kept in one place and shown, editable, in every note that uses them",
		"synced sync block shared reuse linked mirror copy live",
		"Blocks",
		<LinkIcon />,
		(e) => e.dispatchCommand(INSERT_SYNCED_BLOCK_COMMAND, undefined),
	),
	new SlashOption(
		"Database view",
		"Show a folder as a table, board or gallery inside this note",
		"database view table board gallery folder inline linked collection rows",
		"Blocks",
		<FolderIcon />,
		(e) => e.dispatchCommand(INSERT_DATABASE_VIEW_COMMAND, undefined),
	),
	new SlashOption(
		"Equation",
		"A formula, written in LaTeX and drawn as printed",
		"equation math formula latex katex maths symbol fraction sum integral",
		"Blocks",
		<span className="text-[0.9375rem] leading-none font-serif italic">fx</span>,
		(e) => e.dispatchCommand(INSERT_EQUATION_COMMAND, undefined),
	),
	new SlashOption(
		"Table 2 columns",
		"Two columns, three rows",
		"table grid pair two",
		"Tables",
		<GridIcon />,
		table(3, 2),
	),
	new SlashOption(
		"Table 4 columns",
		"Four columns, four rows",
		"table grid wide four schedule",
		"Tables",
		<GridIcon />,
		table(4, 4),
	),
	new SlashOption(
		"Table 5 columns",
		"Five columns, five rows",
		"table grid week timetable five",
		"Tables",
		<GridIcon />,
		table(5, 5),
	),
	new SlashOption(
		"Drawing",
		"Sketch with a pen",
		"draw sketch ink pen handwriting doodle diagram",
		"Media",
		<PenIcon />,
		(e) => e.dispatchCommand(INSERT_INK_COMMAND, undefined),
	),
	new SlashOption(
		"Today",
		"Write today's date",
		"date now today calendar",
		"Dates",
		<CalendarIcon />,
		dateText(0),
	),
	new SlashOption(
		"Tomorrow",
		"Write tomorrow's date",
		"date tomorrow calendar",
		"Dates",
		<CalendarIcon />,
		dateText(1),
	),
	new SlashOption(
		"Next week",
		"Write the date a week from now",
		"date week seven days later calendar",
		"Dates",
		<CalendarIcon />,
		dateText(7),
	),
	new SlashOption(
		"Time now",
		"Write the time",
		"clock hour minute now",
		"Dates",
		<ClockIcon />,
		nowText,
	),
	new SlashOption(
		"File",
		"Keep a PDF, document or any file in the note",
		"file attach attachment pdf document upload download zip",
		"Media",
		<FileIcon />,
		(e) => e.dispatchCommand(INSERT_FILE_COMMAND, { kind: "file" }),
	),
	new SlashOption(
		"Video",
		"A video from your device, played in the note",
		"video movie clip mp4 film recording",
		"Media",
		<VideoIcon />,
		(e) => e.dispatchCommand(INSERT_FILE_COMMAND, { kind: "video" }),
	),
	new SlashOption(
		"Web embed",
		"Show a YouTube, Vimeo, Spotify or Maps link in place",
		"embed youtube vimeo spotify maps iframe web page player",
		"Media",
		<GlobeIcon />,
		(e) => e.dispatchCommand(INSERT_FILE_COMMAND, { kind: "embed" }),
	),
	new SlashOption(
		"Link preview",
		"A web page as a card with its title and picture",
		"link bookmark website web url card embed preview page",
		"Media",
		<LinkIcon />,
		(e) => e.dispatchCommand(INSERT_LINK_CARD_COMMAND, { url: "" }),
	),
	new SlashOption(
		"Two columns",
		"Two blocks side by side",
		"columns two side layout split",
		"Insert",
		<LayoutThumb shares={[1, 1]} />,
		(e) => e.dispatchCommand(INSERT_COLUMNS_COMMAND, { count: 2 }),
	),
	new SlashOption(
		"Picture and details",
		"A picture on one side, its words beside it",
		"image photo picture details beside side layout cover profile card portfolio columns",
		"Insert",
		<LayoutThumb shares={[5, 11]} picture={0} />,
		(e) =>
			e.dispatchCommand(INSERT_COLUMNS_COMMAND, {
				count: 2,
				widths: [5, 11],
				picture: true,
			}),
	),
	new SlashOption(
		"Details and picture",
		"Its words first, a picture beside them",
		"image photo picture details beside side layout reverse right portfolio columns",
		"Insert",
		<LayoutThumb shares={[11, 5]} picture={1} />,
		(e) =>
			e.dispatchCommand(INSERT_COLUMNS_COMMAND, {
				count: 2,
				widths: [11, 5],
				picture: "end",
			}),
	),
	new SlashOption(
		"Narrow and wide",
		"A slim column beside a wide one",
		"columns sidebar narrow wide side layout split",
		"Insert",
		<LayoutThumb shares={[1, 2]} />,
		(e) =>
			e.dispatchCommand(INSERT_COLUMNS_COMMAND, { count: 2, widths: [1, 2] }),
	),
	new SlashOption(
		"Wide and narrow",
		"A wide column beside a slim one",
		"columns aside wide narrow side layout split",
		"Insert",
		<LayoutThumb shares={[2, 1]} />,
		(e) =>
			e.dispatchCommand(INSERT_COLUMNS_COMMAND, { count: 2, widths: [2, 1] }),
	),
	new SlashOption(
		"Three columns",
		"Three blocks side by side",
		"columns three side layout split",
		"Insert",
		<LayoutThumb shares={[1, 1, 1]} />,
		(e) => e.dispatchCommand(INSERT_COLUMNS_COMMAND, { count: 3 }),
	),
	new SlashOption(
		"Tag",
		"Start a #tag",
		"hashtag label topic",
		"Insert",
		<TagIcon />,
		typeText("#"),
	),
];

/** The three groups, in the order the menu lists them (the same few as TipTap's Notion-like menu). */
const GROUPS = ["Style", "Insert", "Media"];

const MEDIA = new Set(["Image", "Gallery", "Drawing", "Link preview"]);
const STYLE = (label: string) =>
	/^(Text|Toggle|Heading \d|Checklist|Bulleted list|Numbered list|Quote|Code block|Inline code|Callout|Tip|Warning)$/.test(
		label,
	);
for (const option of COMMANDS) {
	option.group = MEDIA.has(option.label)
		? "Media"
		: STYLE(option.label)
			? "Style"
			: "Insert";
}

const MENU_WIDTH = 240;
const MENU_MAX = 400;
const GAP = 8;

/**
 * Beside the caret, read live: under it when there is room, above it when
 * there isn't, kept inside the window and never taller than the space it has.
 */
export function placeBesideCaret(): CSSProperties {
	const selection = window.getSelection();
	const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
	const node = range?.startContainer;
	const box =
		range?.getClientRects()[0] ??
		(node instanceof Element
			? node
			: node?.parentElement
		)?.getBoundingClientRect();
	const top = box?.top ?? 0;
	const bottom = box?.bottom ?? 0;
	const element = node instanceof Element ? node : node?.parentElement;
	const pane = element?.closest("article")?.getBoundingClientRect();
	const viewport = window.visualViewport;
	const leftEdge = Math.max(pane?.left ?? 0, viewport?.offsetLeft ?? 0) + GAP;
	const rightEdge =
		Math.min(
			pane?.right ?? innerWidth,
			(viewport?.offsetLeft ?? 0) + (viewport?.width ?? innerWidth),
		) - GAP;
	const topEdge =
		Math.max((pane?.top ?? 0) + 48, viewport?.offsetTop ?? 0) + GAP;
	const bottomEdge =
		Math.min(
			pane?.bottom ?? innerHeight,
			(viewport?.offsetTop ?? 0) + (viewport?.height ?? innerHeight),
		) - GAP;
	const width = Math.min(MENU_WIDTH, Math.max(0, rightEdge - leftEdge));
	const left = Math.max(leftEdge, Math.min(box?.left ?? 0, rightEdge - width));
	const below = Math.max(0, bottomEdge - bottom - GAP);
	const above = Math.max(0, top - topEdge - GAP);
	return below >= Math.min(MENU_MAX, above) || below >= 180
		? {
				left,
				width,
				maxWidth: width,
				top: bottom + GAP,
				maxHeight: Math.min(MENU_MAX, below),
			}
		: {
				left,
				width,
				maxWidth: width,
				bottom: innerHeight - top + GAP,
				maxHeight: Math.min(MENU_MAX, above),
			};
}

/** The floating list: groups, an icon tile per block, its hint beneath, and the highlighted row kept in view. */
function SlashMenu({
	options,
	selectedIndex,
	onPick,
	onHover,
}: {
	options: SlashOption[];
	selectedIndex: number | null;
	onPick: (option: SlashOption) => void;
	onHover: (index: number) => void;
}) {
	// Keep the caret anchor while typing; refresh its bounds when the pane or keyboard moves.
	const [place, setPlace] = useState(placeBesideCaret);
	useEffect(() => {
		let frame = 0;
		const update = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => setPlace(placeBesideCaret()));
		};
		window.addEventListener("resize", update);
		window.addEventListener("scroll", update, true);
		window.visualViewport?.addEventListener("resize", update);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("resize", update);
			window.removeEventListener("scroll", update, true);
			window.visualViewport?.removeEventListener("resize", update);
		};
	}, []);
	const from = "bottom" in place ? "above" : "below";
	const list = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const scroller = list.current;
		const row = scroller?.querySelector<HTMLElement>('[aria-selected="true"]');
		if (!scroller || !row) return;
		// Scroll only the menu. scrollIntoView also moves the note behind it.
		const top = row.offsetTop;
		const bottom = top + row.offsetHeight;
		if (top < scroller.scrollTop) scroller.scrollTop = top;
		else if (bottom > scroller.scrollTop + scroller.clientHeight) {
			scroller.scrollTop = bottom - scroller.clientHeight;
		}
	}, [selectedIndex, options]);

	return (
		<motion.div
			{...surfaceMotion(from)}
			exit={undefined}
			style={{
				...place,
				boxShadow:
					"0 16px 48px 0 rgb(17 24 39 / 0.06), 0 12px 24px 0 rgb(17 24 39 / 0.05), 0 6px 8px 0 rgb(17 24 39 / 0.03), 0 2px 3px 0 rgb(17 24 39 / 0.03)",
			}}
			className="fixed z-50 w-60 max-w-[calc(100vw-1rem)] overflow-hidden rounded-[18px] border border-separator/70 bg-elevated"
		>
			<div
				ref={list}
				role="listbox"
				aria-label="Insert a block"
				style={{ maxHeight: place.maxHeight }}
				className="relative overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
			>
				{options.length === 0 && (
					<Text as="div" size="footnote" tone="secondary" className="px-2 py-3">
						No results
					</Text>
				)}
				{options.map((option, index) => {
					const first = options[index - 1]?.group !== option.group;

					return (
						<Fragment key={option.key}>
							{first && index > 0 && (
								<div aria-hidden className="mx-2 my-2 h-px bg-separator/80" />
							)}
							{first && (
								<div
									className={cn(
										"px-2 pb-1 text-xs leading-4 font-semibold text-label",
										index === 0 ? "pt-1.5" : "pt-1",
									)}
								>
									{option.group}
								</div>
							)}
							<Button
								ref={(element: HTMLButtonElement | null) =>
									option.setRefElement(element)
								}
								id={`typeahead-item-${index}`}
								tabIndex={-1}
								role="option"
								title={option.hint}
								aria-selected={index === selectedIndex}
								variant="ghost"
								// Keep the caret in the note while clicking.
								onMouseDown={(event) => event.preventDefault()}
								onClick={() => onPick(option)}
								onPointerMove={() => onHover(index)}
								className={cn(
									"h-8 w-full justify-start gap-2 rounded-xl px-2 text-start text-[0.875rem]! leading-5 font-normal! text-label-secondary active:scale-100",
									index === selectedIndex && "bg-fill text-label",
								)}
							>
								<span
									aria-hidden
									className="grid h-4 w-6 shrink-0 place-items-center [&_svg]:size-4"
								>
									{option.glyph}
								</span>
								<span className="truncate">{option.label}</span>
							</Button>
						</Fragment>
					);
				})}
			</div>
		</motion.div>
	);
}

const matches = (option: SlashOption, needle: string) =>
	`${option.label} ${option.words}`.toLowerCase().includes(needle);

/**
 * "/" after a space or at the start of a line opens the list, and words with
 * spaces in them ("/heading 1") keep it open for as long as something matches.
 */
function slashTrigger(text: string) {
	const found = /(^|\s|\()(\/([^/\n]{0,30}))$/.exec(text);
	if (!found) return null;
	const query = found[3];
	if (query.startsWith(" ")) return null;
	if (
		/\s/.test(query) &&
		!COMMANDS.some((option) => matches(option, query.trim().toLowerCase()))
	) {
		return null;
	}

	return {
		leadOffset: found.index + found[1].length,
		matchingString: query,
		replaceableString: found[2],
	};
}

/**
 * The "/" you typed sits in a soft chip, and says "Filter…" until there is a
 * word to filter by, like TipTap's. It is drawn over the text (not part of the
 * note) at the rectangle the typeahead already tracks.
 */
function SlashChip({ query }: { query: string }) {
	// The typeahead's own anchor sits under the line; the chip wants the "/word" itself.
	const caret = window.getSelection();
	const node = caret?.anchorNode;
	if (!caret || !node || node.nodeType !== Node.TEXT_NODE) return null;
	const end = caret.anchorOffset;
	const start = Math.max(0, end - (query.length + 1));
	const range = document.createRange();
	range.setStart(node, start);
	range.setEnd(node, end);
	const rect = range.getBoundingClientRect();
	const text = node.parentElement;
	const font = text ? getComputedStyle(text) : null;
	if (rect.width === 0 && rect.height === 0) return null;

	return createPortal(
		<div
			aria-hidden
			className="pointer-events-none fixed z-40 flex items-center rounded bg-fill/60"
			style={{
				left: rect.left - 3,
				top: rect.top - 1,
				height: rect.height + 2,
				width: rect.width + 6 + (query ? 0 : 52),
				fontFamily: font?.fontFamily,
				fontSize: font?.fontSize,
			}}
		>
			{!query && (
				<span
					className="text-label-tertiary absolute"
					style={{ left: rect.width + 3 }}
				>
					Filter…
				</span>
			)}
		</div>,
		document.body,
	);
}

/** The list that opens when you type "/" at the start of a line. */
export function SlashPlugin() {
	const [editor] = useLexicalComposerContext();
	const [query, setQuery] = useState("");
	const options = useMemo(() => {
		const needle = query.trim().toLowerCase();

		return COMMANDS.filter(
			(option) => (needle || !option.rare) && matches(option, needle),
		).sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group));
	}, [query]);

	return (
		<LexicalTypeaheadMenuPlugin<SlashOption>
			triggerFn={slashTrigger}
			onQueryChange={(text) => setQuery(text ?? "")}
			options={options}
			onSelectOption={(option, nodeToRemove, closeMenu) => {
				editor.update(() => {
					nodeToRemove?.remove();
					option.run(editor);
				});
				closeMenu();
			}}
			menuRenderFn={(
				_anchor,
				{ selectedIndex, selectOptionAndCleanUp, setHighlightedIndex },
			) =>
				_anchor.current ? (
					<>
						<SlashChip query={query} />
						{createPortal(
							<SlashMenu
								options={options}
								selectedIndex={selectedIndex}
								onPick={selectOptionAndCleanUp}
								onHover={setHighlightedIndex}
							/>,
							document.body,
						)}
					</>
				) : null
			}
		/>
	);
}

/** The tiles on the phone sheet: the blocks you reach for, as the Insert board groups them. */
const PHONE_INSERT: Record<string, string[]> = {
	Write: [
		"Text",
		"Checklist",
		"Table",
		"Spreadsheet",
		"Drawing",
		"Image",
		"Gallery",
		"Equation",
	],
	Connect: ["Note link", "Link preview", "Today", "Hidden text"],
};

/**
 * The phone's Insert sheet, as the Insert board draws it: every block the "/" menu
 * offers, as round tiles in groups. It reads the same list, so the two never differ.
 */
export function InsertSheet({
	open,
	onClose,
}: {
	open: boolean;
	onClose: () => void;
}) {
	const [editor] = useLexicalComposerContext();
	const pick = (option: SlashOption) => {
		onClose();
		requestAnimationFrame(() => {
			editor.focus();
			option.run(editor);
		});
	};

	return (
		<Sheet
			open={open}
			side="bottom"
			onOpenChange={({ open: next }) => {
				if (!next) onClose();
			}}
		>
			<SheetContent data-editor-panel className="floating-sheet">
				<SheetHeader className="px-1 pb-2">
					<SheetTitle>Insert</SheetTitle>
				</SheetHeader>
				{Object.entries(PHONE_INSERT).map(([group, labels]) => (
					<section key={group}>
						<p className="px-1 pt-3 pb-2 font-semibold text-footnote text-label-secondary">
							{group}
						</p>
						<div className="grid grid-cols-4 gap-x-1 gap-y-3">
							{labels
								.flatMap((label) => COMMANDS.filter((o) => o.label === label))
								.map((option) => (
									<button
										key={option.label}
										type="button"
										onMouseDown={(event) => event.preventDefault()}
										onClick={() => pick(option)}
										className="flex min-w-0 flex-col items-center gap-1 rounded-2xl py-1.5 text-center active:bg-fill/60"
									>
										<span className="grid size-14 place-items-center rounded-full border border-separator/60 bg-paper text-accent-text [&_svg]:size-6">
											{option.glyph}
										</span>
										<span className="w-full truncate font-semibold text-footnote text-label">
											{option.label}
										</span>
										<span className="w-full truncate text-caption2 text-label-secondary">
											{option.hint}
										</span>
									</button>
								))}
						</div>
					</section>
				))}
			</SheetContent>
		</Sheet>
	);
}
