import { $createCodeNode, CodeHighlightNode, CodeNode } from "@lexical/code";
import { HashtagNode } from "@lexical/hashtag";
import { AutoLinkNode, LinkNode } from "@lexical/link";
import {
	INSERT_CHECK_LIST_COMMAND,
	INSERT_ORDERED_LIST_COMMAND,
	INSERT_UNORDERED_LIST_COMMAND,
	ListItemNode,
	ListNode,
	REMOVE_LIST_COMMAND,
} from "@lexical/list";
import { MarkNode } from "@lexical/mark";
import {
	CHECK_LIST,
	type ElementTransformer,
	HEADING,
	type TextFormatTransformer,
	TRANSFORMERS,
	type Transformer,
} from "@lexical/markdown";
import {
	$isHorizontalRuleNode,
	HorizontalRuleNode,
} from "@lexical/react/LexicalHorizontalRuleNode";
import {
	$createHeadingNode,
	$createQuoteNode,
	HeadingNode,
	QuoteNode,
} from "@lexical/rich-text";
import { $setBlocksType } from "@lexical/selection";
import { TableCellNode, TableNode, TableRowNode } from "@lexical/table";
import {
	$createParagraphNode,
	$createTextNode,
	$getRoot,
	$getSelection,
	$isRangeSelection,
	type Klass,
	type LexicalEditor,
	type LexicalNode,
} from "lexical";
import { AudioNode } from "./blocks/audio-node";
import { $createCalloutNode, CalloutNode } from "./blocks/callout-node";
import { ColumnNode, ColumnsNode } from "./blocks/columns-node";
import { DatabaseViewNode } from "./blocks/database-view-node";
import { EquationNode } from "./blocks/equation-node";
import { FileNode } from "./blocks/file-node";
import { ImageGridNode } from "./blocks/image-grid-node";
import { ImageNode } from "./blocks/image-node";
import { InkNode } from "./blocks/ink/ink-node";
import { LinkCardNode } from "./blocks/link-card-node";
import { NoteReferenceNode } from "./blocks/note-reference";
import { PenNode } from "./blocks/pen/pen-node";
import { SecretNode } from "./blocks/secret-node";
import { gridLines, type SheetData } from "./blocks/sheet/sheet-model";
import { SheetNode } from "./blocks/sheet/sheet-node";
import { SyncedBlockNode } from "./blocks/synced-block-node";
import { TocNode } from "./blocks/toc-node";
import {
	ToggleContentNode,
	ToggleNode,
	ToggleTitleNode,
} from "./blocks/toggle-node";

/**
 * A note's `body` is a string in storage. A block note keeps its Lexical state
 * there as JSON. Older bodies (plain text, or the first block editor's JSON)
 * still open: they are read as lines and saved as Lexical the next time.
 *
 * The first block is the title, in Title style. The note's name is the first
 * line with words in it, so there is no separate title field.
 */
export const UNTITLED = "Untitled";

/** Every node the editor understands. Stored documents depend on these types. */
export const editorNodes: Array<Klass<LexicalNode>> = [
	HeadingNode,
	QuoteNode,
	ListNode,
	ListItemNode,
	CodeNode,
	CodeHighlightNode,
	LinkNode,
	AutoLinkNode,
	HashtagNode,
	HorizontalRuleNode,
	TableNode,
	TableRowNode,
	TableCellNode,
	ImageNode,
	ImageGridNode,
	InkNode,
	PenNode,
	AudioNode,
	FileNode,
	EquationNode,
	DatabaseViewNode,
	MarkNode,
	SyncedBlockNode,
	SheetNode,
	TocNode,
	SecretNode,
	LinkCardNode,
	NoteReferenceNode,
	CalloutNode,
	ToggleNode,
	ToggleTitleNode,
	ToggleContentNode,
	ColumnsNode,
	ColumnNode,
];

