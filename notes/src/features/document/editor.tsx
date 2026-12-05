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
import { TableNode } from "@lexical/table";
import { $findMatchingParent, mergeRegister } from "@lexical/utils";
import { FolderIcon } from "@passui/icons/folder";
import { Text } from "@passui/react/text";
import { useSelector } from "@tanstack/react-store";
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
import { useEffect } from "react";
import {
	AudioNode,
	INSERT_AUDIO_COMMAND,
} from "@/features/document/audio-node";
import {
	editorNodes,
	initialState,
	markdownTransformers,
	sanitizeUrl,
	UNTITLED,
} from "@/features/document/document";
import { editorTheme } from "@/features/document/editor-theme";
import {
	ImageNode,
	INSERT_IMAGE_COMMAND,
} from "@/features/document/image-node";
import { markInkInserted } from "@/features/document/ink/ink-block";
import {
	$createInkNode,
	INSERT_INK_COMMAND,
} from "@/features/document/ink/ink-node";
import {
	INSERT_LINK_CARD_COMMAND,
	LinkCardNode,
} from "@/features/document/link-card-node";
import { NoteSummary } from "@/features/document/note-summary";
import {
	NumericCellsPlugin,
	TagHuePlugin,
} from "@/features/document/numeric-cells";
import { SavePlugin } from "@/features/document/save-plugin";
import { SlashPlugin } from "@/features/document/slash-plugin";
import { TableGripsPlugin } from "@/features/document/table-grips";
import { TableResizePlugin } from "@/features/document/table-resize";
import { WritingTools } from "@/features/document/toolbar";
import { typographyStyle, useTypography } from "@/features/document/typography";
import { externalEdits } from "@/features/notebooks/external";
import type { Artifact } from "@/features/notebooks/notebook";
import { formatWhen } from "@/lib/format-age";

type Props = {
	note: Artifact;
	/** The body the note opens with, read from its file. */
	body: string;
	/** The folder the note sits in, as the small line above the title. */
	folderName?: string;
};

/**
 * Puts a block of its own after the one the caret is in, never inside it (a
 * table cell, a list item), and leaves a line under it to carry on typing.
 */
function $insertBlock(node: LexicalNode): NodeKey {
	const selection = $getSelection();
	// A table cell is a root of its own in Lexical, so climb to the block under the page.
	const top = $isRangeSelection(selection)
		? $findMatchingParent(selection.anchor.getNode(), (node) =>
				$isRootNode(node.getParent()),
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
export function NoteEditor({ note, body, folderName }: Props) {
	const typography = useTypography();
	// An edit made outside the app gives the page a fresh editor, so it shows the new text.
	const outside = useSelector(externalEdits);

	return (
		<article
			key={note.id}
			style={typographyStyle(typography)}
			className="note-open mx-auto flex min-h-full w-full max-w-150 flex-col gap-3 px-6 pt-12 pb-5"
		>
			{folderName && (
				<span className="flex items-center gap-1.5">
					<FolderIcon
						className="size-3.5 fill-accent text-accent"
						aria-hidden
					/>
					<Text as="span" size="footnote" tone="secondary">
						{folderName} · {formatWhen(note.updatedAt, Date.now())}
					</Text>
				</span>
			)}
			<NoteSummary note={note} />
			{/* A new note gets a fresh editor, so nothing carries over. */}
			<LexicalComposer
				key={`${note.id}:${outside}`}
				initialConfig={{
					namespace: `notables:${note.id}`,
					theme: editorTheme,
					nodes: editorNodes,
					editorState: initialState(body),
					onError: (error) => console.error(error),
				}}
			>
				<HistoryPlugin />
				<HashtagPlugin />
				<NumericCellsPlugin />
				<TagHuePlugin />
				<ListPlugin />
				<CheckListPlugin />
				<LinkPlugin validateUrl={(url) => sanitizeUrl(url) !== null} />
				<ClickableLinkPlugin newTab />
				<HorizontalRulePlugin />
				<TabIndentationPlugin />
				<TablePlugin
					hasCellMerge
					hasCellBackgroundColor={false}
					hasHorizontalScroll
				/>
				<TableResizePlugin />
				<TableGripsPlugin />
				<MarkdownShortcutPlugin transformers={markdownTransformers} />
				<ImagePlugin />
				<div className="relative mb-20">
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
				<SlashPlugin />
				<SavePlugin note={note} />
				<WritingTools />
			</LexicalComposer>
		</article>
	);
}
