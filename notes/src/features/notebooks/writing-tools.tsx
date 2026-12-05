import { CheckListIcon } from "@passui/icons/check-list";
import { GridIcon } from "@passui/icons/grid";
import { ImageIcon } from "@passui/icons/image";
import { LinkIcon } from "@passui/icons/link";
import { MicIcon } from "@passui/icons/mic";
import { PenIcon } from "@passui/icons/pen";
import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
import {
	Popover,
	PopoverClose,
	PopoverContent,
	PopoverTrigger,
} from "@passui/react/popover";
import { Text } from "@passui/react/text";
import { type Editor, useEditorState } from "@tiptap/react";
import { type FormEvent, useRef } from "react";
import { IconButton } from "@/components/icon-button";

type Props = { editor: Editor };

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

/** The pill that floats at the foot of a note: text style, then the blocks you can add. */
export function WritingTools({ editor }: Props) {
	const files = useRef<HTMLInputElement>(null);
	const on = useEditorState({
		editor,
		selector: ({ editor }) => ({
			title: editor.isActive("heading", { level: 1 }),
			heading: editor.isActive("heading", { level: 2 }),
			sub: editor.isActive("heading", { level: 3 }),
			bullets: editor.isActive("bulletList"),
			numbers: editor.isActive("orderedList"),
			quote: editor.isActive("blockquote"),
			code: editor.isActive("codeBlock"),
			bold: editor.isActive("bold"),
			italic: editor.isActive("italic"),
			strike: editor.isActive("strike"),
			tasks: editor.isActive("taskList"),
			table: editor.isActive("table"),
			link: editor.isActive("link"),
			href: (editor.getAttributes("link").href as string | undefined) ?? "",
		}),
	});
	const chain = () => editor.chain().focus();

	const styles = [
		["Title", on.title, () => chain().toggleHeading({ level: 1 }).run()],
		["Heading", on.heading, () => chain().toggleHeading({ level: 2 }).run()],
		["Subheading", on.sub, () => chain().toggleHeading({ level: 3 }).run()],
		["Body", false, () => chain().setParagraph().run()],
		["Bulleted list", on.bullets, () => chain().toggleBulletList().run()],
		["Numbered list", on.numbers, () => chain().toggleOrderedList().run()],
		["Quote", on.quote, () => chain().toggleBlockquote().run()],
		["Code", on.code, () => chain().toggleCodeBlock().run()],
	] as const;
	const marks = [
		["B", "Bold", on.bold, () => chain().toggleBold().run(), "font-bold"],
		["I", "Italic", on.italic, () => chain().toggleItalic().run(), "italic"],
		[
			"S",
			"Strikethrough",
			on.strike,
			() => chain().toggleStrike().run(),
			"line-through",
		],
	] as const;

	const setLink = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const value = new FormData(event.currentTarget).get("href");
		const href = typeof value === "string" ? value.trim() : "";
		if (href) chain().extendMarkRange("link").setLink({ href }).run();
		else chain().extendMarkRange("link").unsetLink().run();
	};

	const addPhoto = async (file: File | undefined) => {
		if (!file) return;
		chain()
			.setImage({ src: await shrink(file), alt: file.name })
			.run();
	};

	return (
		<div className="sticky bottom-5 z-10 mx-auto mt-auto flex w-fit flex-col items-center gap-2">
			{on.table && <TableTools editor={editor} />}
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
							{marks.map(([glyph, label, active, run, look]) => (
								<Button
									key={label}
									variant={active ? "secondary" : "ghost"}
									size="icon-sm"
									aria-label={label}
									aria-pressed={active}
									onClick={run}
									className="flex-1"
								>
									<span className={look}>{glyph}</span>
								</Button>
							))}
						</div>
						{styles.map(([label, active, run]) => (
							<PopoverClose
								key={label}
								onClick={run}
								className="flex h-8 w-full items-center rounded-lg px-2.5 text-start text-subheadline hover:bg-fill data-[active=true]:text-accent"
								data-active={active}
							>
								{label}
							</PopoverClose>
						))}
					</PopoverContent>
				</Popover>
				<IconButton
					label="Checklist"
					aria-pressed={on.tasks}
					onClick={() => chain().toggleTaskList().run()}
					className="size-10! aria-pressed:bg-fill"
				>
					<CheckListIcon className="size-5" />
				</IconButton>
				<IconButton
					label={on.table ? "Remove table" : "Table"}
					aria-pressed={on.table}
					onClick={() =>
						on.table
							? chain().deleteTable().run()
							: chain()
									.insertTable({ rows: 3, cols: 3, withHeaderRow: true })
									.run()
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
								aria-pressed={on.link}
								className="size-10! aria-pressed:bg-fill"
							/>
						}
					>
						<LinkIcon className="size-5" />
					</PopoverTrigger>
					<PopoverContent className="w-72 p-2">
						<form onSubmit={setLink} className="flex gap-2">
							<Input
								key={on.href}
								name="href"
								defaultValue={on.href}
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
				<IconButton label="Audio" disabled className="size-10!">
					<MicIcon className="size-5" />
				</IconButton>
				<IconButton label="Markup" disabled className="size-10!">
					<PenIcon className="size-5" />
				</IconButton>
			</div>
		</div>
	);
}

/** Shows above the tools while the caret is in a table. */
function TableTools({ editor }: Props) {
	const chain = () => editor.chain().focus();
	const actions = [
		["Row above", () => chain().addRowBefore().run()],
		["Row below", () => chain().addRowAfter().run()],
		["Column left", () => chain().addColumnBefore().run()],
		["Column right", () => chain().addColumnAfter().run()],
		["Delete row", () => chain().deleteRow().run()],
		["Delete column", () => chain().deleteColumn().run()],
	] as const;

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
					onClick={run}
					className="h-7 rounded-full px-2.5 text-footnote"
				>
					{label}
				</Button>
			))}
		</div>
	);
}
