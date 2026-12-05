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
import { CheckIcon } from "@passui/icons/check";
import { CheckListIcon } from "@passui/icons/check-list";
import { GridIcon } from "@passui/icons/grid";
import { ImageIcon } from "@passui/icons/image";
import { LinkIcon } from "@passui/icons/link";
import { ListIcon } from "@passui/icons/list";
import { MicIcon } from "@passui/icons/mic";
import { MinusSignIcon } from "@passui/icons/minus-sign";
import { PenIcon } from "@passui/icons/pen";
import { PlusSignIcon } from "@passui/icons/plus-sign";
import { QuoteIcon } from "@passui/icons/quote";
import { StopIcon } from "@passui/icons/stop";
import { TextBoldIcon } from "@passui/icons/text-bold";
import { TextItalicIcon } from "@passui/icons/text-italic";
import { TextStrikethroughIcon } from "@passui/icons/text-strikethrough";
import { TextUnderlineIcon } from "@passui/icons/text-underline";
import { ViewColumnsIcon } from "@passui/icons/view-columns";
import { Button } from "@passui/react/button";
import { ButtonGroup } from "@passui/react/button-group";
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
import { keepBlob, toDataUrl } from "@/lib/blobs";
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

	return new Promise<Blob>((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error("no picture"))),
			"image/jpeg",
			0.85,
		),
	);
}

/** Each style shows as it will look, in the note's own type. */
const STYLES: Array<[string, BlockType, string]> = [
	["Title", "title", "note-serif text-xl font-semibold tracking-tight"],
	["Heading", "heading", "note-serif text-lg font-bold"],
	[
		"Subheading",
		"subheading",
		"note-serif text-base font-bold text-label-secondary",
	],
	["Body", "body", "note-serif text-base font-normal"],
	["Monospaced", "code", "font-mono text-sm font-normal"],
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
		[TextBoldIcon, "Bold", "bold", on.bold],
		[TextItalicIcon, "Italic", "italic", on.italic],
		[TextUnderlineIcon, "Underline", "underline", on.underline],
		[TextStrikethroughIcon, "Strikethrough", "strikethrough", on.strikethrough],
	] as const;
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
									<TableTools tip={tip} />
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
								<PopoverContent className="w-60 p-1.5">
									<ButtonGroup className="w-full">
										{marks.map(([Glyph, label, format, active]) => (
											<Toggle
												key={label}
												size={scale.toggle}
												aria-label={label}
												pressed={active}
												onMouseDown={(event) => event.preventDefault()}
												onPressedChange={() =>
													editor.dispatchCommand(FORMAT_TEXT_COMMAND, format)
												}
												className="flex-1 [&_svg:not([class*='size-'])]:size-4.5 [&_svg]:stroke-2"
											>
												<Glyph />
											</Toggle>
										))}
									</ButtonGroup>
									<Separator className="my-1.5" />
									{STYLES.map(([label, type, look]) => (
										<PopoverClose
											key={label}
											render={
												<Button
													variant="ghost"
													aria-label={label}
													aria-pressed={on.block === type}
													className="h-9 w-full justify-between! px-3 text-start"
												/>
											}
											onClick={() => setBlockType(editor, type, on.block)}
										>
											<span className={look}>{label}</span>
											{on.block === type && (
												<CheckIcon className="size-4 stroke-2 text-accent" />
											)}
										</PopoverClose>
									))}
									<Separator className="my-1.5" />
									<ButtonGroup className="w-full">
										{blocks.map(([label, type, glyph]) => (
											<Toggle
												key={label}
												size={scale.toggle}
												aria-label={label}
												pressed={on.block === type}
												onMouseDown={(event) => event.preventDefault()}
												onPressedChange={() =>
													setBlockType(editor, type, on.block)
												}
												className="flex-1 [&_svg:not([class*='size-'])]:size-4.5 [&_svg]:stroke-2"
											>
												{glyph}
											</Toggle>
										))}
									</ButtonGroup>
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
