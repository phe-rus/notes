import { CheckListPlugin } from "@lexical/react/LexicalCheckListPlugin";
import { ClickableLinkPlugin } from "@lexical/react/LexicalClickableLinkPlugin";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HashtagPlugin } from "@lexical/react/LexicalHashtagPlugin";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { HorizontalRulePlugin } from "@lexical/react/LexicalHorizontalRulePlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { MarkdownShortcutPlugin } from "@lexical/react/LexicalMarkdownShortcutPlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { TabIndentationPlugin } from "@lexical/react/LexicalTabIndentationPlugin";
import { TablePlugin } from "@lexical/react/LexicalTablePlugin";
import { $createHeadingNode } from "@lexical/rich-text";
import { $isTableCellNode, TableNode } from "@lexical/table";
import { $findMatchingParent, mergeRegister } from "@lexical/utils";
import {
	$createParagraphNode,
	$getRoot,
	$getSelection,
	$isParagraphNode,
	$isRangeSelection,
	$isRootNode,
	COMMAND_PRIORITY_EDITOR,
	type LexicalEditor,
	type LexicalNode,
	type NodeKey,
} from "lexical";
import { type ReactNode, useEffect, useState } from "react";
import { AudioNode, INSERT_AUDIO_COMMAND } from "./blocks/audio-node";
import { BlockContinuationPlugin } from "./blocks/block-continuation";
import { ColumnsPlugin } from "./blocks/columns-plugin";
import { ContentsRailPlugin } from "./blocks/contents-rail-plugin";
import { HeadingFoldPlugin } from "./blocks/heading-fold-plugin";
import {
	ImageGridNode,
	INSERT_IMAGE_GRID_COMMAND,
} from "./blocks/image-grid-node";
import { ImageNode, INSERT_IMAGE_COMMAND } from "./blocks/image-node";
import { markInkInserted } from "./blocks/ink/ink-block";
import { $createInkNode, INSERT_INK_COMMAND } from "./blocks/ink/ink-node";
import {
	INSERT_LINK_CARD_COMMAND,
	LinkCardNode,
} from "./blocks/link-card-node";
import {
	NoteReferencePlugin,
	NoteReferencesContext,
	type ReferenceTarget,
} from "./blocks/note-reference";
import { PenPlugin } from "./blocks/pen/pen-plugin";
import { SecretPlugin } from "./blocks/secret-plugin";
import { INSERT_SHEET_COMMAND, SheetNode } from "./blocks/sheet/sheet-node";
import { FormulaAssist } from "./blocks/table/formula-assist";
import { NumericCellsPlugin, TagHuePlugin } from "./blocks/table/numeric-cells";
import { TableGripsPlugin } from "./blocks/table/table-grips";
import { TableResizePlugin } from "./blocks/table/table-resize";
import { INSERT_TOC_COMMAND, TocNode } from "./blocks/toc-node";
import { TogglePlugin } from "./blocks/toggle-plugin";
import { CalculationPlugin } from "./calculation-plugin";
import { CalloutPlugin } from "./callout-plugin";
import { CodeBlockPlugin } from "./code-block-plugin";
import {
	editorNodes,
	initialState,
	markdownTransformers,
	sanitizeUrl,
	UNTITLED,
} from "./document";
import { DragHandlePlugin } from "./drag-handle";
import { editorTheme } from "./editor-theme";
import { FindPlugin } from "./find-plugin";
import { FloatingToolbar } from "./floating-toolbar";
import { LineHintPlugin } from "./line-hint-plugin";
import { LinkHoverPlugin } from "./link-hover-plugin";
import { LinkPastePlugin } from "./link-paste-plugin";
import { type NoteSaving, SavePlugin } from "./save-plugin";
import { ShortcutsPlugin } from "./shortcuts-plugin";
import { SlashPlugin } from "./slash-plugin";
import { EmojiPlugin, MentionPlugin } from "./suggest-plugins";
import { WritingTools } from "./toolbar";
import { typographyStyle, useTypography } from "./typography";

