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
import { Input } from "@passui/react/input";
import {
	Popover,
	PopoverClose,
	PopoverContent,
	PopoverTrigger,
} from "@passui/react/popover";
import { Text } from "@passui/react/text";
import { $getSelection, $isRangeSelection, FORMAT_TEXT_COMMAND } from "lexical";
import { type FormEvent, useRef, useState } from "react";
import { IconButton } from "@/components/icon-button";
import { INSERT_AUDIO_COMMAND } from "@/features/document/audio-node";
import {
	type BlockType,
	sanitizeUrl,
	setBlockType,
} from "@/features/document/document";
import { INSERT_IMAGE_COMMAND } from "@/features/document/image-node";
import { INSERT_INK_COMMAND } from "@/features/document/ink/ink-node";
import { INSERT_LINK_CARD_COMMAND } from "@/features/document/link-card-node";
import { useSelectionState } from "@/features/document/selection";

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
	const on = useSelectionState();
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
		<div className="sticky bottom-5 z-10 mx-auto mt-auto flex w-fit flex-col items-center gap-2">
			{on.inTable && <TableTools />}
			<div
				role="toolbar"
				aria-label="Writing tools"
				className="flex w-fit items-center gap-1 rounded-full bg-elevated p-1.5 shadow-floating ring-[0.5px] ring-separator"
			>
				<Popover placement="top" offset={14}>
					<PopoverTrigger
						aria-label="Text style"
						className="grid h-10 w-11 place-items-center rounded-full bg-accent-soft outline-none focus-visible:ring-2 focus-visible:ring-accent"
					>
						<Text
							as="span"
							size="body"
							weight="semibold"
							className="text-accent-text"
						>
							Aa
						</Text>
					</PopoverTrigger>
					<PopoverContent className="w-56 p-1.5">
						<div className="mb-1 flex gap-1 border-separator border-b pb-1.5">
							{marks.map(([glyph, label, format, active, look]) => (
								<Button
									key={label}
									variant={active ? "secondary" : "ghost"}
									size="icon-sm"
									aria-label={label}
									aria-pressed={active}
									onClick={() =>
										editor.dispatchCommand(FORMAT_TEXT_COMMAND, format)
									}
									className="flex-1"
								>
									<span className={look}>{glyph}</span>
								</Button>
							))}
						</div>
						{STYLES.map(([label, type]) => (
							<PopoverClose
								key={label}
								onClick={() => setBlockType(editor, type, on.block)}
								data-active={on.block === type}
								className="flex h-8 w-full items-center rounded-lg px-2.5 text-start text-subheadline hover:bg-fill data-[active=true]:text-accent"
							>
								{label}
							</PopoverClose>
						))}
					</PopoverContent>
				</Popover>
				<IconButton
					label="Checklist"
					aria-pressed={on.block === "check"}
					onClick={() => setBlockType(editor, "check", on.block)}
					className="size-10! aria-pressed:bg-fill"
				>
					<CheckListIcon className="size-5" />
				</IconButton>
				<IconButton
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
					className="size-10! aria-pressed:bg-fill"
				>
					<GridIcon className="size-5" />
				</IconButton>
				<Popover placement="top" offset={14}>
					<PopoverTrigger
						render={
							<IconButton
								label="Link"
								aria-pressed={on.link !== null}
								className="size-10! aria-pressed:bg-fill"
							/>
						}
					>
						<LinkIcon className="size-5" />
					</PopoverTrigger>
					<PopoverContent className="w-72 p-2">
						<form onSubmit={setLink} className="flex gap-2">
							<Input
								key={on.link ?? ""}
								name="href"
								defaultValue={on.link ?? ""}
								placeholder="Paste a link"
								aria-label="Link address"
								autoFocus
							/>
							<PopoverClose
								type="submit"
								render={<Button variant="secondary">Set</Button>}
							/>
						</form>
					</PopoverContent>
				</Popover>
				<IconButton
					label="Photo"
					onClick={() => files.current?.click()}
					className="size-10!"
				>
					<ImageIcon className="size-5" />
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
					label={recording ? "Stop recording" : "Record audio"}
					aria-pressed={recording}
					onClick={() => void record()}
					className="size-10!"
				>
					{recording ? (
						<StopIcon className="size-5" />
					) : (
						<MicIcon className="size-5" />
					)}
				</IconButton>
				<IconButton
					label="Markup"
					onClick={() => editor.dispatchCommand(INSERT_INK_COMMAND, undefined)}
					className="size-10!"
				>
					<PenIcon className="size-5" />
				</IconButton>
			</div>
		</div>
	);
}

/** Shows above the tools while the caret is in a table. */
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
		<div
			role="toolbar"
			aria-label="Table tools"
			className="flex items-center gap-0.5 rounded-full bg-elevated p-1 shadow-floating ring-[0.5px] ring-separator"
		>
			{actions.map(([label, run]) => (
				<Button
					key={label}
					variant="ghost"
					size="sm"
					onMouseDown={(event) => event.preventDefault()}
					onClick={() => editor.update(run)}
					className="h-7 rounded-full px-2 text-caption"
				>
					{label}
				</Button>
			))}
		</div>
	);
}
