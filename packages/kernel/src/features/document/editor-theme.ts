import type { EditorThemeClasses } from "lexical";
import { TAG_PILL } from "../../utils/tag-hue";

/**
 * The note's look, as classes on Lexical's own nodes. The reading type itself
 * is PassUI's `typeset typeset-lg` (headings, lists, quotes, code, links,
 * rules); what is set here is only what typeset does not decide: the page's
 * Font and Spacing choices (typography.ts) fed into typeset's variables, the
 * gap between blocks, checklists, tables and tags.
 */

/** A list's items one under another with only a hairline between. */
const LIST = "flex flex-col gap-px ps-[1em]";

/** A checklist circle, sized to the line it sits on and centred on it. */
const CHECK = [
	"relative list-none ps-6",
	"[--box:1.0625rem] [--box-top:calc((var(--li-leading)*var(--typeset-size,1rem)-var(--box))/2-0.08em)]",
	"before:absolute before:start-0 before:top-(--box-top) before:box-border before:size-(--box)",
	"before:cursor-pointer before:rounded-full before:border-[1.5px] before:border-label-tertiary before:content-['']",
].join(" ");

const CHECKED = [
	"text-label-tertiary line-through before:border-accent before:bg-accent",
	"after:absolute after:start-1.5 after:top-[calc(var(--box-top)+0.1875rem)] after:h-2 after:w-1 after:rotate-45",
	"after:border-0 after:border-r-[1.5px] after:border-b-[1.5px] after:border-solid after:border-white after:pointer-events-none after:content-['']",
].join(" ");

/** A table cell: hairline rules, a formula showing its result until the caret is in it, numbers on the right. */
const CELL = [
	"relative border-separator border-b-[0.5px] border-e-[0.5px] px-2 py-[0.375rem] text-start align-middle last:border-e-0",
	"data-focus:shadow-[inset_0_0_0_1.5px_var(--color-accent)]",
	"data-num:text-end data-num:tabular-nums",
	"data-result:not-data-editing:text-transparent data-result:not-data-editing:[&_p]:text-transparent!",
	"data-result:not-data-editing:overflow-hidden data-result:not-data-editing:whitespace-nowrap",
	"data-result:not-data-editing:after:pointer-events-none data-result:not-data-editing:after:absolute data-result:not-data-editing:after:inset-0",
	"data-result:not-data-editing:after:flex data-result:not-data-editing:after:items-center data-result:not-data-editing:after:justify-end",
	"data-result:not-data-editing:after:p-[inherit] data-result:not-data-editing:after:font-semibold data-result:not-data-editing:after:text-label",
	"data-result:not-data-editing:after:tabular-nums data-result:not-data-editing:after:content-[attr(data-result)]",
].join(" ");