type Props = NoteSaving & {
	id: string;
	/** The note's name, which the first line follows. */
	name: string;
	/** The body the note opens with, read from its file. */
	body: string;
	/** What sits above the page: the folder line, a summary band. */
	header?: ReactNode;
	/** Changes when the text was changed outside the page, so it opens fresh. */
	reloadKey?: number;
	/** A #tag was clicked. */
	onOpenTag?: (tag: string) => void;
	referenceTargets?: ReferenceTarget[];
	onOpenNote?: (id: string) => void;
	footer?: ReactNode;
	onAddHeadingReady?: (add: (() => void) | null) => void;
	/** Asked before a hidden value (password, PIN) is shown; true lets it show. */
	onRevealSecret?: () => Promise<boolean>;
};

function OutlinePlugin({ onReady }: { onReady: Props["onAddHeadingReady"] }) {
	const [editor] = useLexicalComposerContext();
	useEffect(() => {
		onReady?.(() => {
			editor.update(() => {
				const heading = $createHeadingNode("h2");
				$getRoot().append(heading);
				heading.selectStart();
			});
			editor.focus();
		});
		return () => onReady?.(null);
	}, [editor, onReady]);
	return null;
}

/**
 * Puts a block of its own after the one the caret is in, never inside it (a
 * list item), and leaves a line under it to carry on typing. In a table cell
 * it stays in the cell, so a photo or recording belongs to its row (a receipt
 * beside the payment it proves).
 */
function $insertBlock(node: LexicalNode): NodeKey {
	const selection = $getSelection();
	// A table cell is a root of its own in Lexical, so climb to the block under the page or the cell.
	const top = $isRangeSelection(selection)
		? $findMatchingParent(
				selection.anchor.getNode(),
				(node) =>
					$isRootNode(node.getParent()) || $isTableCellNode(node.getParent()),
			)
		: null;
	if (!top) $getRoot().append(node);
	else if ($isParagraphNode(top) && top.isEmpty()) top.replace(node);
	else top.insertAfter(node);
	if (!node.getNextSibling()) node.insertAfter($createParagraphNode());
	node.getNextSibling()?.selectStart();

	return node.getKey();
}

/** A block that was just inserted arrives (rise and fade) and is brought into view. */
function arrive(editor: LexicalEditor, key: NodeKey) {
	// Lexical writes the DOM in a microtask; look once it has.
	setTimeout(() => {
		const element = editor.getElementByKey(key);
		if (!element) return;
		element.classList.add("note-arrive");
		element.scrollIntoView({ block: "nearest", behavior: "smooth" });
	}, 0);
}

/** Puts a picture, recording, link card or handwriting page in the text when the tools ask for one. */
function ImagePlugin() {
	const [editor] = useLexicalComposerContext();
	useEffect(
		() =>
			mergeRegister(
				// Tables arrive through Lexical's own command; bring a new one into view too.
				editor.registerMutationListener(
					TableNode,
					(mutations) => {
						for (const [key, kind] of mutations) {
							if (kind === "created") arrive(editor, key);
						}
					},
					{ skipInitialization: true },
				),
				editor.registerCommand(
					INSERT_IMAGE_GRID_COMMAND,
					(images) => {
						arrive(editor, $insertBlock(new ImageGridNode(images)));
						return true;
					},
					COMMAND_PRIORITY_EDITOR,
				),
				editor.registerCommand(
					INSERT_IMAGE_COMMAND,
					({ src, alt, blobId, mime }) => {
						arrive(editor, $insertBlock(new ImageNode(src, alt, blobId, mime)));

						return true;
					},
					COMMAND_PRIORITY_EDITOR,
				),
				editor.registerCommand(
					INSERT_AUDIO_COMMAND,
					({ src, durationMs, blobId, mime }) => {
						arrive(
							editor,
							$insertBlock(new AudioNode(src, durationMs, "", blobId, mime)),
						);

						return true;
					},
					COMMAND_PRIORITY_EDITOR,
				),
				editor.registerCommand(
					INSERT_TOC_COMMAND,
					() => {
						arrive(editor, $insertBlock(new TocNode()));

						return true;
					},
					COMMAND_PRIORITY_EDITOR,
				),
				editor.registerCommand(
					INSERT_SHEET_COMMAND,
					(data) => {
						arrive(editor, $insertBlock(new SheetNode(data)));

						return true;
					},
					COMMAND_PRIORITY_EDITOR,
				),
				editor.registerCommand(
					INSERT_LINK_CARD_COMMAND,
					({ url }) => {
						arrive(editor, $insertBlock(new LinkCardNode(url)));

						return true;
					},
					COMMAND_PRIORITY_EDITOR,
				),
				editor.registerCommand(
					INSERT_INK_COMMAND,
					() => {
						markInkInserted();
						arrive(editor, $insertBlock($createInkNode()));

						return true;
					},
					COMMAND_PRIORITY_EDITOR,
				),
			),
		[editor],
	);

	return null;
}

