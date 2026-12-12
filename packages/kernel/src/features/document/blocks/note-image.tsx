import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ImageIcon } from "@passui/icons/image";
import { MoreIcon } from "@passui/icons/more";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import { $getNodeByKey, type NodeKey } from "lexical";
import { useRef, useState } from "react";
import {
	keepBlob,
	pickImages,
	toDataUrl,
	useBlobUrl,
} from "../../../utils/blobs";
import { continueWriting } from "./continue-writing";
import { ImageNode, type ImagePayload } from "./image-node";
import { ImageResizeHandles } from "./image-resize-handles";

type Props = ImagePayload & {
	nodeKey: NodeKey;
	framed?: boolean;
	onChange?: (patch: Partial<ImagePayload>) => void;
	onRemove?: () => void;
	onMove?: (by: -1 | 1) => void;
	/** The picture's shape and its own width in pixels, once it has loaded. */
	onMeasure?: (ratio: number, naturalWidth: number) => void;
};

export function NoteImage({
	nodeKey,
	src,
	alt,
	blobId = "",
	mime = "",
	caption = "",
	width = 100,
	align,
	framed = false,
	onChange,
	onRemove,
	onMove,
	onMeasure,
}: Props) {
	const [editor] = useLexicalComposerContext();
	const url = useBlobUrl(blobId, mime, src);
	const input = useRef<HTMLInputElement>(null);
	const figure = useRef<HTMLElement>(null);

	const [preview, setPreview] = useState<number | null>(null);
	const [editingCaption, setEditingCaption] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [failed, setFailed] = useState(false);
	const hasImage = !!(src || blobId);
	const change = (run: (node: ImageNode) => void) =>
		editor.update(() => {
			const node = $getNodeByKey(nodeKey);
			if (node instanceof ImageNode) run(node);
		});
	const upload = async (file?: File) => {
		if (!file || busy) return;
		setBusy(true);
		setError("");
		try {
			if (!file.type.startsWith("image/"))
				throw new Error("Choose an image file.");
			const id = await keepBlob(file);
			const payload = {
				src: id ? "" : await toDataUrl(file),
				alt: file.name,
				blobId: id ?? "",
				mime: file.type,
			};
			if (onChange) onChange(payload);
			else change((node) => node.setImage(payload));
			setFailed(false);
		} catch {
			setError("Could not add this image. Try another file.");
		} finally {
			setBusy(false);
			if (input.current) input.current.value = "";
		}
	};

	const choose = async () => {
		if (busy) return;
		setBusy(true);
		setError("");
		try {
			const selected = await pickImages();
			if (selected === null) {
				input.current?.click();
				return;
			}
			const image = selected[0];
			if (image) {
				if (onChange) onChange(image);
				else change((node) => node.setImage(image));
				setFailed(false);
			}
		} catch {
			setError("Could not open or read this image. Try again.");
		} finally {
			setBusy(false);
		}
	};

	return (
		<figure
			ref={figure}
			contentEditable={false}
			className={cn(
				"group/image relative max-w-full",
				align === "start" ? "me-auto" : "mx-auto",
			)}
			style={{
				width: framed ? "100%" : `${preview ?? width}%`,
				height: framed ? "100%" : undefined,
			}}
		>
			<div
				className="relative overflow-hidden rounded-md"
				style={{
					height: framed
						? caption || editingCaption
							? "calc(100% - 20px)"
							: "100%"
						: undefined,
				}}
			>
				{hasImage && url && !failed ? (
					<img
						src={url}
						alt={alt}
						draggable={false}
						onError={() => setFailed(true)}
						onLoad={(event) =>
							onMeasure?.(
								event.currentTarget.naturalWidth /
									event.currentTarget.naturalHeight,
								event.currentTarget.naturalWidth,
							)
						}
						className="m-0 block w-full"
						style={{
							height: framed ? "100%" : "auto",
							objectFit: framed ? "cover" : undefined,
						}}
					/>
				) : (
					<Button
						variant="ghost"
						disabled={busy}
						onClick={() => void choose()}
						className="flex min-h-32 w-full flex-col gap-2 rounded-md! border border-dashed border-separator bg-fill-quaternary text-label-secondary"
					>
						<ImageIcon className="size-5" />
						<Text size="footnote">
							{busy
								? "Adding image…"
								: hasImage
									? "Image unavailable. Choose another"
									: "Add an image"}
						</Text>
					</Button>
				)}
				{hasImage && url && !failed && (
					<div className="absolute end-1 top-1 z-10 opacity-0 transition-opacity group-hover/image:opacity-100 group-focus-within/image:opacity-100">
						<DropdownMenu>
							<DropdownMenuTrigger
								render={
									<Button
										variant="ghost"
										size="icon-sm"
										aria-label="Image options"
										className="size-6! rounded-md! bg-paper/90 [&_svg]:size-3.5"
									/>
								}
							>
								<MoreIcon />
							</DropdownMenuTrigger>
							<DropdownMenuContent>
								<DropdownMenuItem onSelect={() => void choose()}>
									Replace image
								</DropdownMenuItem>
								<DropdownMenuItem
									onSelect={() =>
										requestAnimationFrame(() => setEditingCaption(true))
									}
								>
									{caption ? "Edit caption" : "Add caption"}
								</DropdownMenuItem>
								{caption && (
									<DropdownMenuItem
										onSelect={() => {
											if (onChange) onChange({ caption: "" });
											else change((node) => node.setCaption(""));
											setEditingCaption(false);
										}}
									>
										Remove caption
									</DropdownMenuItem>
								)}
								{onMove && (
									<>
										<DropdownMenuItem onSelect={() => onMove(-1)}>
											Move earlier
										</DropdownMenuItem>
										<DropdownMenuItem onSelect={() => onMove(1)}>
											Move later
										</DropdownMenuItem>
									</>
								)}
								{onRemove && (
									<DropdownMenuItem
										className="text-danger! data-[highlighted]:bg-danger/15!"
										onSelect={onRemove}
									>
										Remove image
									</DropdownMenuItem>
								)}
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				)}

				{!framed && hasImage && url && !failed && (
					<ImageResizeHandles
						target={figure}
						width={width}
						onPreview={setPreview}
						onCommit={(value) => change((node) => node.setWidth(value))}
					/>
				)}
			</div>
			<input
				ref={input}
				type="file"
				accept="image/*"
				hidden
				onChange={(event) => void upload(event.target.files?.[0])}
			/>
			{(editingCaption || caption) && (
				<figcaption
					className={
						framed
							? "absolute inset-x-0 bottom-0 h-5 text-center"
							: "mt-1 text-center"
					}
				>
					{editingCaption ? (
						<Input
							autoFocus
							aria-label="Image caption"
							placeholder="Caption"
							value={caption}
							onChange={(event) => {
								if (onChange) onChange({ caption: event.target.value });
								else change((node) => node.setCaption(event.target.value));
							}}
							onBlur={() => setEditingCaption(false)}
							onKeyDown={(event) => {
								if (event.key === "Enter" || event.key === "Escape") {
									event.preventDefault();
									setEditingCaption(false);
									continueWriting(editor, nodeKey);
								}
							}}
							className="h-5! min-h-0! rounded-none! bg-transparent! p-0! text-caption2! font-normal! shadow-none! ring-0! outline-none!"
							style={{
								boxShadow: "none",
								background: "transparent",
								border: 0,
							}}
						/>
					) : (
						<Button
							variant="ghost"
							onClick={() => setEditingCaption(true)}
							className="h-5! w-full rounded-none! bg-transparent! p-0! text-caption2! font-normal! shadow-none! text-label-secondary"
						>
							{caption}
						</Button>
					)}
				</figcaption>
			)}
			{error && (
				<Text size="caption" tone="danger" role="alert">
					{error}
				</Text>
			)}
		</figure>
	);
}
