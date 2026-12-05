import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { INSERT_HORIZONTAL_RULE_COMMAND } from "@lexical/react/LexicalHorizontalRuleNode";
import {
	LexicalTypeaheadMenuPlugin,
	MenuOption,
	useBasicTypeaheadTriggerMatch,
} from "@lexical/react/LexicalTypeaheadMenuPlugin";
import { INSERT_TABLE_COMMAND } from "@lexical/table";
import { Button } from "@passui/react/button";
import { Card } from "@passui/react/card";
import { Text } from "@passui/react/text";
import type { LexicalEditor } from "lexical";
import { type CSSProperties, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { type BlockType, setBlockType } from "@/features/document/document";

class SlashOption extends MenuOption {
	constructor(
		readonly label: string,
		readonly hint: string,
		readonly words: string,
		readonly run: (editor: LexicalEditor) => void,
	) {
		super(label);
	}
}

const block = (type: BlockType) => (editor: LexicalEditor) =>
	setBlockType(editor, type);

/** What the "/" menu offers. Each replaces the typed "/…" with a block. */
const COMMANDS = [
	new SlashOption("Text", "Plain paragraph", "paragraph body", block("body")),
	new SlashOption("Title", "Big heading", "h1 heading", block("title")),
	new SlashOption("Heading", "Section heading", "h2", block("heading")),
	new SlashOption("Subheading", "Smaller heading", "h3", block("subheading")),
	new SlashOption("Checklist", "Things to tick off", "todo task check", (e) =>
		setBlockType(e, "check"),
	),
	new SlashOption("Bulleted list", "A simple list", "ul bullets", (e) =>
		setBlockType(e, "bullet"),
	),
	new SlashOption("Numbered list", "A list in order", "ol numbers", (e) =>
		setBlockType(e, "number"),
	),
	new SlashOption("Table", "Rows and columns", "grid sheet", (e) =>
		e.dispatchCommand(INSERT_TABLE_COMMAND, {
			rows: "3",
			columns: "3",
			includeHeaders: { rows: true, columns: false },
		}),
	),
	new SlashOption("Quote", "Set a passage apart", "blockquote", block("quote")),
	new SlashOption("Code", "Monospaced block", "snippet", block("code")),
	new SlashOption("Divider", "A thin line", "rule hr line", (e) =>
		e.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined),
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
							<Card
								role="listbox"
								aria-label="Insert a block"
								style={placeBesideCaret()}
								className="fixed z-30 w-72 gap-0! overflow-y-auto p-1.5! shadow-floating"
							>
								{options.map((option, index) => (
									<Button
										key={option.key}
										role="option"
										aria-selected={index === selectedIndex}
										variant={index === selectedIndex ? "secondary" : "ghost"}
										// Keep the caret in the note while clicking.
										onMouseDown={(event) => event.preventDefault()}
										onClick={() => selectOptionAndCleanUp(option)}
										onMouseEnter={() => setHighlightedIndex(index)}
										size="sm"
										className="w-full justify-start gap-3 font-normal"
									>
										<Text as="span" size="subheadline">
											{option.label}
										</Text>
										<Text as="span" size="caption" tone="secondary">
											{option.hint}
										</Text>
									</Button>
								))}
							</Card>,
							document.body,
						)
					: null
			}
		/>
	);
}
