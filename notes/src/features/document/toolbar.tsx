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
import { CheckListIcon } from "@passui/icons/check-list";
import { GridIcon } from "@passui/icons/grid";
import { ImageIcon } from "@passui/icons/image";
import { LinkIcon } from "@passui/icons/link";
import { MicIcon } from "@passui/icons/mic";
import { PenIcon } from "@passui/icons/pen";
import { StopIcon } from "@passui/icons/stop";
import { Button } from "@passui/react/button";
import { ButtonGroup } from "@passui/react/button-group";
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
import { Toggle } from "@passui/react/toggle";
import { $getSelection, $isRangeSelection, FORMAT_TEXT_COMMAND } from "lexical";
import { AnimatePresence, motion } from "motion/react";
import { type FormEvent, useRef, useState } from "react";
import { FloatingSurface } from "@/components/floating-surface";
import { IconButton } from "@/components/icon-button";
import { INSERT_AUDIO_COMMAND } from "@/features/document/audio-node";
import {
	type BlockType,
	sanitizeUrl,
	setBlockType,
} from "@/features/document/document";
import { INSERT_IMAGE_COMMAND } from "@/features/document/image-node";
import { useInkOpen } from "@/features/document/ink/ink-activity";
import { INSERT_INK_COMMAND } from "@/features/document/ink/ink-node";
import { INSERT_LINK_CARD_COMMAND } from "@/features/document/link-card-node";
import { useSelectionState } from "@/features/document/selection";
import { rowMotion } from "@/lib/motion";
import { useScale } from "@/lib/scale";

const IMAGE_EDGE = 1600;

/** Shrinks a picture before it goes into the note, so a note stays light. */
async function shrink(file: File) {
	const bitmap = await createImageBitmap(file);
	const scale = Math.min(1, IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement("canvas");
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

	return canvas.toDataURL("image/jpeg", 0.85);
}

const STYLES: Array<[string, BlockType]> = [
	["Title", "title"],
	["Heading", "heading"],
	["Subheading", "subheading"],
	["Body", "body"],
	["Bulleted list", "bullet"],
	["Numbered list", "number"],
	["Quote", "quote"],
	["Code", "code"],
];

/** The pill that floats at the foot of a note: text style, then the blocks you can add. */
export function WritingTools() {
	const [editor] = useLexicalComposerContext();
	const scale = useScale("tool");
	const drawing = useInkOpen();
	const on = useSelectionState();
	// Tooltips clear the table row when it is open above the tools.
	const tip = on.inTable ? 46 : undefined;
	const files = useRef<HTMLInputElement>(null);

	const marks = [
		["B", "Bold", "bold", on.bold, "font-bold"],
		["I", "Italic", "italic", on.italic, "italic"],
		["S", "Strikethrough", "strikethrough", on.strikethrough, "line-through"],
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
				const reader = new FileReader();
				reader.onload = () =>
					editor.dispatchCommand(INSERT_AUDIO_COMMAND, {
						src: String(reader.result),
						durationMs: Date.now() - started,
					});
				reader.readAsDataURL(new Blob(chunks, { type: media.mimeType }));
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
		editor.dispatchCommand(INSERT_IMAGE_COMMAND, {
			src: await shrink(file),
			alt: file.name,
		});
	};

	const removeTable = () =>
		editor.update(() => {
			const selection = $getSelection();
			if (!$isRangeSelection(selection)) return;
			$getTableNodeFromLexicalNodeOrThrow(selection.anchor.getNode()).remove();
		});

	return (
		<div className="sticky bottom-5 z-10 mx-auto mt-auto w-fit">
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
							{on.inTable && (
								<motion.div
									key="table"
									{...rowMotion()}
									className="flex w-full flex-col items-center overflow-hidden"
								>
									<TableTools />
									<Separator className="my-1" />
								</motion.div>
							)}
						</AnimatePresence>
						<div className="flex items-center gap-0.5">
							<Popover placement="top" offset={14}>
								<PopoverTrigger
									render={
										<Button
											variant="secondary"
											size={scale.icon}
											aria-label="Text style"
											className="rounded-full"
										/>
									}
								>
									<Text as="span" size="subheadline" weight="semibold">
										Aa
									</Text>
								</PopoverTrigger>
								<PopoverContent className="w-56 p-1.5">
									<ButtonGroup className="mb-1 w-full">
										{marks.map(([glyph, label, format, active, look]) => (
											<Toggle
												key={label}
												size={scale.toggle}
												aria-label={label}
												pressed={active}
												onPressedChange={() =>
													editor.dispatchCommand(FORMAT_TEXT_COMMAND, format)
												}
												className="flex-1"
											>
												<Text as="span" size="subheadline" className={look}>
													{glyph}
												</Text>
											</Toggle>
										))}
									</ButtonGroup>
									{STYLES.map(([label, type]) => (
										<PopoverClose
											key={label}
											render={
												<Button
													variant={on.block === type ? "secondary" : "ghost"}
													size={scale.text}
													className="w-full justify-start font-normal"
												/>
											}
											onClick={() => setBlockType(editor, type, on.block)}
										>
											<Text as="span" size="subheadline">
												{label}
											</Text>
										</PopoverClose>
									))}
								</PopoverContent>
							</Popover>
							<IconButton
								tipOffset={tip}
								tier="tool"
								label="Checklist"
								aria-pressed={on.block === "check"}
								onClick={() => setBlockType(editor, "check", on.block)}
								className="aria-pressed:bg-fill"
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
								className="aria-pressed:bg-fill"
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
											className="aria-pressed:bg-fill"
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
								onClick={() => void record()}
								className="aria-pressed:bg-fill"
							>
								{recording ? <StopIcon /> : <MicIcon />}
							</IconButton>
							<IconButton
								tipOffset={tip}
								tier="tool"
								label="Markup"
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

/** The row that opens above the tools while the caret is in a table. */
function TableTools() {
	const [editor] = useLexicalComposerContext();
	const actions: Array<[string, () => void]> = [
		["Row above", () => $insertTableRowAtSelection(false)],
		["Row below", () => $insertTableRowAtSelection(true)],
		["Col left", () => $insertTableColumnAtSelection(false)],
		["Col right", () => $insertTableColumnAtSelection(true)],
		["Del row", () => $deleteTableRowAtSelection()],
		["Del col", () => $deleteTableColumnAtSelection()],
	];

	return (
		<ButtonGroup role="toolbar" aria-label="Table tools">
			{actions.map(([label, run]) => (
				<Button
					key={label}
					variant="ghost"
					size="xs"
					onMouseDown={(event) => event.preventDefault()}
					onClick={() => editor.update(run)}
				>
					{label}
				</Button>
			))}
		</ButtonGroup>
	);
}
