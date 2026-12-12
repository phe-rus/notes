import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { GridIcon } from "@passui/icons/grid";
import { PlusSignIcon } from "@passui/icons/plus-sign";
import { Button } from "@passui/react/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { $getNodeByKey, type NodeKey } from "lexical";
import { useEffect, useRef, useState } from "react";
import { keepBlob, pickImages, toDataUrl } from "../../../utils/blobs";
import { continueWriting } from "./continue-writing";
import { arrangeImages, type GalleryLayout } from "./gallery-layout";
import { ImageGridNode } from "./image-grid-node";
import type { ImagePayload } from "./image-node";
import { ImageResizeHandles } from "./image-resize-handles";
import { NoteImage } from "./note-image";

type Props = {
	nodeKey: NodeKey;
	images: ImagePayload[];
	layout: GalleryLayout;
	width?: number;
};
const layouts: GalleryLayout[] = [
	"single",
	"collage",
	"quilt",
	"justified",
	"masonry",
];

export function ImageGallery({
	nodeKey,
	images,
	layout,
	width: savedWidth = 100,
}: Props) {
	const [editor] = useLexicalComposerContext();
	const host = useRef<HTMLElement>(null);
	const files = useRef<HTMLInputElement>(null);
	const [preview, setPreview] = useState<number | null>(null);
	const [width, setWidth] = useState(540);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [ratios, setRatios] = useState<Record<string, number>>({});
	/** A lone picture is never shown larger than it is: it keeps its own width and shrinks only to fit. */
	const [natural, setNatural] = useState(0);
	const change = (run: (node: ImageGridNode) => void) =>
		editor.update(() => {
			const node = $getNodeByKey(nodeKey);
			if (node instanceof ImageGridNode) run(node);
		});
	useEffect(() => {
		if (!host.current) return;
		const observer = new ResizeObserver(([entry]) => {
			if (entry) setWidth(entry.contentRect.width);
		});
		observer.observe(host.current);
		return () => observer.disconnect();
	}, []);
	const rects = arrangeImages(
		images.map(
			(image) => ratios[image.blobId || image.src] ?? image.aspectRatio ?? 1.5,
		),
		width,
		layout,
		images.map((image) => !!image.caption),
	);
	const height = Math.max(0, ...rects.map((rect) => rect.y + rect.height));
	const add = async (selected: FileList | null) => {
		if (!selected?.length || busy) return;
		setBusy(true);
		setError("");
		try {
			const added: ImagePayload[] = [];
			for (const file of Array.from(selected)) {
				if (!file.type.startsWith("image/")) continue;
				const id = await keepBlob(file);
				added.push({
					src: id ? "" : await toDataUrl(file),
					blobId: id ?? "",
					mime: file.type,
					alt: file.name,
				});
			}
			change((node) =>
				node.setImages([...node.getLatest().__images, ...added]),
			);
			if (added.length) continueWriting(editor, nodeKey);
		} catch {
			setError("Could not add these images. Try again.");
		} finally {
			setBusy(false);
			if (files.current) files.current.value = "";
		}
	};
	const choose = async () => {
		if (busy) return;
		setBusy(true);
		setError("");
		try {
			const selected = await pickImages(layout !== "single");
			if (selected === null) {
				files.current?.click();
				return;
			}
			if (selected.length) {
				change((node) =>
					node.setImages([...node.getLatest().__images, ...selected]),
				);
				continueWriting(editor, nodeKey);
			}
		} catch {
			setError("Could not open or read these images. Try again.");
		} finally {
			setBusy(false);
		}
	};
	return (
		<section
			ref={host}
			contentEditable={false}
			tabIndex={-1}
			aria-label="Images"
			onPointerDown={(event) => {
				if (event.target instanceof HTMLImageElement) {
					event.preventDefault();
					event.currentTarget.focus({ preventScroll: true });
				}
			}}
			onKeyDown={(event) => {
				if (
					event.target !== event.currentTarget ||
					(event.key !== "ArrowDown" && event.key !== "Enter")
				)
					return;
				event.preventDefault();
				continueWriting(editor, nodeKey);
			}}
			data-gallery-layout={layout}
			className="group/gallery relative mx-auto my-2 outline-none"
			style={{
				width: `${preview ?? savedWidth}%`,
				maxWidth: images.length === 1 && natural > 0 ? natural : undefined,
			}}
		>
			<div className="absolute start-1 top-1 z-20 flex items-center gap-0.5 rounded-md bg-paper/90 opacity-0 transition-opacity group-hover/gallery:opacity-100 group-focus-within/gallery:opacity-100">
				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label="Gallery layout"
								className="size-6! rounded-md! [&_svg]:size-3.5"
							/>
						}
					>
						<GridIcon />
					</DropdownMenuTrigger>
					<DropdownMenuContent>
						{layouts.map((value) => (
							<DropdownMenuItem
								key={value}
								onSelect={() => change((node) => node.setLayout(value))}
								className={layout === value ? "text-accent-text" : undefined}
							>
								{value === "single"
									? "Full width"
									: `${value[0]?.toUpperCase()}${value.slice(1)}`}
							</DropdownMenuItem>
						))}
					</DropdownMenuContent>
				</DropdownMenu>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Add images to gallery"
					disabled={busy}
					onClick={() => void choose()}
					className="size-6! rounded-md! [&_svg]:size-3.5"
				>
					<PlusSignIcon />
				</Button>
			</div>
			<input
				ref={files}
				type="file"
				accept="image/*"
				multiple={layout !== "single"}
				hidden
				onChange={(event) => void add(event.target.files)}
			/>
			{images.length ? (
				<div className="relative" style={{ height }}>
					{images.map((image, index) => {
						const rect = rects[index];
						return (
							<div
								key={`${index}:${image.blobId ?? image.src}`}
								className="absolute"
								style={{
									left: rect?.x,
									top: rect?.y,
									width: rect?.width,
									height: rect?.height,
								}}
							>
								<NoteImage
									{...image}
									nodeKey={nodeKey}
									framed
									onMeasure={(ratio, naturalWidth) => {
										if (images.length === 1) setNatural(naturalWidth);
										setRatios((current) =>
											current[image.blobId || image.src] === ratio
												? current
												: { ...current, [image.blobId || image.src]: ratio },
										);
									}}
									onChange={(patch) =>
										change((node) => {
											const next = [...node.getLatest().__images];
											next[index] = { ...next[index], ...image, ...patch };
											node.setImages(next);
										})
									}
									onMove={
										images.length > 1
											? (by) =>
													change((node) => {
														const next = [...node.getLatest().__images];
														const to = (index + by + next.length) % next.length;
														const [moved] = next.splice(index, 1);
														if (moved) next.splice(to, 0, moved);
														node.setImages(next);
													})
											: undefined
									}
									onRemove={() => {
										change((node) =>
											node.setImages(
												node
													.getLatest()
													.__images.filter((_, item) => item !== index),
											),
										);
									}}
								/>
							</div>
						);
					})}
				</div>
			) : (
				<Button
					variant="ghost"
					disabled={busy}
					className="h-24! w-full rounded-md! border border-dashed border-separator text-footnote font-normal text-label-secondary"
					onClick={() => void choose()}
				>
					<PlusSignIcon className="size-4" />
					{busy ? "Adding image…" : "Add image"}
				</Button>
			)}
			{!!images.length && (
				<ImageResizeHandles
					target={host}
					width={savedWidth}
					onPreview={setPreview}
					onCommit={(value) => change((node) => node.setWidth(value))}
				/>
			)}
			{error && (
				<p role="alert" className="text-caption text-danger">
					{error}
				</p>
			)}
		</section>
	);
}
