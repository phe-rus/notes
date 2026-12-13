import { cn } from "@passui/react/cn";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { Block } from "@/features/books/reader-blocks";
import type { ReaderLook } from "@/features/books/reader-look";
import { THEMES } from "@/features/books/reader-theme";

export type Place = { block: number; ratio: number };

function Runs({ block }: { block: Block }) {
	return block.runs.map((run, i) => {
		let node: React.ReactNode = run.text;
		for (const quote of block.highlights ?? []) {
			const offset = run.text.indexOf(quote);
			if (offset >= 0) {
				node = (
					<>
						{run.text.slice(0, offset)}
						<mark className="rounded-sm bg-accent/25 text-inherit">
							{quote}
						</mark>
						{run.text.slice(offset + quote.length)}
					</>
				);
				break;
			}
		}
		if (run.code) node = <code className="font-mono text-[0.9em]">{node}</code>;
		if (run.bold) node = <strong>{node}</strong>;
		if (run.italic) node = <em>{node}</em>;
		if (run.underline) node = <u>{node}</u>;
		if (run.strike) node = <s>{node}</s>;
		// biome-ignore lint/suspicious/noArrayIndexKey: runs never reorder
		return <span key={i}>{node}</span>;
	});
}

/**
 * One block of a chapter. Plain divs, not <p>: the app's own paragraph styles
 * would recolor the page text, and the reader owns its colors.
 */
export function BlockView({
	block,
	index,
	padded,
}: {
	block: Block;
	index: number;
	padded: boolean;
}) {
	const base = cn(
		"[overflow-wrap:anywhere] whitespace-pre-wrap",
		padded && "px-8",
	);
	const common = { "data-b": index, style: { color: "inherit" } } as const;
	switch (block.kind) {
		case "image":
			return (
				<figure {...common} className="my-4 flex max-w-full flex-col gap-2">
					<img
						src={block.image}
						alt={block.alt ?? "Book illustration"}
						className="mx-auto max-h-96 max-w-full object-contain"
					/>
					{block.alt && (
						<figcaption className="text-center text-footnote opacity-70">
							{block.alt}
						</figcaption>
					)}
				</figure>
			);
		case "h1":
			return (
				<div
					{...common}
					className={cn(
						base,
						"mt-[0.4em] mb-[0.9em] text-[1.64em] font-medium leading-[1.17]",
					)}
				>
					<Runs block={block} />
				</div>
			);
		case "h2":
		case "h3":
			return (
				<div
					{...common}
					className={cn(
						base,
						"mt-[1em] mb-[0.4em] text-[1.25em] font-medium leading-tight",
					)}
				>
					<Runs block={block} />
				</div>
			);
		case "quote":
			return (
				<div {...common} className={cn(base, "my-[0.6em] italic opacity-80")}>
					<Runs block={block} />
				</div>
			);
		case "hr":
			return (
				<div
					{...common}
					className={cn(
						base,
						"my-[1.2em] text-center tracking-[0.5em] opacity-50",
					)}
				>
					* * *
				</div>
			);
		case "li":
			return (
				<div {...common} className={cn(base, "mb-[0.3em] ps-[1.5em]")}>
					{block.number ? `${block.number}. ` : "• "}
					<Runs block={block} />
				</div>
			);
		default:
			return (
				<div {...common} className={cn(base, "mb-[0.9em]")}>
					<Runs block={block} />
				</div>
			);
	}
}

export function typeStyle(look: ReaderLook, ink: string): React.CSSProperties {
	return {
		color: ink,
		fontSize: look.size,
		lineHeight: look.spacing,
		fontFamily:
			look.font === "serif"
				? "Newsreader, 'New York', 'Iowan Old Style', Georgia, serif"
				: "ui-sans-serif, system-ui, sans-serif",
	};
}

/** Scroll mode: the chapter as one tall page, with the place kept as a block and a ratio. */
export function ChapterScroll({
	blocks,
	look,
	start,
	onPlace,
	onEdge,
}: {
	blocks: Block[];
	look: ReaderLook;
	start: Place;
	onPlace: (place: Place, atEnd: boolean) => void;
	onEdge: (direction: -1 | 1) => void;
}) {
	const scroller = useRef<HTMLDivElement>(null);
	const anchor = useRef<Place>(start);
	const theme = THEMES[look.theme];

	const place = useCallback((target: Place) => {
		const el = scroller.current;
		if (!el) return;
		const item = el.querySelector<HTMLElement>(`[data-b="${target.block}"]`);
		el.scrollTop = item ? item.offsetTop - 8 : target.ratio * el.scrollHeight;
	}, []);

	// biome-ignore lint/correctness/useExhaustiveDependencies: lay out again when the look changes
	useLayoutEffect(() => {
		place(anchor.current);
	}, [place, look.size, look.spacing, look.font, blocks]);

	useEffect(() => {
		const el = scroller.current;
		if (!el) return;
		let frame = 0;
		const settle = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				let block = 0;
				for (const item of el.querySelectorAll<HTMLElement>("[data-b]")) {
					block = Number(item.dataset.b);
					if (item.offsetTop >= el.scrollTop - 1) break;
				}
				const total = el.scrollHeight - el.clientHeight;
				const ratio = total > 0 ? el.scrollTop / total : 0;
				anchor.current = { block, ratio };
				onPlace({ block, ratio }, total <= 0 || el.scrollTop >= total - 2);
			});
		};
		el.addEventListener("scroll", settle, { passive: true });
		return () => {
			el.removeEventListener("scroll", settle);
			cancelAnimationFrame(frame);
		};
	}, [onPlace]);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			const el = scroller.current;
			if (
				!el ||
				(e.target instanceof HTMLElement &&
					/input|textarea|select/i.test(e.target.tagName))
			)
				return;
			if (e.key === "PageDown" || (e.key === " " && !e.shiftKey)) {
				e.preventDefault();
				if (el.scrollTop >= el.scrollHeight - el.clientHeight - 2) onEdge(1);
				else el.scrollBy({ top: el.clientHeight * 0.9, behavior: "smooth" });
			} else if (e.key === "PageUp" || (e.key === " " && e.shiftKey)) {
				e.preventDefault();
				if (el.scrollTop <= 0) onEdge(-1);
				else el.scrollBy({ top: -el.clientHeight * 0.9, behavior: "smooth" });
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [onEdge]);

	return (
		<div className="relative min-h-0 grow" style={{ background: theme.desk }}>
			<div
				ref={scroller}
				style={{ ...typeStyle(look, theme.ink), background: theme.page }}
				className="absolute inset-y-0 start-1/2 w-full max-w-2xl -translate-x-1/2 overflow-y-auto py-10 outline-none"
			>
				{blocks.map((block, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: blocks are positional
					<BlockView key={index} block={block} index={index} padded />
				))}
			</div>
		</div>
	);
}