/**
 * The page of a note: one document of blocks, edited in one place. The first
 * line is the Title and the note's name follows it. The tools at the foot and
 * the "/" menu add more blocks. Saves shortly after you stop and when you leave.
 */
export function NoteEditor({
	id,
	name,
	body,
	header,
	reloadKey = 0,
	onOpenTag,
	referenceTargets = [],
	onOpenNote,
	footer,
	onAddHeadingReady,
	onRevealSecret,
	...saving
}: Props) {
	const typography = useTypography();
	// The page the drag handle sits in (it is placed against this box).
	const [page, setPage] = useState<HTMLDivElement | null>(null);

	return (
		<article
			key={id}
			style={typographyStyle(typography)}
			className="relative flex h-full min-h-0 w-full flex-col overflow-hidden"
		>
			{/* A new note gets a fresh editor, so nothing carries over. */}
			<NoteReferencesContext.Provider
				value={{ notes: referenceTargets, currentId: id, onOpen: onOpenNote }}
			>
				<LexicalComposer
					key={`${id}:${reloadKey}`}
					initialConfig={{
						namespace: `notables:${id}`,
						theme: editorTheme,
						nodes: editorNodes,
						editorState: initialState(body, name),
						onError: (error) => console.error(error),
					}}
				>
					<HistoryPlugin />
					<HashtagPlugin />
					<NumericCellsPlugin />
					<FormulaAssist />
					<TagHuePlugin onOpenTag={onOpenTag} />
					<ListPlugin />
					<CheckListPlugin />
					<LinkPlugin validateUrl={(url) => sanitizeUrl(url) !== null} />
					<ClickableLinkPlugin newTab />
					<LinkHoverPlugin />
					<HorizontalRulePlugin />
					<TabIndentationPlugin />
					<TablePlugin
						hasCellMerge
						hasCellBackgroundColor={false}
						hasHorizontalScroll
					/>
					<TableResizePlugin />
					<BlockContinuationPlugin />
					<TableGripsPlugin />
					<MarkdownShortcutPlugin transformers={markdownTransformers} />
					<ImagePlugin />
					<OutlinePlugin onReady={onAddHeadingReady} />
					<NoteReferencePlugin />
					<CalculationPlugin />
					<CodeBlockPlugin />
					<CalloutPlugin />
					<LinkPastePlugin />
					<FindPlugin />
					<SecretPlugin confirmReveal={onRevealSecret} />
					{/* The page scrolls above the tools, so an open context row never covers a cell. */}
					<div
						data-note-scroll
						className="@container min-h-0 flex-1 overflow-y-auto scroll-pt-16 scroll-pb-32"
					>
						<div className="mx-auto flex w-full max-w-150 flex-col gap-3 px-6 pt-24 pb-40">
							{header}
							<div ref={setPage} className="relative -mx-8 px-8">
								<RichTextPlugin
									contentEditable={
										<ContentEditable
											aria-label="Note text"
											className="outline-none"
											aria-placeholder={UNTITLED}
											placeholder={() => null}
										/>
									}
									ErrorBoundary={LexicalErrorBoundary}
								/>
							</div>
							{footer}
						</div>
					</div>
					<SlashPlugin />
					<LineHintPlugin />
					<ShortcutsPlugin />
					<TogglePlugin />
					<HeadingFoldPlugin />
					<ColumnsPlugin />
					<ContentsRailPlugin />
					<EmojiPlugin />
					<MentionPlugin />
					<SavePlugin id={id} name={name} {...saving} />
					{page && <DragHandlePlugin anchor={page} />}
					{page && <PenPlugin anchor={page} />}
					<FloatingToolbar />
					<WritingTools />
				</LexicalComposer>
			</NoteReferencesContext.Provider>
		</article>
	);
}
