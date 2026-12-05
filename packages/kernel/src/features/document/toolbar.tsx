import { TOGGLE_LINK_COMMAND } from "@lexical/link";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	$deleteTableColumnAtSelection,
	$deleteTableRowAtSelection,
	$getTableNodeFromLexicalNodeOrThrow,
	$insertTableColumnAtSelection,
	$insertTableRowAtSelection,
	INSERT_TABLE_COMMAND,
} from "@lexical/table";
import { ArrowLeftIcon } from "@passui/icons/arrow-left";
import { ArrowRightIcon } from "@passui/icons/arrow-right";
import { CheckListIcon } from "@passui/icons/check-list";
import { CopyIcon } from "@passui/icons/copy";
import { ExternalLinkIcon } from "@passui/icons/external-link";
import { GridIcon } from "@passui/icons/grid";
import { ImageIcon } from "@passui/icons/image";
import { LinkIcon } from "@passui/icons/link";
import { ListIcon } from "@passui/icons/list";
import { MicIcon } from "@passui/icons/mic";
import { MinusSignIcon } from "@passui/icons/minus-sign";
import { PenIcon } from "@passui/icons/pen";
import { PlusSignIcon } from "@passui/icons/plus-sign";
import { QuoteIcon } from "@passui/icons/quote";
import { RedoIcon } from "@passui/icons/redo";
import { StopIcon } from "@passui/icons/stop";
import { UndoIcon } from "@passui/icons/undo";
import { UnlinkIcon } from "@passui/icons/unlink";
import { ViewColumnsIcon } from "@passui/icons/view-columns";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@passui/react/input-group";
import {
	Popover,
	PopoverClose,
	PopoverContent,
	PopoverTrigger,
} from "@passui/react/popover";
import { Separator } from "@passui/react/separator";
import { Text } from "@passui/react/text";
import {
	$getSelection,
	$isRangeSelection,
	CAN_REDO_COMMAND,
	CAN_UNDO_COMMAND,
	COMMAND_PRIORITY_LOW,
	FORMAT_TEXT_COMMAND,
	INDENT_CONTENT_COMMAND,
	OUTDENT_CONTENT_COMMAND,
	REDO_COMMAND,
	UNDO_COMMAND,
} from "lexical";
import { AnimatePresence, motion } from "motion/react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { FloatingSurface } from "../../components/floating-surface";
import { IconButton, LENS } from "../../components/icon-button";
import { useScale } from "../../hooks/use-scale";
import { keepBlob, toDataUrl } from "../../utils/blobs";
import { rowMotion } from "../../utils/motion";
import { INSERT_AUDIO_COMMAND } from "./blocks/audio-node";
import { INSERT_IMAGE_COMMAND } from "./blocks/image-node";
import { useInkOpen } from "./blocks/ink/ink-activity";
import { INSERT_INK_COMMAND } from "./blocks/ink/ink-node";
import { INSERT_LINK_CARD_COMMAND } from "./blocks/link-card-node";
import { sanitizeUrl, setBlockType } from "./document";
import { FormatPanel } from "./format-panel";
import { useSelectionState } from "./selection";

const IMAGE_EDGE = 1600;

/** Shrinks a picture before it goes into the note, so a note stays light. */
async function shrink(file: File) {
	const bitmap = await createImageBitmap(file);
	const scale = Math.min(1, IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement("canvas");
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

	return new Promise<Blob>((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error("no picture"))),
			"image/jpeg",
			0.85,
		),
	);
}

