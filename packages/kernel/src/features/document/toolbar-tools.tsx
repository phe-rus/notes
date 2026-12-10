import { TOGGLE_LINK_COMMAND } from "@lexical/link";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { INSERT_HORIZONTAL_RULE_COMMAND } from "@lexical/react/LexicalHorizontalRuleNode";
import { INSERT_TABLE_COMMAND } from "@lexical/table";
import { ArrowLeftIcon } from "@passui/icons/arrow-left";
import { ArrowRightIcon } from "@passui/icons/arrow-right";
import { CheckListIcon } from "@passui/icons/check-list";
import { CodeIcon } from "@passui/icons/code";
import { CopyIcon } from "@passui/icons/copy";
import { ExternalLinkIcon } from "@passui/icons/external-link";
import { GridIcon } from "@passui/icons/grid";
import { HeadingIcon } from "@passui/icons/heading";
import { LayersIcon } from "@passui/icons/layers";
import { ListIcon } from "@passui/icons/list";
import { LockIcon } from "@passui/icons/lock";
import { MinusSignIcon } from "@passui/icons/minus-sign";
import { ParagraphIcon } from "@passui/icons/paragraph";
import { PlusSignIcon } from "@passui/icons/plus-sign";
import { QuoteIcon } from "@passui/icons/quote";
import { UnlinkIcon } from "@passui/icons/unlink";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { INDENT_CONTENT_COMMAND, OUTDENT_CONTENT_COMMAND } from "lexical";
import { IconButton, LENS } from "../../components/icon-button";
import {
	HIDE_SECRETS_COMMAND,
	TOGGLE_SECRET_COMMAND,
} from "./blocks/secret-plugin";
import { INSERT_SHEET_COMMAND } from "./blocks/sheet/sheet-node";
import { INSERT_TOC_COMMAND } from "./blocks/toc-node";
import { type BlockType, setBlockType } from "./document";