/** `==text==` highlights, with the markdown shortcuts typed inline. */
const HIGHLIGHT: TextFormatTransformer = {
	format: ["highlight"],
	tag: "==",
	type: "text-format",
};
/** Three dashes (or stars, or underscores) alone on a line make a divider. */
const DIVIDER: ElementTransformer = {
	dependencies: [HorizontalRuleNode],
	export: (node) => ($isHorizontalRuleNode(node) ? "---" : null),
	regExp: /^(---|\*\*\*|___)\s?$/,
	replace: (parent, _children, _match, isImport) => {
		const rule = new HorizontalRuleNode();
		if (isImport || parent.getNextSibling() !== null) parent.replace(rule);
		else parent.insertBefore(rule);
		rule.selectNext();
	},
	type: "element",
};

export const markdownTransformers: Transformer[] = [
	CHECK_LIST,
	HIGHLIGHT,
	DIVIDER,
	// "## " then a space makes a heading (1 to 6 hashes); "#word" with no space stays a tag.
	HEADING,
	...TRANSFORMERS.filter((transformer) => transformer !== HEADING),
];

export { sanitizeUrl } from "./safe-url";

export type BlockType =
	| "title"
	| "heading"
	| "subheading"
	| "heading4"
	| "heading5"
	| "heading6"
	| "body"
	| "quote"
	| "callout"
	| "code"
	| "bullet"
	| "number"
	| "check";

const lists = {
	bullet: INSERT_UNORDERED_LIST_COMMAND,
	number: INSERT_ORDERED_LIST_COMMAND,
	check: INSERT_CHECK_LIST_COMMAND,
} as const;

/** Turns the selected blocks into `type`; picking the list type already active removes the list. */
export function setBlockType(
	editor: LexicalEditor,
	type: BlockType,
	current?: BlockType,
) {
	if (type === "bullet" || type === "number" || type === "check") {
		editor.dispatchCommand(
			current === type ? REMOVE_LIST_COMMAND : lists[type],
			undefined,
		);

		return;
	}
	editor.update(() => {
		const selection = $getSelection();
		if (!$isRangeSelection(selection)) return;
		$setBlocksType(selection, () => {
			switch (type) {
				case "title":
					return $createHeadingNode("h1");
				case "heading":
					return $createHeadingNode("h2");
				case "subheading":
					return $createHeadingNode("h3");
				case "heading4":
					return $createHeadingNode("h4");
				case "heading5":
					return $createHeadingNode("h5");
				case "heading6":
					return $createHeadingNode("h6");
				case "quote":
					return $createQuoteNode();
				case "callout":
					return $createCalloutNode();
				case "code":
					return $createCodeNode();
				default:
					return $createParagraphNode();
			}
		});
	});
}

/** What a body opens as: its Lexical JSON, or a seed built from older text. */
export function initialState(
	body: string,
	name?: string,
): string | (() => void) {
	if (body.startsWith('{"root"')) {
		// A sidebar rename may arrive before an inactive body cache refreshes.
		// Metadata owns the title; never let reopening an older cache rename it back.
		if (name && name !== UNTITLED && nameOf(body) !== name) {
			try {
				const json = JSON.parse(body);
				const first = json.root.children[0];
				if (first?.type === "heading" && first.tag === "h1") {
					first.children = [
						{
							type: "text",
							text: name,
							detail: 0,
							format: 0,
							mode: "normal",
							style: "",
							version: 1,
						},
					];
					return JSON.stringify(json);
				}
			} catch {
				/* Parsing errors remain the editor boundary's responsibility. */
			}
		}
		return body;
	}

	// A new note, or older text: the first line becomes the Title.
	const lines = body.startsWith('{"type":"doc"')
		? textOf(body).split("\n")
		: body.split("\n");
	if (name && name !== UNTITLED) lines[0] = name;

	return () => {
		const root = $getRoot();
		if (!root.isEmpty()) return;
		lines.forEach((line, index) => {
			const block =
				index === 0 ? $createHeadingNode("h1") : $createParagraphNode();
			if (line) block.append($createTextNode(line));
			root.append(block);
		});
	};
}

type Json = {
	text?: string;
	/** What a voice note says, so search and previews find it. */
	transcript?: string;
	caption?: string;
	images?: Json[];
	type?: string;
	/** A spreadsheet block's data. */
	data?: unknown;
	/** A list's kind (bullet, number, check), its item's tick, a heading's size. */
	listType?: string;
	checked?: boolean;
	tag?: string;
	/** A code block's language. */
	language?: string;
	children?: Json[];
	content?: Json[];
	root?: Json;
};

