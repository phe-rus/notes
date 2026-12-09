import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { INSERT_HORIZONTAL_RULE_COMMAND } from "@lexical/react/LexicalHorizontalRuleNode";
import {
	LexicalTypeaheadMenuPlugin,
	MenuOption,
	useBasicTypeaheadTriggerMatch,
} from "@lexical/react/LexicalTypeaheadMenuPlugin";
import { INSERT_TABLE_COMMAND } from "@lexical/table";
import { CheckListIcon } from "@passui/icons/check-list";
import { CodeIcon } from "@passui/icons/code";
import { GridIcon } from "@passui/icons/grid";
import { HeadingIcon } from "@passui/icons/heading";
import { ImageIcon } from "@passui/icons/image";
import { InfoIcon } from "@passui/icons/info";
import { LinkIcon } from "@passui/icons/link";
import { ListIcon } from "@passui/icons/list";
import { MinusSignIcon } from "@passui/icons/minus-sign";
import { ParagraphIcon } from "@passui/icons/paragraph";
import { QuoteIcon } from "@passui/icons/quote";
import { TextFontIcon } from "@passui/icons/text-font";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import type { LexicalEditor } from "lexical";
import { motion } from "motion/react";
import {
	type CSSProperties,
	Fragment,
	type ReactNode,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { surfaceMotion } from "../../utils/motion";
import { INSERT_IMAGE_GRID_COMMAND } from "./blocks/image-grid-node";
import { OPEN_NOTE_REFERENCE_COMMAND } from "./blocks/note-reference";

import { type BlockType, setBlockType } from "./document";

class SlashOption extends MenuOption {
	constructor(
		readonly label: string,
		readonly hint: string,
		readonly words: string,
		readonly group: string,
		readonly glyph: ReactNode,
		readonly run: (editor: LexicalEditor) => void,
	) {
		super(label);
	}
}

const block = (type: BlockType) => (editor: LexicalEditor) =>
	setBlockType(editor, type);

/** What the "/" menu offers, in groups. Each replaces the typed "/…" with a block. */
const COMMANDS = [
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
	new SlashOption(
		"Title",
		"Big heading",
		"h1 heading",
		"Text",
		<TextFontIcon />,
		block("title"),
	),
	new SlashOption(
		"Heading",
		"Section heading",
		"h2",
		"Text",
		<HeadingIcon />,
		block("heading"),
	),
	new SlashOption(
		"Subheading",
		"Smaller heading",
		"h3",
		"Text",
		<HeadingIcon />,
		block("subheading"),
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
		<ListIcon />,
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
		"Callout",
		"Make a point stand out",
		"note tip warning highlight box info aside",
		"Blocks",
		<InfoIcon />,
		block("callout"),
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
		"Code",
		"Monospaced block",
		"snippet",
		"Blocks",
		<CodeIcon />,
		block("code"),
	),
	new SlashOption(
		"Divider",
		"A thin line",
		"rule hr line",
		"Blocks",
		<MinusSignIcon />,
		(e) => e.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined),
	),
];

const MENU_WIDTH = 240;
const MENU_MAX = 320;
const GAP = 8;

/**
 * Beside the caret, read live: under it when there is room, above it when
 * there isn't, kept inside the window and never taller than the space it has.
 */
function placeBesideCaret(): CSSProperties {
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
	const left = Math.max(
		GAP,
		Math.min(box?.left ?? 0, window.innerWidth - MENU_WIDTH - GAP),
	);
	const below = window.innerHeight - bottom - GAP * 2;
	const above = top - GAP * 2;

	return below >= Math.min(MENU_MAX, above) || below >= 180
		? { left, top: bottom + GAP, maxHeight: Math.min(MENU_MAX, below) }
		: {
				left,
				bottom: window.innerHeight - top + GAP,
				maxHeight: Math.min(MENU_MAX, above),
			};
}

/** The floating list: groups, an icon tile per block, its hint beneath, and the highlighted row kept in view. */
function SlashMenu({
	options,
	selectedIndex,
	onPick,
	onHover,
	query,
}: {
	options: SlashOption[];
	selectedIndex: number | null;
	onPick: (option: SlashOption) => void;
	onHover: (index: number) => void;
	query: string;
}) {
	// Placed once as it opens, so it does not hop while you type.
	const [place] = useState(placeBesideCaret);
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
			style={place}
			className="fixed z-50 w-60 max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border border-separator bg-elevated shadow-floating"
		>
			<div
				style={{ maxHeight: place.maxHeight }}
				className="flex flex-col overflow-hidden"
			>
				<div
					ref={list}
					role="listbox"
					aria-label="Insert a block"
					className="relative min-h-0 overflow-y-auto overscroll-contain p-1.5"
				>
					{options.length === 0 && (
						<div className="grid gap-1 px-2 py-5">
							<Text as="span" size="footnote">
								No matching blocks
							</Text>
							<Text as="span" size="caption" tone="secondary">
								Try “table”, “heading” or “list”.
							</Text>
						</div>
					)}
					{options.map((option, index) => (
						<Fragment key={option.key}>
							{options[index - 1]?.group !== option.group && (
								<Text
									as="span"
									size="caption"
									tone="secondary"
									className="block px-2 pt-2 pb-1"
								>
									{option.group}
								</Text>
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
								size="xs"
								className={cn(
									"h-8 w-full justify-start gap-2 rounded-md px-2 text-start font-normal active:scale-100",
									index === selectedIndex && "bg-fill",
								)}
							>
								<span
									aria-hidden
									className="grid size-4 shrink-0 place-items-center text-label-secondary [&_svg]:size-3.5"
								>
									{option.glyph}
								</span>
								<Text as="span" size="footnote">
									{option.label}
								</Text>
							</Button>
						</Fragment>
					))}
				</div>
				<div className="flex shrink-0 justify-between border-t border-separator/60 px-3 py-1.5">
					<Text as="span" size="caption2" tone="secondary">
						↑ ↓ navigate · ↵ insert
					</Text>
					{query && (
						<Text as="span" size="caption" tone="tertiary" className="ms-auto">
							{options.length} found
						</Text>
					)}
				</div>
			</div>
		</motion.div>
	);
}

/** The list that opens when you type "/" at the start of a line. */
export function SlashPlugin() {
	const [editor] = useLexicalComposerContext();
	const [query, setQuery] = useState("");
	const trigger = useBasicTypeaheadTriggerMatch("/", { minLength: 0 });
	const options = useMemo(() => {
		const needle = query.trim().toLowerCase();

		return COMMANDS.filter((option) =>
			`${option.label} ${option.words}`.toLowerCase().includes(needle),
		);
	}, [query]);

	return (
		<LexicalTypeaheadMenuPlugin<SlashOption>
			triggerFn={trigger}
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
				_anchor.current
					? createPortal(
							<SlashMenu
								options={options}
								query={query}
								selectedIndex={selectedIndex}
								onPick={selectOptionAndCleanUp}
								onHover={setHighlightedIndex}
							/>,
							document.body,
						)
					: null
			}
		/>
	);
}