export function InsertTools({
	inTable,
	tip,
}: {
	inTable: boolean;
	tip?: number;
}) {
	const [editor] = useLexicalComposerContext();

	return (
		<DropdownMenu placement="top">
			<DropdownMenuTrigger
				render={
					<IconButton
						tier="tool"
						label="Insert"
						tipOffset={tip}
						onMouseDown={(event) => event.preventDefault()}
						className={LENS}
					/>
				}
			>
				<PlusSignIcon />
			</DropdownMenuTrigger>
			<DropdownMenuContent
				data-editor-panel
				className="[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:stroke-2"
			>
				<DropdownMenuLabel>Insert</DropdownMenuLabel>
				<DropdownMenuItem
					disabled={inTable}
					onSelect={() =>
						editor.dispatchCommand(INSERT_TABLE_COMMAND, {
							rows: "3",
							columns: "3",
							includeHeaders: { rows: true, columns: false },
						})
					}
				>
					<GridIcon /> Table
				</DropdownMenuItem>
				<DropdownMenuItem
					onSelect={() =>
						editor.dispatchCommand(INSERT_SHEET_COMMAND, undefined)
					}
				>
					<LayersIcon /> Spreadsheet
				</DropdownMenuItem>
				<DropdownMenuItem
					onSelect={() =>
						editor.dispatchCommand(TOGGLE_SECRET_COMMAND, undefined)
					}
				>
					<LockIcon /> Hide or show text (password, PIN)
				</DropdownMenuItem>
				<DropdownMenuItem
					onSelect={() =>
						editor.dispatchCommand(HIDE_SECRETS_COMMAND, undefined)
					}
				>
					<LockIcon /> Hide passwords in this note
				</DropdownMenuItem>
				<DropdownMenuItem
					onSelect={() => editor.dispatchCommand(INSERT_TOC_COMMAND, undefined)}
				>
					<ListIcon /> Table of contents
				</DropdownMenuItem>
				<DropdownMenuItem
					onSelect={() =>
						editor.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined)
					}
				>
					<MinusSignIcon /> Divider
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				<DropdownMenuLabel>Text style</DropdownMenuLabel>
				<DropdownMenuItem onSelect={() => setBlockType(editor, "heading")}>
					<HeadingIcon /> Heading
				</DropdownMenuItem>
				<DropdownMenuItem onSelect={() => setBlockType(editor, "subheading")}>
					<HeadingIcon /> Subheading
				</DropdownMenuItem>
				<DropdownMenuItem onSelect={() => setBlockType(editor, "heading4")}>
					<HeadingIcon /> Heading 4
				</DropdownMenuItem>
				<DropdownMenuItem onSelect={() => setBlockType(editor, "heading5")}>
					<HeadingIcon /> Heading 5
				</DropdownMenuItem>
				<DropdownMenuItem onSelect={() => setBlockType(editor, "heading6")}>
					<HeadingIcon /> Heading 6
				</DropdownMenuItem>
				<DropdownMenuItem onSelect={() => setBlockType(editor, "quote")}>
					<QuoteIcon /> Quote
				</DropdownMenuItem>
				<DropdownMenuItem onSelect={() => setBlockType(editor, "code")}>
					<CodeIcon /> Code
				</DropdownMenuItem>
				<DropdownMenuItem onSelect={() => setBlockType(editor, "body")}>
					<ParagraphIcon /> Plain text
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

/** All list styles and indentation are available without opening the style panel. */
export function ListChoices({
	block,
	tip,
}: {
	block: BlockType;
	tip?: number;
}) {
	const [editor] = useLexicalComposerContext();
	const inList = block === "bullet" || block === "number" || block === "check";
	return (
		<DropdownMenu placement="top">
			<DropdownMenuTrigger
				render={
					<IconButton
						tier="tool"
						label="Lists"
						tipOffset={tip}
						aria-pressed={inList}
						onMouseDown={(event) => event.preventDefault()}
						className={LENS}
					/>
				}
			>
				<ListIcon />
			</DropdownMenuTrigger>
			<DropdownMenuContent
				data-editor-panel
				className="[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:stroke-2"
			>
				<DropdownMenuLabel>Lists</DropdownMenuLabel>
				<DropdownMenuRadioGroup
					value={block}
					onValueChange={(value) => {
						if (
							value === "bullet" ||
							value === "number" ||
							value === "check" ||
							value === "body"
						)
							setBlockType(editor, value);
					}}
				>
					<DropdownMenuRadioItem value="bullet">
						<ListIcon /> Bulleted list
					</DropdownMenuRadioItem>
					<DropdownMenuRadioItem value="number">
						<span aria-hidden className="text-caption">
							1.
						</span>{" "}
						Numbered list
					</DropdownMenuRadioItem>
					<DropdownMenuRadioItem value="check">
						<CheckListIcon /> Checklist
					</DropdownMenuRadioItem>
					<DropdownMenuRadioItem value="body">
						<ParagraphIcon /> Plain text
					</DropdownMenuRadioItem>
				</DropdownMenuRadioGroup>
				<DropdownMenuSeparator />
				<DropdownMenuItem
					disabled={!inList}
					onSelect={() =>
						editor.dispatchCommand(INDENT_CONTENT_COMMAND, undefined)
					}
				>
					<ArrowRightIcon /> Indent
				</DropdownMenuItem>
				<DropdownMenuItem
					disabled={!inList}
					onSelect={() =>
						editor.dispatchCommand(OUTDENT_CONTENT_COMMAND, undefined)
					}
				>
					<ArrowLeftIcon /> Outdent
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

/** While the caret is in a link: open it, copy it, or take the link off and keep the words. */
export function LinkTools({ url, tip }: { url: string; tip?: number }) {
	const [editor] = useLexicalComposerContext();

	return (
		<div
			role="toolbar"
			aria-label="Link tools"
			className="flex items-center gap-0.5"
		>
			<IconButton
				tier="tool"
				tipOffset={tip}
				label="Open link"
				onMouseDown={(event) => event.preventDefault()}
				onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
			>
				<ExternalLinkIcon />
			</IconButton>
			<IconButton
				tier="tool"
				tipOffset={tip}
				label="Copy link"
				onMouseDown={(event) => event.preventDefault()}
				onClick={() => void navigator.clipboard.writeText(url)}
			>
				<CopyIcon />
			</IconButton>
			<IconButton
				tier="tool"
				tipOffset={tip}
				label="Remove link"
				onMouseDown={(event) => event.preventDefault()}
				onClick={() => editor.dispatchCommand(TOGGLE_LINK_COMMAND, null)}
			>
				<UnlinkIcon />
			</IconButton>
		</div>
	);
}

/** While the caret is in a list: move the item out or in a level. */
export function ListTools({ tip }: { tip?: number }) {
	const [editor] = useLexicalComposerContext();

	return (
		<div
			role="toolbar"
			aria-label="List tools"
			className="flex items-center gap-0.5"
		>
			<IconButton
				tier="tool"
				tipOffset={tip}
				label="Outdent"
				onMouseDown={(event) => event.preventDefault()}
				onClick={() =>
					editor.dispatchCommand(OUTDENT_CONTENT_COMMAND, undefined)
				}
			>
				<ArrowLeftIcon />
			</IconButton>
			<IconButton
				tier="tool"
				tipOffset={tip}
				label="Indent"
				onMouseDown={(event) => event.preventDefault()}
				onClick={() =>
					editor.dispatchCommand(INDENT_CONTENT_COMMAND, undefined)
				}
			>
				<ArrowRightIcon />
			</IconButton>
		</div>
	);
}
