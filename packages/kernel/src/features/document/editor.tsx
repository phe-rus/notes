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
import { cn } from "@passui/react/cn";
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
import { BlockTintPlugin } from "./blocks/block-tint";
import { ColumnsPlugin } from "./blocks/columns-plugin";
import { ContentsRailPlugin } from "./blocks/contents-rail-plugin";
import {
	type DatabaseChoice,
	DatabaseViewNode,
	DatabaseViewsContext,
	INSERT_DATABASE_VIEW_COMMAND,
} from "./blocks/database-view-node";
import { EquationNode, INSERT_EQUATION_COMMAND } from "./blocks/equation-node";
import { FileNode, INSERT_FILE_COMMAND } from "./blocks/file-node";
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
	NoteReferenceNode,
	NoteReferencePlugin,
	NoteReferencesContext,
	type ReferenceTarget,
} from "./blocks/note-reference";
import { PenPlugin } from "./blocks/pen/pen-plugin";
import { SecretPlugin } from "./blocks/secret-plugin";
import { INSERT_SHEET_COMMAND, SheetNode } from "./blocks/sheet/sheet-node";
import {
	INSERT_SYNCED_BLOCK_COMMAND,
	SyncedBlockNode,
	SyncedBlocksContext,
} from "./blocks/synced-block-node";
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
import {
	$removeComment,
	CommentPlugin,
	type Comments,
	CommentsContext,
} from "./margin-comments";
import { PasteImagesPlugin } from "./paste-images-plugin";
import { type NoteSaving, SavePlugin } from "./save-plugin";
import { ShortcutsPlugin } from "./shortcuts-plugin";
import { SlashPlugin } from "./slash-plugin";
import { EmojiPlugin, MentionPlugin } from "./suggest-plugins";
import { WritingTools } from "./toolbar";
import { typographyStyle, useTypography } from "./typography";
import { useEditorViewport } from "./use-editor-viewport";

type Props = NoteSaving & {
	id: string;
	/** The note's name, which the first line follows. */
	name: string;
	/** The body the note opens with, read from its file. */
	body: string;
	/** What sits above the page: the folder line, a summary band. */
	header?: ReactNode;
	/** How wide the page runs: the default, a reading column, or wider. */
	width?: "narrow" | "wide";
	/** Body text a step smaller, for this note. */
	smallText?: boolean;
	/** Changes when the text was changed outside the page, so it opens fresh. */
	reloadKey?: number;
	/** A #tag was clicked. */
	onOpenTag?: (tag: string) => void;
	referenceTargets?: ReferenceTarget[];
	/** Folders a "Database view" block can show, and how the app draws one. */
	databaseFolders?: DatabaseChoice[];
	renderDatabase?: (folderId: string) => ReactNode;
	/** How the "Synced block" reads, writes and makes the note that holds its words. */
	syncedBlocks?: {
		useBody: (id: string) => string | undefined;
		save: (id: string, body: string, text: string) => unknown;
		create?: () => Promise<string | null>;
	};
	/** The margin comments of this note, by id, and how to keep them. */
	comments?: Comments;
	onCommentsChange?: (comments: Comments) => void;
	onOpenNote?: (id: string) => void;
	/** Makes a note inside this one for the "Sub-note" block; gives its id. */
	onCreateSubnote?: () => Promise<string | null>;
	/** Hands out a way to put a sub-note block at the end of the open page. */
	onAppendPageReady?:
		| ((append: ((id: string) => void) | null) => void)
		| undefined;
	footer?: ReactNode;
	onAddHeadingReady?: (add: (() => void) | null) => void;
	/** Asked before a hidden value (password, PIN) is shown; true lets it show. */
	onRevealSecret?: () => Promise<boolean>;
};

