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
import { ListIcon } from "@passui/icons/list";
import { MinusSignIcon } from "@passui/icons/minus-sign";
import { ParagraphIcon } from "@passui/icons/paragraph";
import { QuoteIcon } from "@passui/icons/quote";
import { TextFontIcon } from "@passui/icons/text-font";
import { Button } from "@passui/react/button";
import { Card } from "@passui/react/card";
import { Text } from "@passui/react/text";
import type { LexicalEditor } from "lexical";
import { motion } from "motion/react";
import {
	type CSSProperties,
	Fragment,
	type ReactNode,
	useMemo,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { surfaceMotion } from "../../utils/motion";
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

const MENU_WIDTH = 288;
const MENU_MAX = 256;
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
	const left = Math.min(
		Math.max(GAP, box?.left ?? 0),
		window.innerWidth - MENU_WIDTH - GAP,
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
}: {
	options: SlashOption[];
	selectedIndex: number | null;
	onPick: (option: SlashOption) => void;
	onHover: (index: number) => void;
}) {
	// Placed once as it opens, so it does not hop while you type.
	const [place] = useState(placeBesideCaret);
	const from = "bottom" in place ? "above" : "below";

	return (
		<motion.div
			{...surfaceMotion(from)}
			exit={undefined}
			style={place}
			className="fixed z-50 w-72"
		>
			<Card
				role="listbox"
				aria-label="Insert a block"
				style={{ maxHeight: place.maxHeight }}
				className="gap-0! overflow-y-auto p-1.5! shadow-floating"
			>
				{options.map((option, index) => (
					<Fragment key={option.key}>
						{options[index - 1]?.group !== option.group && (
							<Text
								as="span"
								size="caption"
								tone="secondary"
								className="px-2.5 pt-2 pb-1 first:pt-0.5"
							>
								{option.group}
							</Text>
						)}
						<Button
							ref={(element: HTMLButtonElement | null) => {
								if (index === selectedIndex) {
									element?.scrollIntoView({ block: "nearest" });
								}
							}}
							role="option"
							aria-selected={index === selectedIndex}
							variant={index === selectedIndex ? "secondary" : "ghost"}
							// Keep the caret in the note while clicking.
							onMouseDown={(event) => event.preventDefault()}
							onClick={() => onPick(option)}
							onMouseEnter={() => onHover(index)}
							size="sm"
							className="h-auto w-full justify-start gap-2.5 py-1 text-start font-normal"
						>
							<span className="grid size-7 shrink-0 place-items-center rounded-lg bg-fill text-label [&_svg]:size-4">
								{option.glyph}
							</span>
							<span className="grid min-w-0">
								<Text as="span" size="footnote" weight="medium">
									{option.label}
								</Text>
								<Text as="span" size="caption" tone="secondary" truncate>
									{option.hint}
								</Text>
							</span>
						</Button>
					</Fragment>
				))}
			</Card>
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
				options.length > 0
					? createPortal(
							<SlashMenu
								options={options}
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