export const editorTheme: EditorThemeClasses = {
	root: [
		"typeset typeset-lg [&>:is(h1,h2,h3)+*]:-mt-[calc(var(--gap)*0.4)] [--li-leading:max(1.4,calc(var(--typeset-leading,1.75)-0.2))] flex min-h-48 flex-col gap-(--gap) text-label antialiased outline-none",
		"[--gap:var(--note-gap,0.65rem)] [--muted-foreground:var(--color-label)] [--typeset-font-body:var(--note-serif)]",
		"[--typeset-font-heading:var(--note-serif)] [--typeset-leading:var(--note-leading,1.75)] [font-optical-sizing:auto]",
	].join(" "),
	// typeset gives a paragraph "normal" leading; the Spacing choice lives in the leading.
	paragraph: [
		"leading-(--typeset-leading)",
		"[div:is(:has(>.note-table),[data-note-block])+&]:min-h-10 [div:is(:has(>.note-table),[data-note-block])+&]:cursor-text",
		"[div:is(:has(>.note-table),[data-note-block])+&:has(>br:only-child)]:before:pointer-events-none",
		"[div:is(:has(>.note-table),[data-note-block])+&:has(>br:only-child)]:before:float-left [div:is(:has(>.note-table),[data-note-block])+&:has(>br:only-child)]:before:h-0",
		`[div:is(:has(>.note-table),[data-note-block])+&:has(>br:only-child)]:before:text-label-tertiary [div:is(:has(>.note-table),[data-note-block])+&:has(>br:only-child)]:before:content-["Write._type_'/'_for_commands..."]`,
	].join(" "),
	// The first line is the note's name; empty, it reads "Untitled".
	heading: {
		h1: "not-first:mt-(--gap) first:has-[>br:only-child]:before:pointer-events-none first:has-[>br:only-child]:before:float-left first:has-[>br:only-child]:before:h-0 first:has-[>br:only-child]:before:text-label-tertiary first:has-[>br:only-child]:before:content-['Untitled']",
		h2: "not-first:mt-[calc(var(--gap)*0.5)]",
		h3: "not-first:mt-[calc(var(--gap)*0.5)]",
		h4: "not-first:mt-[calc(var(--gap)*0.5)]",
		h5: "not-first:mt-[calc(var(--gap)*0.5)]",
		h6: "not-first:mt-[calc(var(--gap)*0.5)]",
	},
	code: "code-block relative block overflow-x-auto whitespace-pre rounded-xl bg-fill pt-9 pr-4 pb-3 pl-14 font-mono text-sm! leading-6",
	codeHighlight: {
		comment: "text-label-tertiary",
		prolog: "text-label-tertiary",
		keyword: "text-accent-text",
		atrule: "text-accent-text",
		selector: "text-accent-text",
		string: "text-warning",
		attr: "text-warning",
		number: "text-danger",
		boolean: "text-danger",
		constant: "text-danger",
		function: "text-success",
		property: "text-success",
		"class-name": "text-success",
		operator: "text-label-secondary",
		punctuation: "text-label-secondary",
	},
	link: "cursor-pointer text-accent-text underline decoration-accent-text/40 underline-offset-[0.2em] hover:decoration-accent-text",
	hashtag: `note-tag mx-[0.08em] cursor-pointer rounded-full px-[0.55em] pt-[0.06em] pb-[0.1em] text-[0.86em] font-medium box-decoration-clone transition-transform hover:-translate-y-px ${TAG_PILL}`,
	hr: "my-4",
	hrSelected: "border-t-accent!",
	table:
		"note-table w-full table-fixed border-separate border-spacing-0 border-b-0 font-sans [--typeset-size:0.9375rem] [--typeset-leading:1.4] text-[length:var(--typeset-size)]",
	tableScrollableWrapper:
		"my-1 overflow-x-auto overscroll-x-contain [&::-webkit-scrollbar]:hidden [scrollbar-width:none]",
	tableCell: CELL,
	tableCellHeader:
		"overflow-hidden border-t-[0.5px] bg-fill/45 font-medium text-ellipsis whitespace-nowrap text-label",
	tableCellSelected:
		"after:pointer-events-none after:absolute after:inset-0 after:bg-accent/15 after:content-['']",
	list: {
		// Items sit close: a hairline gap and a line a little tighter than a paragraph's, never padding.
		ul: LIST,
		ol: LIST,
		checklist: `${LIST} ps-0!`,
		listitem: "leading-(--li-leading)",
		listitemChecked: `${CHECK} ${CHECKED}`,
		listitemUnchecked: CHECK,
		nested: { listitem: "list-none" },
	},
	mark: "cursor-pointer rounded-sm border-b-2 border-accent/50 bg-accent/10",
	text: {
		bold: "font-bold",
		italic: "italic",
		underline: "underline",
		strikethrough: "line-through",
		underlineStrikethrough: "underline line-through",
		highlight: "rounded-sm bg-accent/20",
		subscript: "align-sub text-[0.75em]",
		superscript: "align-super text-[0.75em]",
	},
};