function AppendPagePlugin({
	onReady,
}: {
	onReady: Props["onAppendPageReady"];
}) {
	const [editor] = useLexicalComposerContext();
	useEffect(() => {
		onReady?.((targetId) => {
			editor.update(() => {
				$getRoot().append(new NoteReferenceNode(targetId, "page"));
			});
		});
		return () => onReady?.(null);
	}, [editor, onReady]);
	return null;
}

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
					INSERT_SYNCED_BLOCK_COMMAND,
					() => {
						arrive(editor, $insertBlock(new SyncedBlockNode()));
						return true;
					},
					COMMAND_PRIORITY_EDITOR,
				),
				editor.registerCommand(
					INSERT_DATABASE_VIEW_COMMAND,
					() => {
						arrive(editor, $insertBlock(new DatabaseViewNode()));
						return true;
					},
					COMMAND_PRIORITY_EDITOR,
				),
				editor.registerCommand(
					INSERT_EQUATION_COMMAND,
					() => {
						arrive(editor, $insertBlock(new EquationNode()));
						return true;
					},
					COMMAND_PRIORITY_EDITOR,
				),
				editor.registerCommand(
					INSERT_FILE_COMMAND,
					({ kind }) => {
						arrive(editor, $insertBlock(new FileNode(kind)));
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

/** Holds the note's margin comments and hands them to the tools that add, show and resolve them. */
function CommentsHost({
	saved,
	onChange,
	children,
}: {
	saved: Comments;
	onChange?: (comments: Comments) => void;
	children: ReactNode;
}) {
	const [editor] = useLexicalComposerContext();
	const [comments, setComments] = useState(saved);
	const keep = (next: Comments) => {
		setComments(next);
		onChange?.(next);
	};

	return (
		<CommentsContext.Provider
			value={{
				comments,
				add: (commentId, text) =>
					keep({ ...comments, [commentId]: { text, at: Date.now() } }),
				resolve: (commentId) => {
					const { [commentId]: _gone, ...rest } = comments;
					keep(rest);
					editor.update(() => $removeComment(commentId));
				},
			}}
		>
			{children}
		</CommentsContext.Provider>
	);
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
	width,
	smallText = false,
	reloadKey = 0,
	onOpenTag,
	referenceTargets = [],
	databaseFolders = [],
	renderDatabase,
	syncedBlocks,
	comments: savedComments = {},
	onCommentsChange,
	onOpenNote,
	footer,
	onAddHeadingReady,
	onCreateSubnote,
	onAppendPageReady,
	onRevealSecret,
	...saving
}: Props) {
	const typography = useTypography();
	// The page the drag handle sits in (it is placed against this box).
	const [page, setPage] = useState<HTMLDivElement | null>(null);
	const viewport = useEditorViewport();

	return (
		<article
			ref={viewport}
			key={id}
			style={typographyStyle(typography)}
			data-small-text={smallText || undefined}
			className="relative flex h-full min-h-0 w-full flex-col overflow-hidden"
		>
			{/* A new note gets a fresh editor, so nothing carries over. */}
			<SyncedBlocksContext.Provider
				value={syncedBlocks ?? { useBody: () => undefined, save: () => {} }}
			>
				<DatabaseViewsContext.Provider
					value={{ folders: databaseFolders, render: renderDatabase }}
				>
					<NoteReferencesContext.Provider
						value={{
							notes: referenceTargets,
							currentId: id,
							onOpen: onOpenNote,
							onCreate: onCreateSubnote,
						}}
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
							<BlockTintPlugin />
							<AppendPagePlugin onReady={onAppendPageReady} />
							<CalculationPlugin />
							<CodeBlockPlugin />
							<CalloutPlugin />
							<LinkPastePlugin />
							<PasteImagesPlugin />
							<FindPlugin />
							<SecretPlugin confirmReveal={onRevealSecret} />
							{/* The page scrolls above the tools, so an open context row never covers a cell. */}
							<div
								data-note-scroll
								className="@container min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-x-none scroll-pt-16 scroll-pb-32"
							>
								<div
									className={cn(
										"mx-auto flex w-11/12 min-w-0 flex-col gap-3 pt-24 pb-40 max-md:ms-14 max-md:me-4 max-md:w-auto",
										width === "narrow"
											? "md:max-w-2xl"
											: width === "wide"
												? "md:max-w-4xl lg:max-w-6xl xl:max-w-7xl"
												: "md:max-w-3xl lg:max-w-4xl xl:max-w-4xl 2xl:max-w-3xl",
									)}
								>
									{header}
									<div
										ref={setPage}
										className="relative -mx-8 px-8 max-md:mx-0 max-md:px-0"
									>
										<RichTextPlugin
											contentEditable={
												<ContentEditable
													aria-label="Note text"
													className="min-w-0 break-words outline-none"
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
							<CommentsHost saved={savedComments} onChange={onCommentsChange}>
								<CommentPlugin />
								<FloatingToolbar />
							</CommentsHost>
							<WritingTools />
						</LexicalComposer>
					</NoteReferencesContext.Provider>
				</DatabaseViewsContext.Provider>
			</SyncedBlocksContext.Provider>
		</article>
	);
}