const BREAKS = new Set([
	"text",
	"hashtag",
	"secret",
	"linebreak",
	"root",
	"doc",
	"tab",
]);

function collect(node: Json, out: string[]) {
	// A hidden value is never written into the note's plain text: dots stand in for it.
	if (node.type === "secret") {
		out.push("••••");

		return;
	}
	if (node.text) out.push(node.text);
	if (node.caption) out.push(node.caption);
	for (const image of node.images ?? []) collect(image, out);
	if (node.type === "audio" && node.transcript) out.push(node.transcript);
	for (const child of node.root
		? [node.root]
		: (node.children ?? node.content ?? [])) {
		collect(child, out);
	}
	// Block ends become a break so words from two blocks never run together.
	if (node.type && !BREAKS.has(node.type)) out.push("\n");
}

/** One line per block of a stored body, whichever editor wrote it. */
function linesOf(body: string) {
	if (!(body.startsWith('{"root"') || body.startsWith('{"type":"doc"'))) {
		return body.split("\n");
	}
	let json: Json;
	try {
		json = JSON.parse(body) as Json;
	} catch {
		return [body];
	}
	const blocks = json.root?.children ?? json.content ?? [];

	const textOfNode = (node: Json) => {
		const out: string[] = [];
		collect(node, out);

		return out.join("").replace(/\n+/g, " ").trim();
	};

	// Light markers keep a list a list in the saved text: "- [ ] ", "- [x] ", "- ",
	// "1. " and "## ". Cards and the readable file read them; the title is never marked.
	return blocks.flatMap((block, index) => {
		// What was written with the Pen is not text.
		if (block.type === "pen-layer") return [];
		if (block.type === "columns") {
			// Column by column, each one's blocks as lines.
			return (block.children ?? []).flatMap((column) =>
				(column.children ?? []).map((child) => textOfNode(child)),
			);
		}
		if (block.type === "toggle") {
			// The title is a line of its own, and what folds under it follows.
			const [title, content] = block.children ?? [];

			return [
				textOfNode(title ?? {}),
				...(content?.children ?? []).map((child) => textOfNode(child)),
			];
		}
		if (block.type === "list") {
			const items = block.children ?? [];

			return items.map((item, n) => {
				const mark =
					block.listType === "check"
						? item.checked
							? "- [x] "
							: "- [ ] "
						: block.listType === "number"
							? `${n + 1}. `
							: "- ";

				return mark + textOfNode(item);
			});
		}
		if (block.type === "code") {
			// A fenced block, as markdown writes one; its own lines stay lines.
			const code = (block.children ?? [])
				.map((child) =>
					child.type === "linebreak" ? "\n" : (child.text ?? ""),
				)
				.join("");
			const language =
				block.language && block.language !== "plain" ? block.language : "";

			return [`\`\`\`${language}`, ...code.split("\n"), "```"];
		}
		if (block.type === "table") {
			// A grid keeps its rows: "| a | b |", which is also how markdown writes one.
			return (block.children ?? []).map(
				(row) =>
					`| ${(row.children ?? []).map((cell) => textOfNode(cell)).join(" | ")} |`,
			);
		}
		if (block.type === "sheet" && block.data)
			return gridLines(block.data as SheetData);
		const text = textOfNode(block);
		if (block.type === "heading" && index > 0 && block.tag !== "h1") {
			return [`## ${text}`];
		}

		return [text];
	});
}

/** One line per block, the first being the title: what the editor sends with each save for previews, search and #tags. */
export function plainText(body: string) {
	return linesOf(body).join("\n");
}

/**
 * What a note says, as plain text: for previews, search and #tags. A preview
 * leaves out the title, which a list already shows as the name.
 */
export function textOf(body: string, skipTitle = false) {
	const lines = linesOf(body);

	return (skipTitle ? lines.slice(1) : lines).join("\n").trim();
}

/** Apple Notes style: the first line with words in it is the note's name. */
export function nameOf(body: string) {
	const first = linesOf(body)
		.map((line) => line.trim())
		.find(Boolean);

	return (first ?? "").slice(0, 120) || UNTITLED;
}
