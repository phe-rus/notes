import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalEditable } from "@lexical/react/useLexicalEditable";
import { EraserIcon } from "@passui/icons/eraser";
import { HighlighterIcon } from "@passui/icons/highlighter";
import { PenIcon } from "@passui/icons/pen";
import { TouchIcon } from "@passui/icons/touch";
import { UndoIcon } from "@passui/icons/undo";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Separator } from "@passui/react/separator";
import { SwatchPicker } from "@passui/react/swatch-picker";
import { Toggle } from "@passui/react/toggle";
import { $getNodeByKey, type NodeKey, UNDO_COMMAND } from "lexical";
import { AnimatePresence, motion } from "motion/react";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { IconButton } from "../../../../components/icon-button";
import { useScale } from "../../../../hooks/use-scale";
import { surfaceMotion } from "../../../../utils/motion";
import { holdInkOpen } from "./ink-activity";
import {
	INK_WIDTH,
	type InkColor,
	type InkStroke,
	type InkTool,
	inkBottom,
	inkColorLabels,
	inkColors,
	pushPoint,
	strokeHit,
	toolSizes,
} from "./ink-model";
import { $isInkNode } from "./ink-node";
import { InkView } from "./ink-view";

type Tool = InkTool | "eraser";

const tools: Array<{ id: Tool; label: string; Icon: typeof PenIcon }> = [
	{ id: "pen", label: "Pen", Icon: PenIcon },
	{ id: "marker", label: "Marker", Icon: HighlighterIcon },
	{ id: "eraser", label: "Eraser", Icon: EraserIcon },
];

/** The same colours the strokes use, as the picker wants them. */
export const swatchColors: Record<InkColor, string> = {
	ink: "var(--color-label)",
	blue: "#2f6fdf",
	red: "#d6453d",
	green: "#2f9e5b",
	yellow: "#f2c230",
};

export const swatches = inkColors.map((value) => ({
	value,
	label: inkColorLabels[value],
	color: swatchColors[value],
	ink: value === "yellow" ? "#262626" : "#ffffff",
}));

const PEN_SEEN = "notables:pen-seen";
const GROW_MARGIN = 80;
const GROW_STEP = 240;
const INK_MIN_HEIGHT = 120;
const ERASER_RADIUS = 14;

let insertedAt = 0;

/** A page added just now opens with its tools; one already in a note waits for a tap. */
export function markInkInserted() {
	insertedAt = Date.now();
}

function penSeen(): boolean {
	try {
		return localStorage.getItem(PEN_SEEN) !== null;
	} catch {
		return false;
	}
}

function rememberPen() {
	try {
		localStorage.setItem(PEN_SEEN, "1");
	} catch {
		// Palm rejection simply starts fresh next time.
	}
}

/**
 * A handwriting area inside a note. Pens and mice always write. Fingers
 * write too until a pen has been used on this device; after that a resting
 * palm or a scrolling finger never leaves marks, unless "Draw with finger"
 * is turned on.
 */
