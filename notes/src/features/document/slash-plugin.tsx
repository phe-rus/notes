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
import { useMemo, useState } from "react";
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

/** Just under the caret, read live so the menu never sits where the line used to be. */
function caretBelow() {
	const range = window.getSelection()?.rangeCount
		? window.getSelection()?.getRangeAt(0)
		: null;
	const node = range?.startContainer;
	const box =
		range?.getClientRects()[0] ??
		(node instanceof Element
			? node
			: node?.parentElement
		)?.getBoundingClientRect();

	return { left: box?.left ?? 0, top: (box?.bottom ?? 0) + 8 };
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
								style={caretBelow()}
								className="fixed z-30 max-h-72 w-60 gap-0! overflow-y-auto p-1.5! shadow-floating"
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
										className="h-auto w-full flex-col items-start gap-0 py-1.5"
									>
										<Text as="span" size="subheadline" weight="medium">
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