/** The pill that floats at the foot of a note: text style, then the blocks you can add. */
export function WritingTools() {
	const [editor] = useLexicalComposerContext();
	const scale = useScale("tool");
	const drawing = useInkOpen();
	const on = useSelectionState();
	// Tooltips clear the table row when it is open above the tools.
	const context = on.inTable
		? "table"
		: on.link
			? "link"
			: on.block === "bullet" || on.block === "number" || on.block === "check"
				? "list"
				: null;
	const tip = context ? 46 : undefined;
	const files = useRef<HTMLInputElement>(null);
	const [history, setHistory] = useState({ undo: false, redo: false });
	useEffect(() => {
		const watch = (key: "undo" | "redo") => (can: boolean) => {
			setHistory((now) => ({ ...now, [key]: can }));
			return false;
		};
		const offUndo = editor.registerCommand(
			CAN_UNDO_COMMAND,
			watch("undo"),
			COMMAND_PRIORITY_LOW,
		);
		const offRedo = editor.registerCommand(
			CAN_REDO_COMMAND,
			watch("redo"),
			COMMAND_PRIORITY_LOW,
		);
		return () => {
			offUndo();
			offRedo();
		};
	}, [editor]);

	const blocks = [
		["Bulleted list", "bullet", <ListIcon key="b" />],
		[
			"Numbered list",
			"number",
			<Text key="n" as="span" size="subheadline" weight="semibold">
				1.
			</Text>,
		],
		["Quote", "quote", <QuoteIcon key="q" />],
	] as const;

	const setLink = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const value = new FormData(event.currentTarget).get("href");
		const href = typeof value === "string" ? sanitizeUrl(value) : null;
		// With words selected the link wraps them; with none it stands as a card.
		const selection = editor.getEditorState().read($getSelection);
		if (href && $isRangeSelection(selection) && selection.isCollapsed()) {
			editor.dispatchCommand(INSERT_LINK_CARD_COMMAND, { url: href });
			return;
		}
		editor.dispatchCommand(TOGGLE_LINK_COMMAND, href);
	};

	const recorder = useRef<MediaRecorder | null>(null);
	const [recording, setRecording] = useState(false);

	/** One tap starts the microphone, the next ends it and puts the clip in the note. */
	const record = async () => {
		if (recorder.current) {
			recorder.current.stop();
			return;
		}
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
			const media = new MediaRecorder(stream);
			const chunks: Blob[] = [];
			const started = Date.now();
			media.ondataavailable = (event) => chunks.push(event.data);
			media.onstop = () => {
				for (const track of stream.getTracks()) track.stop();
				recorder.current = null;
				setRecording(false);
				const clip = new Blob(chunks, { type: media.mimeType });
				const durationMs = Date.now() - started;
				void keepBlob(clip).then(async (blobId) =>
					editor.dispatchCommand(
						INSERT_AUDIO_COMMAND,
						blobId
							? { src: "", blobId, mime: clip.type, durationMs }
							: { src: await toDataUrl(clip), durationMs },
					),
				);
			};
			recorder.current = media;
			media.start();
			setRecording(true);
		} catch {
			// No microphone, or access was declined: nothing to record.
		}
	};

	const addPhoto = async (file: File | undefined) => {
		if (!file) return;
		const photo = await shrink(file);
		const blobId = await keepBlob(photo);
		editor.dispatchCommand(
			INSERT_IMAGE_COMMAND,
			blobId
				? { src: "", alt: file.name, blobId, mime: photo.type }
				: { src: await toDataUrl(photo), alt: file.name },
		);
	};

	const removeTable = () =>
		editor.update(() => {
			const selection = $getSelection();
			if (!$isRangeSelection(selection)) return;
			$getTableNodeFromLexicalNodeOrThrow(selection.anchor.getNode()).remove();
		});

	return (
		<div className="sticky bottom-5 z-40 mx-auto mt-auto w-fit">
			{/* While a handwriting page is open its own tools take over. */}
			<AnimatePresence>
				{!drawing && (
					<FloatingSurface
						key="writing"
						role="toolbar"
						aria-label="Writing tools"
						className="flex w-fit flex-col items-center rounded-3xl"
					>
						<AnimatePresence initial={false}>
							{context && (
								<motion.div
									key={context}
									{...rowMotion()}
									className="flex w-full flex-col items-center overflow-hidden"
								>
									{context === "table" && <TableTools tip={tip} />}
									{context === "link" && on.link && (
										<LinkTools url={on.link} tip={tip} />
									)}
									{context === "list" && <ListTools tip={tip} />}
									<Separator className="my-1" />
								</motion.div>
							)}
						</AnimatePresence>
						<div className="flex items-center gap-0.5 px-0.5">
							<IconButton
								tipOffset={tip}
								tier="tool"
								label="Undo"
								disabled={!history.undo}
								onMouseDown={(event) => event.preventDefault()}
								onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
							>
								<UndoIcon />
							</IconButton>
							<IconButton
								tipOffset={tip}
								tier="tool"
								label="Redo"
								disabled={!history.redo}
								onMouseDown={(event) => event.preventDefault()}
								onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
							>
								<RedoIcon />
							</IconButton>
							<span aria-hidden className="mx-1 h-5 w-px bg-separator/70" />
							<Popover placement="top" offset={14}>
								<PopoverTrigger
									render={
										<Button
											variant="secondary"
											size={scale.icon}
											aria-label="Text style"
											className={cn(
												"rounded-full",
												"data-[popup-open]:glass-lens",
											)}
										/>
									}
								>
									<Text as="span" size="subheadline" weight="semibold">
										Aa
									</Text>
								</PopoverTrigger>
								<PopoverContent className="w-[22rem] max-w-[92vw] rounded-[1.75rem] bg-(--window) p-2.5">
									<FormatPanel
										on={on}
										onBlock={(type) => setBlockType(editor, type, on.block)}
										onMark={(format) =>
											editor.dispatchCommand(FORMAT_TEXT_COMMAND, format)
										}
										blocks={blocks.map(([label, type, glyph], index) => (
											<button
												key={label}
												type="button"
												aria-label={label}
												aria-pressed={on.block === type}
												onMouseDown={(event) => event.preventDefault()}
												onClick={() => setBlockType(editor, type, on.block)}
												className={cn(
													"grid w-11 place-items-center outline-none transition-colors focus-visible:bg-fill [&_svg]:size-4.5",
													index > 0 && "border-s border-separator/60",
													on.block === type
														? "bg-accent-soft text-accent-text"
														: "hover:bg-fill/70",
												)}
											>
												{glyph}
											</button>
										))}
									/>
								</PopoverContent>
							</Popover>
							<IconButton
								tipOffset={tip}
								tier="tool"
								label="Bulleted list"
								aria-pressed={on.block === "bullet"}
								onMouseDown={(event) => event.preventDefault()}
								onClick={() => setBlockType(editor, "bullet", on.block)}
								className={LENS}
							>
								<ListIcon />
							</IconButton>
							<IconButton
								tipOffset={tip}
								tier="tool"
								label="Checklist"
								aria-pressed={on.block === "check"}
								onClick={() => setBlockType(editor, "check", on.block)}
								className={LENS}
							>
								<CheckListIcon />
							</IconButton>
							<IconButton
								tipOffset={tip}
								tier="tool"
								label={on.inTable ? "Remove table" : "Table"}
								aria-pressed={on.inTable}
								onClick={() =>
									on.inTable
										? removeTable()
										: editor.dispatchCommand(INSERT_TABLE_COMMAND, {
												rows: "3",
												columns: "3",
												includeHeaders: { rows: true, columns: false },
											})
								}
								className={LENS}
							>
								<GridIcon />
							</IconButton>
							<Popover placement="top" offset={14}>
								<PopoverTrigger
									render={
										<IconButton
											tipOffset={tip}
											tier="tool"
											label="Link"
											aria-pressed={on.link !== null}
											className={LENS}
										/>
									}
								>
									<LinkIcon />
								</PopoverTrigger>
								<PopoverContent className="w-72 p-2">
									<form onSubmit={setLink}>
										<InputGroup>
											<InputGroupInput
												key={on.link ?? ""}
												name="href"
												defaultValue={on.link ?? ""}
												placeholder="Paste a link"
												aria-label="Link address"
												autoFocus
											/>
											<InputGroupAddon align="end">
												<PopoverClose
													type="submit"
													render={
														<InputGroupButton variant="secondary">
															Set
														</InputGroupButton>
													}
												/>
											</InputGroupAddon>
										</InputGroup>
									</form>
								</PopoverContent>
							</Popover>
							<span aria-hidden className="mx-1 h-5 w-px bg-separator/70" />
							<IconButton
								tipOffset={tip}
								tier="tool"
								label="Photo"
								onClick={() => files.current?.click()}
							>
								<ImageIcon />
							</IconButton>
							<input
								ref={files}
								type="file"
								accept="image/*"
								hidden
								onChange={(event) => {
									void addPhoto(event.target.files?.[0]);
									event.target.value = "";
								}}
							/>
							<IconButton
								tipOffset={tip}
								tier="tool"
								label={recording ? "Stop recording" : "Record audio"}
								aria-pressed={recording}
								variant={recording ? "destructive" : "ghost"}
								onClick={() => void record()}
								className="rounded-full"
							>
								{recording ? (
									<StopIcon className="animate-pulse" />
								) : (
									<MicIcon />
								)}
							</IconButton>
							<span aria-hidden className="mx-1 h-5 w-px bg-separator/70" />
							<IconButton
								tipOffset={tip}
								tier="tool"
								label="Markup"
								variant="accent"
								className="rounded-full"
								onClick={() =>
									editor.dispatchCommand(INSERT_INK_COMMAND, undefined)
								}
							>
								<PenIcon />
							</IconButton>
						</div>
					</FloatingSurface>
				)}
			</AnimatePresence>
		</div>
	);
}

