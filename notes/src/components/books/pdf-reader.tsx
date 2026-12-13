import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import { useNavigate } from "@tanstack/react-router";
import type {
	PDFDocumentLoadingTask,
	PDFDocumentProxy,
	RenderTask,
} from "pdfjs-dist";
import { useCallback, useEffect, useRef, useState } from "react";
import { ContentsPanel, ReaderTop } from "@/components/books/reader-chrome";
import type { LibraryEntry } from "@/features/books/library";
import { openPdf } from "@/features/books/pdf";
import { useReaderLook } from "@/features/books/reader-look";
import { readerChapterId } from "@/features/books/reader-query";
import { THEMES } from "@/features/books/reader-theme";
import {
	useReaderPersistence,
	useReadingState,
} from "@/features/books/reading-state";
import { useImmersive } from "@/features/books/use-immersive";
import { messageOf } from "@/features/security/status";

export function PdfReader({
	entry,
	requested,
	from,
}: {
	entry: LibraryEntry;
	requested?: string;
	from?: string;
}) {
	const { state, save, flush } = useReadingState(entry.id);
	useReaderPersistence(flush);
	useImmersive();
	const look = useReaderLook();
	const theme = THEMES[look.theme];
	const navigate = useNavigate();
	const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
	const [error, setError] = useState("");
	const [attempt, setAttempt] = useState(0);
	const [contents, setContents] = useState(false);
	const [zoom, setZoom] = useState(1);
	const chapterId = readerChapterId(
		entry,
		requested,
		state.position?.chapterId,
	);
	const index = Math.max(
		0,
		entry.chapters.findIndex((c) => c.id === chapterId),
	);
	const chapter = entry.chapters[index];
	const [pageInput, setPageInput] = useState(String(index + 1));
	const [rendered, setRendered] = useState(0);
	const canvas = useRef<HTMLCanvasElement>(null);
	const running = useRef<RenderTask | null>(null);
	const pane = useRef<HTMLElement>(null);
	const [size, setSize] = useState({ width: 0, height: 0 });
	const saved = useRef(save);
	saved.current = save;

	useEffect(() => {
		let active = true;
		let task: PDFDocumentLoadingTask | undefined;
		setError("");
		setDocument(null);
		void openPdf(entry.id)
			.then(async (opened) => {
				task = opened;
				if (!active) {
					await opened.destroy();
					return;
				}
				const pdf = await opened.promise;
				if (!active) return;
				if (pdf.numPages !== entry.chapters.length)
					throw new Error("This PDF's page index could not be verified.");
				setDocument(pdf);
			})
			.catch((reason) => {
				if (active) setError(messageOf(reason));
			});
		return () => {
			active = false;
			void task?.destroy();
		};
	}, [entry.id, entry.chapters.length, attempt]);

	useEffect(() => {
		const element = pane.current;
		if (!element) return;
		const observer = new ResizeObserver(([box]) =>
			setSize({ width: box.contentRect.width, height: box.contentRect.height }),
		);
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		setPageInput(String(index + 1));
		setRendered(0);
		if (!document || !canvas.current || !size.width || !size.height) return;
		let active = true;
		let render: RenderTask | undefined;
		const element = canvas.current;
		void document
			.getPage(index + 1)
			.then(async (page) => {
				await running.current?.promise.catch(() => {});
				if (!active) return;
				const original = page.getViewport({ scale: 1 });
				const scale =
					Math.min(
						(size.width - 32) / original.width,
						(size.height - 24) / original.height,
					) * zoom;
				const viewport = page.getViewport({ scale: Math.max(0.1, scale) });
				const density = Math.min(
					window.devicePixelRatio || 1,
					2,
					Math.sqrt(16_000_000 / (viewport.width * viewport.height)),
				);
				element.width = Math.floor(viewport.width * density);
				element.height = Math.floor(viewport.height * density);
				element.style.width = `${viewport.width}px`;
				element.style.height = `${viewport.height}px`;
				const context = element.getContext("2d");
				if (!context)
					throw new Error("PDF drawing is not available on this device.");
				render = page.render({
					canvas: element,
					canvasContext: context,
					viewport,
					transform: [density, 0, 0, density, 0, 0],
				});
				running.current = render;
				await render.promise;
				if (!active) return;
				setRendered(index + 1);
				saved.current({
					position: { chapterId: chapter.id, block: 0, ratio: 0 },
				});
			})
			.catch((reason) => {
				if (active) setError(messageOf(reason));
			});
		return () => {
			active = false;
			render?.cancel();
		};
	}, [document, index, chapter.id, size.width, size.height, zoom]);

	const open = useCallback(
		(page: number) => {
			if (!Number.isInteger(page) || page < 1 || page > entry.chapters.length)
				return;
			setError("");
			void navigate({
				to: "/books/read/$id",
				params: { id: entry.id },
				search: { c: entry.chapters[page - 1].id, from },
			});
		},
		[navigate, entry, from],
	);
	const finished = state.finished.length === entry.chapters.length;
	const percent = finished
		? 100
		: Math.round((index / entry.chapters.length) * 100);

	return (
		<div
			className="absolute inset-0 z-30 flex flex-col"
			style={{ backgroundColor: theme.desk }}
		>
			<ReaderTop
				bookId={entry.id}
				from={from}
				title={entry.title}
				chapter={chapter.title}
				look={look}
				onContents={() => setContents(true)}
				fixedLayout
			/>
			<section
				ref={pane}
				className="relative mt-12 min-h-0 flex-1 overflow-auto"
				aria-label="PDF pages"
			>
				{error ? (
					<div className="grid justify-items-center gap-3 p-6">
						<Text role="alert">{error}</Text>
						<Button
							size="sm"
							onClick={() => {
								setError("");
								setAttempt((n) => n + 1);
							}}
						>
							Try again
						</Button>
					</div>
				) : (
					<>
						{rendered !== index + 1 && (
							<Text
								role="status"
								className="absolute inset-x-0 top-3 text-center"
							>
								Opening page…
							</Text>
						)}
						<canvas
							ref={canvas}
							role="img"
							aria-label={`${entry.title}, page ${index + 1} of ${entry.chapters.length}`}
							className="mx-auto my-3 block bg-white shadow-sm"
							style={{
								visibility: rendered === index + 1 ? "visible" : "hidden",
							}}
						/>
					</>
				)}
			</section>
			<div
				className="flex shrink-0 flex-wrap items-center justify-center gap-2 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
				style={{ color: theme.ink }}
			>
				<Button
					size="sm"
					variant="secondary"
					disabled={!document || index === 0}
					onClick={() => open(index)}
				>
					Previous
				</Button>
				<form
					className="flex items-center gap-1.5"
					onSubmit={(event) => {
						event.preventDefault();
						open(Number(pageInput));
					}}
				>
					<Input
						aria-label="Page number"
						type="number"
						min={1}
						max={entry.chapters.length}
						value={pageInput}
						onChange={(event) => setPageInput(event.target.value)}
						className="w-16!"
					/>
					<Text size="caption">of {entry.chapters.length}</Text>
					<Button type="submit" size="xs" variant="ghost">
						Go
					</Button>
				</form>
				<Button
					size="sm"
					variant="secondary"
					disabled={!document || index + 1 === entry.chapters.length}
					onClick={() => open(index + 2)}
				>
					Next
				</Button>
				<Button
					size="xs"
					variant="ghost"
					disabled={zoom === 1}
					onClick={() => setZoom(1)}
				>
					Fit
				</Button>
				<Button
					size="xs"
					variant="ghost"
					aria-label="Zoom out"
					disabled={zoom <= 1}
					onClick={() => setZoom((v) => Math.max(1, v - 0.5))}
				>
					−
				</Button>
				<Button
					size="xs"
					variant="ghost"
					aria-label="Zoom in"
					disabled={zoom >= 3}
					onClick={() => setZoom((v) => Math.min(3, v + 0.5))}
				>
					+
				</Button>
				<Text size="caption">{percent}%</Text>
				{index + 1 === entry.chapters.length && !finished && (
					<Button
						size="xs"
						variant="ghost"
						disabled={rendered !== index + 1}
						onClick={() =>
							save({
								finished: entry.chapters.map((c) => c.id),
								position: { chapterId: chapter.id, block: 0, ratio: 1 },
							})
						}
					>
						Mark finished
					</Button>
				)}
			</div>
			{contents && (
				<ContentsPanel
					bookId={entry.id}
					from={from}
					title={entry.title}
					author={entry.author}
					chapters={entry.chapters}
					entry={entry}
					chapterId={chapter.id}
					start="contents"
					onClose={() => setContents(false)}
				/>
			)}
		</div>
	);
}
