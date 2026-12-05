import type { Editor } from "@tiptap/react";

export type SlashCommand = {
	label: string;
	hint: string;
	/** Extra words that also find it. */
	words: string;
	run: (editor: Editor) => void;
};

/** What the "/" menu offers. Each one replaces the typed "/…" with a block. */
export const slashCommands: SlashCommand[] = [
	{
		label: "Text",
		hint: "Plain paragraph",
		words: "paragraph body",
		run: (e) => e.chain().focus().setParagraph().run(),
	},
	{
		label: "Title",
		hint: "Big heading",
		words: "h1 heading",
		run: (e) => e.chain().focus().setHeading({ level: 1 }).run(),
	},
	{
		label: "Heading",
		hint: "Section heading",
		words: "h2",
		run: (e) => e.chain().focus().setHeading({ level: 2 }).run(),
	},
	{
		label: "Subheading",
		hint: "Smaller heading",
		words: "h3",
		run: (e) => e.chain().focus().setHeading({ level: 3 }).run(),
	},
	{
		label: "Checklist",
		hint: "Things to tick off",
		words: "todo task check",
		run: (e) => e.chain().focus().toggleTaskList().run(),
	},
	{
		label: "Bulleted list",
		hint: "A simple list",
		words: "ul bullets",
		run: (e) => e.chain().focus().toggleBulletList().run(),
	},
	{
		label: "Numbered list",
		hint: "A list in order",
		words: "ol numbers",
		run: (e) => e.chain().focus().toggleOrderedList().run(),
	},
	{
		label: "Table",
		hint: "Rows and columns",
		words: "grid sheet",
		run: (e) =>
			e
				.chain()
				.focus()
				.insertTable({ rows: 3, cols: 3, withHeaderRow: true })
				.run(),
	},
	{
		label: "Quote",
		hint: "Set a passage apart",
		words: "blockquote",
		run: (e) => e.chain().focus().toggleBlockquote().run(),
	},
	{
		label: "Code",
		hint: "Monospaced block",
		words: "snippet",
		run: (e) => e.chain().focus().toggleCodeBlock().run(),
	},
	{
		label: "Divider",
		hint: "A thin line",
		words: "rule hr line",
		run: (e) => e.chain().focus().setHorizontalRule().run(),
	},
];

export function matchSlash(query: string) {
	const needle = query.trim().toLowerCase();

	return slashCommands.filter((command) =>
		`${command.label} ${command.words}`.toLowerCase().includes(needle),
	);
}