/** A row or a column with what happens to it: PassUI's columns glyph, turned for rows, badged. */
function LineGlyph({ rows, remove }: { rows: boolean; remove: boolean }) {
	const Badge = remove ? MinusSignIcon : PlusSignIcon;

	return (
		<span className="relative grid place-items-center">
			<ViewColumnsIcon className={cn("size-4.5", rows && "rotate-90")} />
			<Badge className="-end-1 -bottom-1 absolute size-2.5 rounded-full bg-elevated stroke-[3]" />
		</span>
	);
}

/** The row that opens above the tools while the caret is in a table: icons, named in tooltips. */
function TableTools({ tip }: { tip?: number }) {
	const [editor] = useLexicalComposerContext();
	const actions: Array<[string, boolean, boolean, () => void]> = [
		["Add row", true, false, () => $insertTableRowAtSelection(true)],
		["Add column", false, false, () => $insertTableColumnAtSelection(true)],
		["Delete row", true, true, () => $deleteTableRowAtSelection()],
		["Delete column", false, true, () => $deleteTableColumnAtSelection()],
	];

	return (
		<div
			role="toolbar"
			aria-label="Table tools"
			className="flex items-center gap-0.5"
		>
			{actions.map(([label, rows, remove, run]) => (
				<IconButton
					key={label}
					tier="tool"
					label={label}
					tipOffset={tip}
					onMouseDown={(event) => event.preventDefault()}
					onClick={() => editor.update(run)}
				>
					<LineGlyph rows={rows} remove={remove} />
				</IconButton>
			))}
		</div>
	);
}

/** While the caret is in a link: open it, copy it, or take the link off and keep the words. */
function LinkTools({ url, tip }: { url: string; tip?: number }) {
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
function ListTools({ tip }: { tip?: number }) {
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
