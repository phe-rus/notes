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
import { ImageIcon } from "@passui/icons/image";
import { LinkIcon } from "@passui/icons/link";
import { ListIcon } from "@passui/icons/list";
import { MicIcon } from "@passui/icons/mic";
import { MinusSignIcon } from "@passui/icons/minus-sign";
import { ParagraphIcon } from "@passui/icons/paragraph";
import { PenIcon } from "@passui/icons/pen";
import { PlusSignIcon } from "@passui/icons/plus-sign";
import { QuoteIcon } from "@passui/icons/quote";
import { RedoIcon } from "@passui/icons/redo";
import { StopIcon } from "@passui/icons/stop";
import { UndoIcon } from "@passui/icons/undo";
import { UnlinkIcon } from "@passui/icons/unlink";
import { Button } from "@passui/react/button";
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
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@passui/react/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@passui/react/popover";
import { Separator } from "@passui/react/separator";
import { Text } from "@passui/react/text";
import {
	$getSelection,
	$isRangeSelection,
	CAN_REDO_COMMAND,
	CAN_UNDO_COMMAND,
	COMMAND_PRIORITY_LOW,
	FORMAT_ELEMENT_COMMAND,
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
import { keepBlob, pickImages, toDataUrl } from "../../utils/blobs";
import { rowMotion } from "../../utils/motion";
import { INSERT_AUDIO_COMMAND } from "./blocks/audio-node";
import { INSERT_IMAGE_GRID_COMMAND } from "./blocks/image-grid-node";
import type { ImagePayload } from "./blocks/image-node";
import { useInkOpen } from "./blocks/ink/ink-activity";
import { INSERT_INK_COMMAND } from "./blocks/ink/ink-node";
import { INSERT_LINK_CARD_COMMAND } from "./blocks/link-card-node";
import { type BlockType, sanitizeUrl, setBlockType } from "./document";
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
	// Tooltips clear the context row when it is open above the tools.
	const context = on.link
		? "link"
		: on.block === "bullet" || on.block === "number" || on.block === "check"
			? "list"
			: null;
	const tip = context ? 46 : undefined;
	const [toolError, setToolError] = useState("");
	const [linkOpen, setLinkOpen] = useState(false);
	const files = useRef<HTMLInputElement>(null);
	const tools = useRef<HTMLDivElement>(null);
	const [history, setHistory] = useState({ undo: false, redo: false });
	// Context rows change the writing area's height; keep the cell being edited above them.
	useEffect(() => {
		const root = editor.getRootElement();
		const bar = tools.current;
		if (!root || !bar) return;
		const keepCellVisible = () => {
			if (!root.contains(root.ownerDocument.activeElement)) return;
			const focus = root.ownerDocument.getSelection()?.focusNode;
			const element = focus instanceof Element ? focus : focus?.parentElement;
			const cell = element?.closest("td, th");
			if (cell && root.contains(cell))
				cell.scrollIntoView({ block: "nearest", inline: "nearest" });
		};
		const observer = new ResizeObserver(keepCellVisible);
		observer.observe(bar);
		observer.observe(root);
		return () => observer.disconnect();
	}, [editor]);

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

	const setLink = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const value = new FormData(event.currentTarget).get("href");
		const href = typeof value === "string" ? sanitizeUrl(value) : null;
		// With words selected the link wraps them; with none it stands as a card.
		const selection = editor.getEditorState().read($getSelection);
		if (!href) {
			setToolError("Enter a valid link.");
			return;
		}
		setToolError("");
		setLinkOpen(false);
		if ($isRangeSelection(selection) && selection.isCollapsed()) {
			editor.dispatchCommand(INSERT_LINK_CARD_COMMAND, { url: href });
			requestAnimationFrame(() => editor.focus());
			return;
		}
		editor.dispatchCommand(TOGGLE_LINK_COMMAND, href);
		requestAnimationFrame(() => editor.focus());
	};

	const recorder = useRef<MediaRecorder | null>(null);
	const [recording, setRecording] = useState(false);

	/** One tap starts the microphone, the next ends it and puts the clip in the note. */
	const record = async () => {
		if (recorder.current) {
			recorder.current.stop();
			return;
		}
		setToolError("");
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
			setToolError(
				"Microphone access is unavailable. Allow it to record audio.",
			);
		}
	};

	const addPhoto = async (selected: FileList | null) => {
		if (!selected?.length) return;
		const images: ImagePayload[] = [];
		for (const file of Array.from(selected)) {
			const photo = await shrink(file);
			const blobId = await keepBlob(photo);
			images.push(
				blobId
					? { src: "", alt: file.name, blobId, mime: photo.type }
					: { src: await toDataUrl(photo), alt: file.name },
			);
		}
		editor.dispatchCommand(INSERT_IMAGE_GRID_COMMAND, images);
	};

	const choosePhoto = async () => {
		try {
			setToolError("");
			const selected = await pickImages();
			if (selected === null) files.current?.click();
			else if (selected.length)
				editor.dispatchCommand(INSERT_IMAGE_GRID_COMMAND, selected);
		} catch {
			setToolError("Could not open or read this image. Try again.");
		}
	};

	return (
		<div
			ref={tools}
			className="absolute bottom-5 left-1/2 z-40 w-fit -translate-x-1/2"
		>
			{toolError && (
				<p
					role="alert"
					className="mb-2 max-w-80 rounded-lg bg-paper px-3 py-2 text-caption text-label-secondary"
				>
					{toolError}
				</p>
			)}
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
							<Popover
								placement="top"
								offset={14}
								// Applying a mark hands focus back to the note; that must not close the sheet.
								onFocusOutside={(event) => event.preventDefault()}
							>
								<PopoverTrigger
									render={
										<Button
											variant="ghost"
											size={scale.icon}
											aria-label="Text style"
											className={LENS}
										/>
									}
								>
									<Text
										as="span"
										size="subheadline"
										weight="medium"
										className="text-inherit"
									>
										Aa
									</Text>
								</PopoverTrigger>
								<PopoverContent
									data-editor-panel
									className="w-68! max-w-[calc(100vw-2rem)] p-2.5! [--squircle-radius:1rem]!"
								>
									<FormatPanel
										on={on}
										onBlock={(type) => setBlockType(editor, type, on.block)}
										onMark={(mark) =>
											editor.dispatchCommand(FORMAT_TEXT_COMMAND, mark)
										}
										onAlign={(align) =>
											editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, align)
										}
									/>
								</PopoverContent>
							</Popover>
							<ListChoices block={on.block} tip={tip} />
							<IconButton
								tipOffset={tip}
								tier="tool"
								label="Checklist"
								aria-pressed={on.block === "check"}
								onMouseDown={(event) => event.preventDefault()}
								onClick={() => setBlockType(editor, "check", on.block)}
								className={LENS}
							>
								<CheckListIcon />
							</IconButton>
							<InsertTools inTable={on.inTable} tip={tip} />
							<Popover
								placement="top"
								offset={14}
								open={linkOpen}
								onOpenChange={({ open }) => setLinkOpen(open)}
							>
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
								<PopoverContent data-editor-panel className="w-72 p-2">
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
												<InputGroupButton variant="secondary" type="submit">
													Set
												</InputGroupButton>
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
								onClick={() => void choosePhoto()}
							>
								<ImageIcon />
							</IconButton>
							<input
								ref={files}
								type="file"
								accept="image/*"
								hidden
								onChange={(event) => {
									void addPhoto(event.target.files);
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
								className={LENS}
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

/** Less frequent blocks stay one tap away without widening the writing bar. */
function InsertTools({ inTable, tip }: { inTable: boolean; tip?: number }) {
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
function ListChoices({ block, tip }: { block: BlockType; tip?: number }) {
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
