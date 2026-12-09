import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalEditable } from "@lexical/react/useLexicalEditable";
import { EraserIcon } from "@passui/icons/eraser";
import { HighlighterIcon } from "@passui/icons/highlighter";
import { PenIcon } from "@passui/icons/pen";
import { UndoIcon } from "@passui/icons/undo";
import { Button } from "@passui/react/button";
import { Separator } from "@passui/react/separator";
import { SwatchPicker } from "@passui/react/swatch-picker";
import { Toggle } from "@passui/react/toggle";
import { $getRoot, UNDO_COMMAND } from "lexical";
import { AnimatePresence, motion } from "motion/react";
import {
	type PointerEvent,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { IconButton } from "../../../../components/icon-button";
import { useScale } from "../../../../hooks/use-scale";
import { surfaceMotion } from "../../../../utils/motion";
import { swatchColors, swatches } from "../ink/ink-block";
import {
	INK_WIDTH,
	type InkColor,
	type InkStroke,
	type InkTool,
	inkColorLabels,
	pushPoint,
	strokeHit,
	strokePath,
	toolSizes,
} from "../ink/ink-model";
import { setPenMode, usePenMode } from "./pen-mode";
import { $createPenNode, $getPenNode, PenNode } from "./pen-node";

type Tool = InkTool | "eraser";

const tools: Array<{ id: Tool; label: string; Icon: typeof PenIcon }> = [
	{ id: "pen", label: "Pen", Icon: PenIcon },
	{ id: "marker", label: "Marker", Icon: HighlighterIcon },
	{ id: "eraser", label: "Eraser", Icon: EraserIcon },
];

const ERASER_RADIUS = 14;
/** Room under the last line so there is somewhere to write on a short note. */
const REACH = "10rem";

function Strokes({
	strokes,
	live,
}: {
	strokes: InkStroke[];
	live?: InkStroke | null;
}) {
	return (
		<>
			{strokes.map((stroke, index) => (
				<path
					// Strokes only ever append or vanish as a whole.
					key={index}
					d={strokePath(stroke)}
					className={`note-ink-${stroke.tool} note-ink-color-${stroke.color}`}
				/>
			))}
			{live && (
				<path
					d={strokePath(live, true)}
					className={`note-ink-${live.tool} note-ink-color-${live.color}`}
				/>
			)}
		</>
	);
}

/**
 * The Pen: handwriting over the note's text, anywhere on the page. It is a
 * layer laid over the editor (so the text stays text) whose strokes live in one
 * hidden block that saves, undoes and syncs with the note. Off, the layer only
 * shows; on, it takes the pen and the mouse and the bottom bar gives way to
 * the pen's own tools. A drawing block is a different thing: a canvas in the flow.
 */
export function PenPlugin({ anchor }: { anchor: HTMLElement }) {
	const [editor] = useLexicalComposerContext();
	const editable = useLexicalEditable();
	const on = usePenMode() && editable;
	const scale = useScale("canvas");
	const [strokes, setStrokes] = useState<InkStroke[]>([]);
	const [size, setSize] = useState({ width: 0, height: 0 });
	const [tool, setTool] = useState<Tool>("pen");
	const [color, setColor] = useState<InkColor>("ink");
	const [choosingColor, setChoosingColor] = useState(false);
	const [live, setLive] = useState<InkStroke | null>(null);
	const [erased, setErased] = useState<Set<number>>(new Set());
	const layer = useRef<HTMLDivElement>(null);
	const current = useRef<{
		pointerId: number;
		stroke: InkStroke | null;
	} | null>(null);
	const nextFrame = useRef(0);
	const sawPen = useRef(false);

	// The layer follows the note's strokes, whoever changed them (undo, sync, this pen).
	useEffect(() => {
		const read = () =>
			editor.getEditorState().read(() => {
				const node = $getPenNode();
				setStrokes(node ? node.__strokes : []);
			});
		read();

		return editor.registerUpdateListener(read);
	}, [editor]);

	// The pen layer stays the last block, wherever text or blocks are added.
	useEffect(
		() =>
			editor.registerNodeTransform(PenNode, (node) => {
				if (node.getNextSibling()) $getRoot().append(node);
			}),
		[editor],
	);

	useLayoutEffect(() => {
		const measure = () =>
			setSize({ width: anchor.clientWidth, height: anchor.clientHeight });
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(anchor);

		return () => observer.disconnect();
	}, [anchor]);

	// Leaving the note, or switching the pen off, puts everything away.
	useEffect(() => () => setPenMode(false), []);
	useEffect(() => {
		if (!on) {
			setChoosingColor(false);
			return;
		}
		const key = (event: KeyboardEvent) => {
			if (event.key === "Escape") setPenMode(false);
		};
		window.addEventListener("keydown", key);

		return () => window.removeEventListener("keydown", key);
	}, [on]);

	const commit = (next: InkStroke[]) =>
		editor.update(() => {
			const node = $getPenNode();
			if (next.length === 0) {
				node?.remove();
				return;
			}
			if (node) node.setStrokes(next);
			else $getRoot().append($createPenNode(next));
		});

	const toInk = (event: { clientX: number; clientY: number }) => {
		const rect = layer.current?.getBoundingClientRect();
		if (!rect || rect.width === 0) return { x: 0, y: 0 };
		const k = INK_WIDTH / rect.width;

		return {
			x: (event.clientX - rect.left) * k,
			y: (event.clientY - rect.top) * k,
		};
	};

	const erase = (x: number, y: number) =>
		setErased((now) => {
			let next = now;
			strokes.forEach((stroke, index) => {
				if (!now.has(index) && strokeHit(stroke, x, y, ERASER_RADIUS)) {
					if (next === now) next = new Set(now);
					next.add(index);
				}
			});

			return next;
		});

	const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
		if (!on || current.current) return;
		if (event.pointerType === "pen") sawPen.current = true;
		// Once a pen has been used, a resting palm or scrolling finger leaves no marks.
		if (event.pointerType === "touch" && sawPen.current) return;
		if (event.pointerType === "mouse" && event.button !== 0) return;
		event.preventDefault();
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			// The stroke still works inside the layer.
		}
		const { x, y } = toInk(event);
		if (tool === "eraser") {
			current.current = { pointerId: event.pointerId, stroke: null };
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
		current.current = { pointerId: event.pointerId, stroke };
		setLive({ ...stroke, points: [...stroke.points] });
	};

	const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
		const now = current.current;
		if (!now || now.pointerId !== event.pointerId) return;
		const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? [];
		for (const point of coalesced.length ? coalesced : [event.nativeEvent]) {
			const { x, y } = toInk(point);
			if (!now.stroke) erase(x, y);
			else
				pushPoint(
					now.stroke.points,
					x,
					y,
					event.pointerType === "pen" ? point.pressure : 0.5,
				);
		}
		const stroke = now.stroke;
		if (stroke) {
			cancelAnimationFrame(nextFrame.current);
			nextFrame.current = requestAnimationFrame(() =>
				setLive({ ...stroke, points: [...stroke.points] }),
			);
		}
	};

	const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
		const now = current.current;
		if (!now || now.pointerId !== event.pointerId) return;
		current.current = null;
		cancelAnimationFrame(nextFrame.current);
		setLive(null);
		if (now.stroke) {
			if (now.stroke.points.length >= 3) commit([...strokes, now.stroke]);
		} else if (erased.size > 0) {
			commit(strokes.filter((_, index) => !erased.has(index)));
			setErased(new Set());
		}
	};

	const shown = erased.size
		? strokes.filter((_, index) => !erased.has(index))
		: strokes;
	const k = size.width ? INK_WIDTH / size.width : 1;

	return (
		<>
			{(shown.length > 0 || live || on) &&
				createPortal(
					<div
						ref={layer}
						aria-hidden={!on}
						className="note-pen-layer"
						style={{
							position: "absolute",
							inset: 0,
							bottom: on ? `-${REACH}` : 0,
							zIndex: 2,
							pointerEvents: on ? "auto" : "none",
							touchAction: on ? "none" : "auto",
							cursor: on
								? tool === "eraser"
									? "cell"
									: "crosshair"
								: undefined,
							userSelect: "none",
						}}
						onPointerDown={onPointerDown}
						onPointerMove={onPointerMove}
						onPointerUp={onPointerUp}
						onPointerCancel={onPointerUp}
					>
						<svg
							viewBox={`0 0 ${INK_WIDTH} ${size.height * k}`}
							width={size.width}
							height={size.height}
							role="img"
							aria-label="Handwriting over the note"
							style={{
								position: "absolute",
								top: 0,
								left: 0,
								overflow: "visible",
								pointerEvents: "none",
							}}
						>
							<Strokes strokes={shown} live={live} />
						</svg>
					</div>,
					anchor,
				)}
			<AnimatePresence>
				{on && (
					<div
						key="pen-tools"
						className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center"
					>
						<motion.div
							{...surfaceMotion("below")}
							role="toolbar"
							aria-label="Pen tools"
							className="pointer-events-auto flex max-w-[calc(100vw-1rem)] items-center gap-1 overflow-x-auto rounded-2xl border border-separator bg-elevated p-1.5 shadow-floating [scrollbar-width:none]"
						>
							{choosingColor ? (
								<SwatchPicker
									label="Colour"
									size="sm"
									value={color}
									options={swatches}
									onChange={(option) => {
										setColor(option);
										if (tool === "eraser") setTool("pen");
										setChoosingColor(false);
									}}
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
											onPressedChange={() => setTool(id)}
										>
											<Icon />
										</Toggle>
									))}
									<Separator orientation="vertical" className="h-5" />
									<IconButton
										tier="canvas"
										label={`Colour: ${inkColorLabels[color]}`}
										onClick={() => setChoosingColor(true)}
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
									<Button
										variant="secondary"
										size={scale.text}
										onClick={() => setPenMode(false)}
									>
										Done
									</Button>
								</>
							)}
						</motion.div>
					</div>
				)}
			</AnimatePresence>
		</>
	);
}