export function InkBlock({
	nodeKey,
	strokes,
	height,
}: {
	nodeKey: NodeKey;
	strokes: InkStroke[];
	height: number;
}) {
	const [editor] = useLexicalComposerContext();
	const scale = useScale("canvas");
	const editable = useLexicalEditable();
	const surface = useRef<HTMLDivElement>(null);
	const [tool, setTool] = useState<Tool>("pen");
	const [color, setColor] = useState<InkColor>("ink");
	const [fingerDraws, setFingerDraws] = useState(() => !penSeen());
	const [touchDevice, setTouchDevice] = useState(false);
	const [live, setLive] = useState<InkStroke | null>(null);
	const [erased, setErased] = useState<Set<number>>(new Set());
	const drawing = useRef<{
		pointerId: number;
		stroke: InkStroke | null;
	} | null>(null);
	const nextFrame = useRef(0);
	const frame = useRef<HTMLDivElement>(null);
	// The tools show while this page is being written on, and a new page starts with them.
	const [active, setActive] = useState(() => Date.now() - insertedAt < 1000);
	const [choosingColor, setChoosingColor] = useState(false);

	// A tap on the page brings the tools; scrolling past it doesn't (no click).
	useEffect(() => {
		const element = frame.current;
		if (!element || !editable) return;
		// A tap on the page, not on one of its own controls (Done would reopen it).
		const tapped = (event: MouseEvent) => {
			if ((event.target as Element).closest("button,[role=toolbar]")) return;
			setActive(true);
		};
		element.addEventListener("click", tapped);
		return () => element.removeEventListener("click", tapped);
	}, [editable]);

	// While this page is open for drawing, the writing tools step aside.
	useEffect(
		() => (editable && active ? holdInkOpen() : undefined),
		[editable, active],
	);

	useEffect(() => {
		if (!active) return;
		const away = (event: globalThis.PointerEvent) => {
			if (frame.current?.contains(event.target as Node)) return;
			setActive(false);
			setChoosingColor(false);
		};
		document.addEventListener("pointerdown", away, true);
		return () => document.removeEventListener("pointerdown", away, true);
	}, [active]);

	const pick = (choose: () => void) => choose();

	useEffect(() => setTouchDevice(navigator.maxTouchPoints > 0), []);

	const commit = (next: InkStroke[]) => {
		// Keep room below the lowest line so writing can carry on.
		const needed = inkBottom(next) + GROW_MARGIN;
		const nextHeight =
			needed > height ? Math.max(height + GROW_STEP, needed) : height;
		editor.update(() => {
			const node = $getNodeByKey(nodeKey);
			if ($isInkNode(node)) node.setInk(next, nextHeight);
		});
	};

	const toInk = (event: PointerEvent) => {
		const rect = surface.current?.getBoundingClientRect();
		if (!rect) return { x: 0, y: 0 };
		const scale = INK_WIDTH / rect.width;
		return {
			x: (event.clientX - rect.left) * scale,
			y: (event.clientY - rect.top) * scale,
		};
	};

	const accepts = (event: PointerEvent) => {
		if (!editable) return false;
		if (event.pointerType === "pen") {
			if (!penSeen()) {
				rememberPen();
				setFingerDraws(false);
			}
			return true;
		}
		// A finger draws only while the tools are open; otherwise it scrolls.
		if (event.pointerType === "touch") return active && fingerDraws;
		return event.button === 0;
	};

	const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
		if (drawing.current || !accepts(event)) return;
		event.preventDefault();
		setActive(true);
		try {
			// Keep the stroke even if the pen strays outside the area.
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			// Some pointers can't be captured; the stroke still works inside the area.
		}
		const { x, y } = toInk(event);
		if (tool === "eraser") {
			drawing.current = { pointerId: event.pointerId, stroke: null };
			erase(x, y);
			return;
		}
		const stroke: InkStroke = {
			tool,
			color,
			size: toolSizes[tool],
			points: [],
		};
		pushPoint(
			stroke.points,
			x,
			y,
			event.pointerType === "pen" ? event.pressure : 0.5,
		);
		drawing.current = { pointerId: event.pointerId, stroke };
		setLive({ ...stroke, points: [...stroke.points] });
	};

	const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
		const current = drawing.current;
		if (!current || current.pointerId !== event.pointerId) return;
		// Pens report many points between frames; keep them all for a smooth line.
		const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? [];
		const events = coalesced.length ? coalesced : [event.nativeEvent];
		for (const point of events) {
			const { x, y } = toInk(point as unknown as PointerEvent);
			if (!current.stroke) erase(x, y);
			else
				pushPoint(
					current.stroke.points,
					x,
					y,
					event.pointerType === "pen" ? point.pressure : 0.5,
				);
		}
		const stroke = current.stroke;
		if (stroke) {
			cancelAnimationFrame(nextFrame.current);
			nextFrame.current = requestAnimationFrame(() =>
				setLive({ ...stroke, points: [...stroke.points] }),
			);
		}
	};

	const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
		const current = drawing.current;
		if (!current || current.pointerId !== event.pointerId) return;
		drawing.current = null;
		cancelAnimationFrame(nextFrame.current);
		setLive(null);
		if (current.stroke) {
			if (current.stroke.points.length >= 3)
				commit([...strokes, current.stroke]);
		} else if (erased.size > 0) {
			commit(strokes.filter((_, index) => !erased.has(index)));
			setErased(new Set());
		}
	};

	const erase = (x: number, y: number) => {
		setErased((current) => {
			let next = current;
			strokes.forEach((stroke, index) => {
				if (!current.has(index) && strokeHit(stroke, x, y, ERASER_RADIUS)) {
					if (next === current) next = new Set(current);
					next.add(index);
				}
			});
			return next;
		});
	};

	const addRoom = () =>
		editor.update(() => {
			const node = $getNodeByKey(nodeKey);
			if ($isInkNode(node)) node.setInk(strokes, height + GROW_STEP);
		});

	// Room can be given back, down to the lowest line written (and a small page).
	const floor = Math.max(INK_MIN_HEIGHT, inkBottom(strokes) + GROW_MARGIN);
	const lessRoom = () =>
		editor.update(() => {
			const node = $getNodeByKey(nodeKey);
			if ($isInkNode(node))
				node.setInk(strokes, Math.max(floor, height - GROW_STEP));
		});

	const visible = erased.size
		? strokes.filter((_, index) => !erased.has(index))
		: strokes;

	return (
		<div
			ref={frame}
			className={cn(
				"note-ink-frame",
				editable && "is-editable",
				active && "is-active",
			)}
		>
			<AnimatePresence>
				{editable && active && (
					<motion.div
						key="tools"
						{...surfaceMotion("above")}
						role="toolbar"
						aria-label="Handwriting tools"
						// Stays in reach above a long page, under the top bar.
						className="sticky top-[calc(env(safe-area-inset-top)+64px)] z-5 flex max-w-full items-center gap-1 self-stretch overflow-x-auto rounded-t-[14px] border border-b-0 border-separator bg-paper p-1.5 -mb-1.5 [scrollbar-width:none]"
					>
						{choosingColor ? (
							// The colours take the palette's place until one is picked.
							<SwatchPicker
								label="Colour"
								size="sm"
								value={color}
								options={swatches}
								onChange={(option) =>
									pick(() => {
										setColor(option);
										if (tool === "eraser") setTool("pen");
										setChoosingColor(false);
									})
								}
							/>
						) : (
							<>
								{tools.map(({ id, label, Icon }) => (
									<Toggle
										key={id}
										size={scale.toggle}
										className={scale.glyph}
										aria-label={label}
										pressed={tool === id}
										onPressedChange={() => pick(() => setTool(id))}
									>
										<Icon />
									</Toggle>
								))}
								<Separator orientation="vertical" className="h-5" />
								<IconButton
									tier="canvas"
									label={`Colour: ${inkColorLabels[color]}`}
									onClick={() => pick(() => setChoosingColor(true))}
								>
									<span
										className="size-4 rounded-full"
										style={{ background: swatchColors[color] }}
									/>
								</IconButton>
								<IconButton
									tier="canvas"
									label="Undo"
									onClick={() =>
										editor.dispatchCommand(UNDO_COMMAND, undefined)
									}
								>
									<UndoIcon />
								</IconButton>
								{touchDevice && (
									<Toggle
										size={scale.toggle}
										className={scale.glyph}
										aria-label="Draw with finger"
										pressed={fingerDraws}
										onPressedChange={(next) => pick(() => setFingerDraws(next))}
									>
										<TouchIcon />
									</Toggle>
								)}
								<Button
									variant="secondary"
									size={scale.text}
									onClick={() => {
										setActive(false);
										setChoosingColor(false);
									}}
								>
									Done
								</Button>
							</>
						)}
					</motion.div>
				)}
			</AnimatePresence>
			<div
				ref={surface}
				className={cn(
					"note-ink-surface",
					editable && `is-${tool}`,
					editable && active && "rounded-t-none",
				)}
				// Fingers scroll the page unless they're drawing.
				style={{
					touchAction: editable && active && fingerDraws ? "none" : "pan-y",
					// Joined to the tools above it, so the two read as one page.
					...(editable && active
						? { borderTopLeftRadius: 0, borderTopRightRadius: 0 }
						: {}),
				}}
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onPointerUp={onPointerUp}
				onPointerCancel={onPointerUp}
			>
				<InkView strokes={visible} height={height} live={live} />
				{editable && strokes.length === 0 && !live && (
					<p className="note-ink-hint">
						Write or draw here with a pen, your finger or the mouse.
					</p>
				)}
			</div>
			{editable && active && (
				<div className="flex items-center justify-center gap-1">
					<Button
						variant="ghost"
						size={scale.text}
						onClick={lessRoom}
						disabled={height <= floor}
					>
						Less room
					</Button>
					<Button variant="ghost" size={scale.text} onClick={addRoom}>
						More room
					</Button>
				</div>
			)}
		</div>
	);
}
