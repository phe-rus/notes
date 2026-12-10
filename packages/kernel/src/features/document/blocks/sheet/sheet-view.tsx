// biome-ignore-all lint/a11y: a spreadsheet grid is a custom widget; its roles and keys are handled by one native key listener.
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { PlusIcon } from "@passui/icons/plus";
import { cn } from "@passui/react/cn";
import {
	$getNodeByKey,
	type NodeKey,
	REDO_COMMAND,
	UNDO_COMMAND,
} from "lexical";
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { computeSheet, readNumber } from "../../../../utils/sheet";
import {
	FormulaHelp,
	insideCall,
	SheetToolbar,
	suggestionsFor,
} from "./sheet-bar";
import { SheetChart } from "./sheet-chart";
import {
	addressOf,
	autoSumRange,
	type ChartKind,
	chartData,
	clearRange,
	closeFormula,
	columnValues,
	DEFAULT_WIDTH,
	emptySheet,
	fillRange,
	formatShown,
	fromCsv,
	fromTsv,
	gridOf,
	hiddenRows,
	inRange,
	insertLines,
	letters,
	listAt,
	MAX_COLS,
	MAX_ROWS,
	moveFormula,
	type Pos,
	parseAddress,
	pasteGrid,
	type Range,
	ROW_HEIGHT,
	rangeLabel,
	rangeOf,
	removeLines,
	ruleStyle,
	type Sheet,
	type SheetCell,
	type SheetData,
	sheetFromGrid,
	sortRows,
	styleRange,
	toCsv,
	toTsv,
	withCell,
} from "./sheet-model";
import { $isSheetNode } from "./sheet-node";
import { FilterPanel, ListPanel, RulesPanel } from "./sheet-panels";

const HEAD_H = 26;
const ROWNUM_W = 46;
const OVERSCAN = 6;

type Edit = { row: number; col: number; text: string; from: "cell" | "bar" };

/** Where a sheet lives and how it is saved: inside a note as a block, or as the whole page of a sheet note. */
export type SheetHost = {
	data: SheetData;
	/** Changes the sheet from its latest data, so a quick second edit never works from a stale copy. */
	update: (change: (data: SheetData) => SheetData) => void;
	undo: () => void;
	redo: () => void;
};

export function SheetView({
	nodeKey,
	data,
}: {
	nodeKey: NodeKey;
	data: SheetData;
}) {
	const [maximized, setMaximized] = useState(false);
	useEffect(() => {
		if (!maximized) return;
		const onKey = (event: KeyboardEvent) => {
			if (
				event.key === "Escape" &&
				!(event.target as HTMLElement).closest("input")
			)
				setMaximized(false);
		};
		window.addEventListener("keydown", onKey);

		return () => window.removeEventListener("keydown", onKey);
	}, [maximized]);

	const [editor] = useLexicalComposerContext();
	const host: SheetHost = {
		data,
		update: (change) =>
			editor.update(() => {
				const node = $getNodeByKey(nodeKey);
				if ($isSheetNode(node)) node.setData(change(node.getLatest().__data));
			}),
		undo: () => editor.dispatchCommand(UNDO_COMMAND, undefined),
		redo: () => editor.dispatchCommand(REDO_COMMAND, undefined),
	};
	const grid = (
		<SheetGrid
			host={host}
			maximized={maximized}
			onMaximize={() => setMaximized((now) => !now)}
		/>
	);

	return (
		<div contentEditable={false} className="-mx-2 my-2 select-none font-sans">
			{maximized ? (
				<>
					<p className="px-2 text-caption text-label-secondary">
						Editing in full screen
					</p>
					{createPortal(
						<div className="fixed inset-3 z-60 overflow-hidden rounded-2xl border border-separator bg-paper shadow-2xl">
							{grid}
						</div>,
						document.body,
					)}
				</>
			) : (
				<div className="h-[min(64vh,34rem)] overflow-hidden rounded-xl border border-separator/70 bg-paper">
					{grid}
				</div>
			)}
		</div>
	);
}

/** The spreadsheet itself: toolbar, formula bar, grid and sheet tabs. It fills whatever holds it. */
export function SheetGrid({
	host,
	maximized = false,
	onMaximize,
}: {
	host: SheetHost;
	maximized?: boolean;
	onMaximize?: () => void;
}) {
	const { data } = host;
	const sheet = data.sheets[Math.min(data.active, data.sheets.length - 1)];
	// The host may be rebuilt every render; the handlers work from the newest one.
	const hostRef = useRef(host);
	hostRef.current = host;
	const [active, setActive] = useState<Pos>({ row: 0, col: 0 });
	const [anchor, setAnchor] = useState<Pos>({ row: 0, col: 0 });
	const [edit, setEdit] = useState<Edit | null>(null);
	const [caret, setCaret] = useState(0);
	const [choice, setChoice] = useState(0);
	const [view, setView] = useState({ top: 0, height: 400 });
	const [filling, setFilling] = useState<Range | null>(null);
	const [renaming, setRenaming] = useState<number | null>(null);
	const [panel, setPanel] = useState<"rules" | "list" | "filter" | null>(null);
	const [note, setNote] = useState("");
	const files = useRef<HTMLInputElement>(null);
	const [picker, setPicker] = useState<Pos | null>(null);
	const wrap = useRef<HTMLDivElement>(null);
	const scroller = useRef<HTMLDivElement>(null);
	const field = useRef<HTMLInputElement | null>(null);
	const clip = useRef<{ text: string; origin: Pos } | null>(null);
	const range = rangeOf(anchor, active);

	const cells = useMemo(() => gridOf(sheet), [sheet]);
	// Other sheets are read when a formula points into them (`Sheet2!B4`).
	const book = useMemo(
		() => ({
			...Object.fromEntries(
				data.sheets
					.filter((other) => other !== sheet)
					.map((other) => [other.name, gridOf(other)]),
			),
			[sheet.name]: cells,
		}),
		[data.sheets, sheet, cells],
	);
	const results = useMemo(() => computeSheet(cells, book), [cells, book]);
	const computed = useCallback(
		(r: number, c: number) => results[r]?.[c] ?? cells[r]?.[c] ?? "",
		[results, cells],
	);
	const shown = (r: number, c: number) =>
		formatShown(computed(r, c), sheet.cells[addressOf(r, c)], readNumber);

	// Rows a filter hides are left out of the layout: each shown row gets the next slot.
	const hidden = useMemo(() => hiddenRows(sheet, shown), [sheet, computed]);
	const rowMap = useMemo(() => {
		if (!hidden.size) return null;
		const rowAt: number[] = [];
		const slotOf = new Int32Array(sheet.rows);
		for (let r = 0; r < sheet.rows; r++) {
			if (hidden.has(r)) slotOf[r] = -1;
			else {
				slotOf[r] = rowAt.length;
				rowAt.push(r);
			}
		}

		return { rowAt, slotOf };
	}, [hidden, sheet.rows]);
	const slot = (r: number) => (rowMap ? rowMap.slotOf[r] : r);
	const totalSlots = rowMap ? rowMap.rowAt.length : sheet.rows;

	const offsets = useMemo(() => {
		const list: number[] = [];
		let x = 0;
		for (let c = 0; c < sheet.cols; c++) {
			list.push(x);
			x += sheet.widths[c] ?? DEFAULT_WIDTH;
		}

		return { list, total: x };
	}, [sheet.cols, sheet.widths]);
	const widthOf = (c: number) => sheet.widths[c] ?? DEFAULT_WIDTH;

	// What the page does to the block lives in this one latest-state box, for the native listeners.
	const live = useRef({
		sheet,
		active,
		anchor,
		range,
		edit,
		caret,
		choice,
		computed,
		cells,
		results,
		shown,
		data,
		rowMap,
	});
	live.current = {
		sheet,
		active,
		anchor,
		range,
		edit,
		caret,
		choice,
		computed,
		cells,
		results,
		shown,
		data,
		rowMap,
	};

	const setSheet = useCallback(
		(update: (current: Sheet) => Sheet) =>
			hostRef.current.update((d) => ({
				...d,
				sheets: d.sheets.map((s, i) => (i === d.active ? update(s) : s)),
			})),
		[],
	);

	const refocus = () =>
		requestAnimationFrame(() => wrap.current?.focus({ preventScroll: true }));
	const select = (to: Pos, extend = false) => {
		const s = live.current.sheet;
		const next = {
			row: Math.max(0, Math.min(MAX_ROWS - 1, to.row)),
			col: Math.max(0, Math.min(MAX_COLS - 1, to.col)),
		};
		if (next.row >= s.rows || next.col >= s.cols)
			setSheet((current) => ({
				...current,
				rows: Math.max(current.rows, Math.min(MAX_ROWS, next.row + 20)),
				cols: Math.max(current.cols, Math.min(MAX_COLS, next.col + 4)),
			}));
		setActive(next);
		if (!extend) setAnchor(next);
		// Keep the cell in view.
		const box = scroller.current;
		if (box) {
			const top =
				(live.current.rowMap?.slotOf[next.row] ?? next.row) * ROW_HEIGHT;
			const frozen = s.frozenRows * ROW_HEIGHT;
			if (next.row >= s.frozenRows) {
				if (top - frozen < box.scrollTop) box.scrollTop = top - frozen;
				else if (top + ROW_HEIGHT + HEAD_H > box.scrollTop + box.clientHeight)
					box.scrollTop = top + ROW_HEIGHT + HEAD_H - box.clientHeight;
			}
			const left = offsets.list[next.col] ?? 0;
			const right = left + widthOf(next.col);
			if (next.col >= s.frozenCols) {
				if (left < box.scrollLeft) box.scrollLeft = left;
				else if (right + ROWNUM_W > box.scrollLeft + box.clientWidth)
					box.scrollLeft = right + ROWNUM_W - box.clientWidth;
			}
		}
	};

	const startEdit = (
		row: number,
		col: number,
		text?: string,
		from: Edit["from"] = "cell",
	) => {
		const raw = live.current.sheet.cells[addressOf(row, col)]?.v ?? "";
		const value = text ?? raw;
		setEdit({ row, col, text: value, from });
		setCaret(value.length);
		setChoice(0);
	};
	const finish = (move?: { row: number; col: number }) => {
		const current = live.current.edit;
		if (!current) return;
		const old =
			live.current.sheet.cells[addressOf(current.row, current.col)]?.v ?? "";
		// A formula left open is closed for you: =SUM(D2:D3 becomes =SUM(D2:D3).
		const text = closeFormula(current.text);
		if (text !== old)
			setSheet((s) => withCell(s, current.row, current.col, { v: text }));
		setEdit(null);
		if (move)
			select({ row: current.row + move.row, col: current.col + move.col });
		refocus();
	};
	const cancel = () => {
		setEdit(null);
		refocus();
	};

	// A cell's own input takes focus when editing starts there.
	useLayoutEffect(() => {
		if (!edit) return;
		const input = field.current;
		if (input && document.activeElement !== input && edit.from === "cell") {
			input.focus();
			input.setSelectionRange(edit.text.length, edit.text.length);
		}
	}, [edit?.row, edit?.col, edit]);

	const actions = {
		style: (patch: Partial<SheetCell>) =>
			setSheet((s) => styleRange(s, live.current.range, patch)),
		sort: (direction: 1 | -1) => {
			const { range: r, sheet: s, active: a } = live.current;
			const whole: Range =
				r.r0 === r.r1 && r.c0 === r.c1
					? { r0: 0, r1: s.rows - 1, c0: 0, c1: s.cols - 1 }
					: r;
			setSheet((current) =>
				sortRows(current, whole, a.col, direction, live.current.computed),
			);
		},
		autosum: () => {
			const { active: a, sheet: s, computed: c } = live.current;
			const where = autoSumRange(s, c, a);
			if (where)
				setSheet((current) =>
					withCell(current, a.row, a.col, { v: `=SUM(${where})` }),
				);
			else startEdit(a.row, a.col, "=SUM(");
		},
		insertLine: (axis: "row" | "col", after: boolean) => {
			const { range: r } = live.current;
			const at =
				axis === "row" ? (after ? r.r1 + 1 : r.r0) : after ? r.c1 + 1 : r.c0;
			const count = axis === "row" ? r.r1 - r.r0 + 1 : r.c1 - r.c0 + 1;
			setSheet((s) => insertLines(s, axis, at, count));
		},
		removeLine: (axis: "row" | "col") => {
			const { range: r } = live.current;
			const at = axis === "row" ? r.r0 : r.c0;
			const count = axis === "row" ? r.r1 - r.r0 + 1 : r.c1 - r.c0 + 1;
			setSheet((s) => removeLines(s, axis, at, count));
			select({
				row: Math.min(
					live.current.active.row,
					Math.max(0, live.current.sheet.rows - count - 1),
				),
				col: live.current.active.col,
			});
		},
		freeze: () =>
			setSheet((s) => ({ ...s, frozenRows: s.frozenRows > 0 ? 0 : 1 })),
		undo: () => hostRef.current.undo(),
		redo: () => hostRef.current.redo(),
		maximize: onMaximize,
		panel: (which: "rules" | "list") => setPanel(which),
		filter: () => setPanel("filter"),
		copyCsv: () => {
			const { sheet: s, shown: look } = live.current;
			let rows = 0;
			let cols = 0;
			for (const address of Object.keys(s.cells)) {
				const at = parseAddress(address);
				if (at && s.cells[address].v !== "") {
					rows = Math.max(rows, at.row + 1);
					cols = Math.max(cols, at.col + 1);
				}
			}
			const grid = Array.from({ length: rows }, (_, r) =>
				Array.from({ length: cols }, (_, c) => look(r, c)),
			);
			void navigator.clipboard
				.writeText(toCsv(grid))
				.then(() => setNote("Copied the sheet as CSV"))
				.catch(() => setNote("Could not copy"));
			setTimeout(() => setNote(""), 2500);
		},
		importCsv: () => files.current?.click(),
		chart: (kind: ChartKind) => {
			const { range: r, sheet: s } = live.current;
			// One cell selected: chart the whole block of data around it, from the top-left.
			const used = Object.keys(s.cells)
				.map((a) => parseAddress(a))
				.filter((p): p is Pos => p !== null);
			const single = r.r0 === r.r1 && r.c0 === r.c1;
			const range: Range = single
				? {
						r0: 0,
						c0: 0,
						r1: Math.max(0, ...used.map((p) => p.row)),
						c1: Math.max(0, ...used.map((p) => p.col)),
					}
				: r;
			setSheet((current) => ({
				...current,
				charts: [
					...(current.charts ?? []),
					{
						id: `chart-${Date.now()}`,
						kind,
						title: rangeLabel(range),
						...range,
					},
				],
			}));
		},
	};
	const act = useRef(actions);
	act.current = actions;

	// The page's own keys would act on the note, not the sheet, so nothing typed here leaves the block.
	useEffect(() => {
		const el = wrap.current;
		if (!el) return;
		const stop = (event: Event) => event.stopPropagation();
		const names = [
			"keyup",
			"keypress",
			"beforeinput",
			"compositionstart",
			"compositionend",
			"cut",
			"copy",
			"paste",
		] as const;
		for (const name of names) el.addEventListener(name, stop);

		const keydown = (event: KeyboardEvent) => {
			event.stopPropagation();
			// Typing in the rule panel, the sheet name or a chart title is not typing in a cell.
			if (
				(event.target as HTMLElement).closest(
					"[data-sheet-panel], [role=tablist]",
				)
			)
				return;
			const s = live.current;
			const mod = event.metaKey || event.ctrlKey;
			const typing = s.edit;
			const choices = typing ? suggestionsFor(typing.text, s.caret).items : [];

			if (typing) {
				if (
					choices.length &&
					(event.key === "ArrowDown" || event.key === "ArrowUp")
				) {
					event.preventDefault();
					setChoice(
						(n) =>
							(n + (event.key === "ArrowDown" ? 1 : choices.length - 1)) %
							choices.length,
					);
					return;
				}
				if (choices.length && (event.key === "Tab" || event.key === "Enter")) {
					event.preventDefault();
					pickFunction(choices[Math.min(s.choice, choices.length - 1)].name);
					return;
				}
				if (event.key === "Enter") {
					event.preventDefault();
					finish({ row: event.shiftKey ? -1 : 1, col: 0 });
				} else if (event.key === "Tab") {
					event.preventDefault();
					finish({ row: 0, col: event.shiftKey ? -1 : 1 });
				} else if (event.key === "Escape") {
					event.preventDefault();
					cancel();
				}
				return;
			}

			const { active: a, range: r } = s;
			const extend = event.shiftKey;
			const jump = (row: number, col: number, dr: number, dc: number) => {
				// Ctrl+arrow runs to the end of the filled block, as in any spreadsheet.
				const filled = (rr: number, cc: number) => s.computed(rr, cc) !== "";
				let rr = row;
				let cc = col;
				const inside = () =>
					rr >= 0 && cc >= 0 && rr < s.sheet.rows && cc < s.sheet.cols;
				if (filled(rr + dr, cc + dc)) {
					while (
						inside() &&
						filled(rr + dr, cc + dc) &&
						rr + dr >= 0 &&
						cc + dc >= 0 &&
						rr + dr < s.sheet.rows &&
						cc + dc < s.sheet.cols
					) {
						rr += dr;
						cc += dc;
					}
				} else {
					rr += dr;
					cc += dc;
					while (
						inside() &&
						!filled(rr, cc) &&
						rr + dr >= 0 &&
						cc + dc >= 0 &&
						rr + dr < s.sheet.rows &&
						cc + dc < s.sheet.cols
					) {
						rr += dr;
						cc += dc;
					}
				}

				return {
					row: Math.max(0, Math.min(s.sheet.rows - 1, rr)),
					col: Math.max(0, Math.min(s.sheet.cols - 1, cc)),
				};
			};
			// Up and down skip the rows a filter hides.
			const stepRow = (row: number, d: number) => {
				let r = row + d;
				while (
					d !== 0 &&
					s.rowMap &&
					r >= 0 &&
					r < s.sheet.rows &&
					s.rowMap.slotOf[r] < 0
				)
					r += d;

				return r < 0 ? row : r;
			};
			const arrow: Record<string, [number, number]> = {
				ArrowUp: [-1, 0],
				ArrowDown: [1, 0],
				ArrowLeft: [0, -1],
				ArrowRight: [0, 1],
			};
			if (arrow[event.key]) {
				event.preventDefault();
				const [dr, dc] = arrow[event.key];
				const from = extend
					? {
							row:
								s.anchor.row === a.row && s.anchor.col === a.col
									? a.row
									: a.row,
							col: a.col,
						}
					: a;
				select(
					mod
						? jump(from.row, from.col, dr, dc)
						: { row: stepRow(a.row, dr), col: a.col + dc },
					extend,
				);
			} else if (event.key === "Tab") {
				event.preventDefault();
				select({ row: a.row, col: a.col + (extend ? -1 : 1) });
			} else if (event.key === "Enter") {
				event.preventDefault();
				if (extend) select({ row: a.row - 1, col: a.col });
				else startEdit(a.row, a.col);
			} else if (event.key === "F2") {
				event.preventDefault();
				startEdit(a.row, a.col);
			} else if (event.key === "Home") {
				event.preventDefault();
				select({ row: mod ? 0 : a.row, col: 0 }, extend);
			} else if (event.key === "Delete" || event.key === "Backspace") {
				event.preventDefault();
				setSheet((current) => clearRange(current, r));
			} else if (mod && event.key.toLowerCase() === "a") {
				event.preventDefault();
				setAnchor({ row: 0, col: 0 });
				setActive({ row: s.sheet.rows - 1, col: s.sheet.cols - 1 });
			} else if (mod && event.key.toLowerCase() === "z") {
				event.preventDefault();
				act.current[event.shiftKey ? "redo" : "undo"]();
			} else if (mod && event.key.toLowerCase() === "y") {
				event.preventDefault();
				act.current.redo();
			} else if (mod && event.key.toLowerCase() === "b") {
				event.preventDefault();
				act.current.style({
					bold: !s.sheet.cells[addressOf(a.row, a.col)]?.bold,
				});
			} else if (mod && event.key.toLowerCase() === "i") {
				event.preventDefault();
				act.current.style({
					italic: !s.sheet.cells[addressOf(a.row, a.col)]?.italic,
				});
			} else if (!mod && !event.altKey && event.key.length === 1) {
				// Typing over a cell replaces what it held.
				event.preventDefault();
				startEdit(a.row, a.col, event.key);
			}
		};

		const copy = (event: ClipboardEvent, cut: boolean) => {
			if (live.current.edit) return;
			event.preventDefault();
			const { range: r, sheet: s } = live.current;
			const text = toTsv(s, r);
			event.clipboardData?.setData("text/plain", text);
			clip.current = { text, origin: { row: r.r0, col: r.c0 } };
			if (cut) setSheet((current) => clearRange(current, r));
		};
		const paste = (event: ClipboardEvent) => {
			if (live.current.edit) return;
			event.preventDefault();
			const text = event.clipboardData?.getData("text/plain") ?? "";
			if (!text) return;
			const { active: a } = live.current;
			let values = fromTsv(text);
			// Our own copy carries formulas along: their references move with them.
			if (clip.current && clip.current.text === text.replace(/\r/g, ""))
				values = values.map((line, r) =>
					line.map((value, c) =>
						moveFormula(
							value,
							a.row + r - (clip.current as { origin: Pos }).origin.row - r,
							a.col + c - (clip.current as { origin: Pos }).origin.col - c,
						),
					),
				);
			setSheet((current) => pasteGrid(current, a, values));
			setAnchor(a);
			setActive({
				row: a.row + values.length - 1,
				col: a.col + Math.max(...values.map((l) => l.length)) - 1,
			});
		};
		const onCopy = (event: Event) => copy(event as ClipboardEvent, false);
		const onCut = (event: Event) => copy(event as ClipboardEvent, true);
		const onPaste = (event: Event) => paste(event as ClipboardEvent);
		el.addEventListener("keydown", keydown);
		el.addEventListener("copy", onCopy);
		el.addEventListener("cut", onCut);
		el.addEventListener("paste", onPaste);

		return () => {
			for (const name of names) el.removeEventListener(name, stop);
			el.removeEventListener("keydown", keydown);
			el.removeEventListener("copy", onCopy);
			el.removeEventListener("cut", onCut);
			el.removeEventListener("paste", onPaste);
		};
	}, []);

	/** Completes the function being typed: the name and an opening bracket. */
	const pickFunction = (name: string) => {
		const current = live.current.edit;
		if (!current) return;
		const { start, word } = suggestionsFor(current.text, live.current.caret);
		const text = `${current.text.slice(0, start)}${name}(${current.text.slice(start + word.length)}`;
		const at = start + name.length + 1;
		setEdit({ ...current, text });
		setCaret(at);
		setChoice(0);
		requestAnimationFrame(() => {
			field.current?.focus();
			field.current?.setSelectionRange(at, at);
		});
	};

	// Clicking a cell while a formula is being written puts its name in, as a spreadsheet does.
	const dragging = useRef<"select" | null>(null);
	const onCellDown = (event: React.MouseEvent, row: number, col: number) => {
		const e = live.current.edit;
		if (e) {
			const before = e.text.slice(0, live.current.caret);
			if (e.text.startsWith("=") && /[=(,+\-*/^&<>;:\s]$/.test(before)) {
				event.preventDefault();
				const name = addressOf(row, col);
				const text = before + name + e.text.slice(live.current.caret);
				setEdit({ ...e, text });
				setCaret(before.length + name.length);
				requestAnimationFrame(() => field.current?.focus());
				return;
			}
			finish();
		}
		if (event.button !== 0) return;
		event.preventDefault();
		wrap.current?.focus({ preventScroll: true });
		if (event.shiftKey) setActive({ row, col });
		else {
			setAnchor({ row, col });
			setActive({ row, col });
		}
		dragging.current = "select";
	};
	useEffect(() => {
		const move = (event: MouseEvent) => {
			if (!dragging.current && !filling) return;
			const hit = document
				.elementsFromPoint(event.clientX, event.clientY)
				.find((el) => (el as HTMLElement).dataset?.c !== undefined) as
				| HTMLElement
				| undefined;
			if (!hit || !wrap.current?.contains(hit)) return;
			const at = { row: Number(hit.dataset.r), col: Number(hit.dataset.c) };
			if (dragging.current) setActive(at);
			else if (filling) {
				const s = live.current.range;
				setFilling({
					r0: s.r0,
					c0: s.c0,
					r1: Math.max(s.r1, at.row),
					c1: Math.max(s.c1, at.col),
				});
			}
		};
		const up = () => {
			dragging.current = null;
			if (filling) {
				const source = live.current.range;
				const target = filling;
				setFilling(null);
				// Drag down fills down, drag across fills across, whichever went further.
				const down = target.r1 - source.r1 >= target.c1 - source.c1;
				const area: Range = down
					? { ...source, r1: target.r1 }
					: { ...source, c1: target.c1 };
				setSheet((s) => fillRange(s, source, area));
				setAnchor({ row: area.r0, col: area.c0 });
				setActive({ row: area.r1, col: area.c1 });
			}
		};
		window.addEventListener("mousemove", move);
		window.addEventListener("mouseup", up);

		return () => {
			window.removeEventListener("mousemove", move);
			window.removeEventListener("mouseup", up);
		};
	}, [filling, setSheet]);

	const resize = (event: React.MouseEvent, col: number) => {
		event.preventDefault();
		event.stopPropagation();
		const startX = event.clientX;
		const start = widthOf(col);
		let last = start;
		const move = (e: MouseEvent) => {
			last = Math.max(36, Math.min(600, start + e.clientX - startX));
			scroller.current?.style.setProperty(`--w${col}`, `${last}px`);
		};
		const up = () => {
			window.removeEventListener("mousemove", move);
			window.removeEventListener("mouseup", up);
			scroller.current?.style.removeProperty(`--w${col}`);
			setSheet((s) => ({ ...s, widths: { ...s.widths, [col]: last } }));
		};
		window.addEventListener("mousemove", move);
		window.addEventListener("mouseup", up);
	};

	useLayoutEffect(() => {
		const box = scroller.current;
		if (!box) return;
		const measure = () =>
			setView((v) =>
				v.height === box.clientHeight ? v : { ...v, height: box.clientHeight },
			);
		measure();
		const watcher = new ResizeObserver(measure);
		watcher.observe(box);

		return () => watcher.disconnect();
	}, []);

	const first = Math.max(
		sheet.frozenRows,
		Math.floor(view.top / ROW_HEIGHT) - OVERSCAN,
	);
	const last = Math.min(
		totalSlots - 1,
		first + Math.ceil(view.height / ROW_HEIGHT) + OVERSCAN * 2,
	);
	const rowsToDraw: number[] = [];
	for (let s = first; s <= last; s++)
		rowsToDraw.push(rowMap ? rowMap.rowAt[s] : s);
	const frozenRows = Array.from(
		{ length: Math.min(sheet.frozenRows, sheet.rows) },
		(_, r) => r,
	);
	const frozenLeft = (c: number) => ROWNUM_W + (offsets.list[c] ?? 0);

	const selected = rangeLabel(range);
	const activeCell = sheet.cells[addressOf(active.row, active.col)];
	const typed = edit ? edit.text : (activeCell?.v ?? "");
	const live_result = edit?.text.startsWith("=")
		? (() => {
				const probe = cells.map((line) => [...line]);
				if (probe[edit.row]) probe[edit.row][edit.col] = edit.text;

				return computeSheet(probe, book)[edit.row]?.[edit.col] ?? null;
			})()
		: null;
	const helping = edit?.text.startsWith("=") ?? false;

	const renderCell = (r: number, c: number) => {
		const address = addressOf(r, c);
		const cell = sheet.cells[address];
		const text = shown(r, c);
		const isActive = r === active.row && c === active.col;
		const inside = inRange(range, r, c);
		const editing = edit && edit.row === r && edit.col === c;
		const isError = /^#[A-Z/0!?]+$/.test(text);
		const numeric =
			/^[^a-z]*\d[\d,.]*\s?%?(?:\s[A-Z]{3})?$/i.test(text) ||
			(cell?.format && cell.format !== "text" && cell.format !== "auto");
		const align = cell?.align ?? (numeric && !isError ? "right" : "left");
		const stuck = c < sheet.frozenCols;
		const marked = ruleStyle(sheet.rules, r, c, text);
		const choices = isActive && !editing ? listAt(sheet.lists, r, c) : null;

		return (
			<div
				key={c}
				role="gridcell"
				aria-selected={inside}
				data-r={r}
				data-c={c}
				onMouseDown={(event) => onCellDown(event, r, c)}
				onDoubleClick={() => startEdit(r, c)}
				className={cn(
					"relative shrink-0 truncate border-b border-r border-separator/50 bg-paper px-1.5 text-footnote",
					inside && !isActive && "bg-accent/10",
					isError && "text-danger",
					stuck && "sticky z-10",
				)}
				style={{
					width: `var(--w${c}, ${widthOf(c)}px)`,
					height: ROW_HEIGHT,
					lineHeight: `${ROW_HEIGHT - 1}px`,
					textAlign: align,
					fontWeight: cell?.bold ? 600 : undefined,
					fontStyle: cell?.italic ? "italic" : undefined,
					color: isError ? undefined : (marked?.color ?? cell?.color),
					background:
						(marked?.fill ?? cell?.fill) && !(inside && !isActive)
							? (marked?.fill ?? cell?.fill)
							: undefined,
					left: stuck ? frozenLeft(c) : undefined,
				}}
			>
				{editing ? null : text}
				{r === 0 && sheet.filters?.[c] && (
					<span
						aria-hidden
						className="pointer-events-none absolute inset-y-0 right-1 grid place-items-center text-[9px] text-accent"
					>
						▼
					</span>
				)}
				{choices && (
					<button
						type="button"
						aria-label="Choose from the list"
						onMouseDown={(event) => {
							event.preventDefault();
							event.stopPropagation();
							setPicker((now) => (now ? null : { row: r, col: c }));
						}}
						className="absolute inset-y-0.5 right-0.5 z-20 grid w-5 place-items-center rounded bg-paper/90 text-label-secondary hover:bg-fill"
					>
						<span aria-hidden className="text-[9px]">
							▼
						</span>
					</button>
				)}
				{isActive && (
					<span
						aria-hidden
						className="pointer-events-none absolute inset-0 border-2 border-accent"
					/>
				)}
				{inside && r === range.r1 && c === range.c1 && !edit && (
					<span
						aria-hidden
						data-fill-handle
						onMouseDown={(event) => {
							event.preventDefault();
							event.stopPropagation();
							setFilling({ ...range });
						}}
						className="absolute -bottom-1 -right-1 z-20 size-2.5 cursor-crosshair rounded-[2px] border border-paper bg-accent"
					/>
				)}
				{editing && (
					<input
						ref={(node) => {
							field.current = node;
						}}
						aria-label={`Cell ${address}`}
						value={edit.text}
						spellCheck={false}
						autoComplete="off"
						onChange={(event) => {
							setEdit({ ...edit, text: event.target.value });
							setCaret(
								event.target.selectionStart ?? event.target.value.length,
							);
							setChoice(0);
						}}
						onSelect={(event) =>
							setCaret((event.target as HTMLInputElement).selectionStart ?? 0)
						}
						onBlur={(event) => {
							// Moving to the formula bar or its help keeps the edit; anywhere else ends it.
							const next = event.relatedTarget as HTMLElement | null;
							if (next?.closest("[data-sheet-bar], [data-sheet-help]")) return;
							if (live.current.edit) finish();
						}}
						className="absolute inset-0 z-30 w-full border-2 border-accent bg-paper px-1.5 text-footnote outline-none"
						style={{ textAlign: align === "right" ? "right" : "left" }}
					/>
				)}
			</div>
		);
	};

	const renderRow = (r: number, stuck: boolean) => (
		<div
			key={r}
			role="row"
			className={cn("flex", stuck ? "sticky z-20" : "absolute left-0")}
			style={{
				height: ROW_HEIGHT,
				width: offsets.total + ROWNUM_W,
				top: HEAD_H + slot(r) * ROW_HEIGHT,
			}}
		>
			<div
				onMouseDown={(event) => {
					event.preventDefault();
					if (edit) finish();
					wrap.current?.focus({ preventScroll: true });
					setAnchor({ row: r, col: 0 });
					setActive({ row: r, col: sheet.cols - 1 });
				}}
				className={cn(
					"sticky left-0 z-20 shrink-0 cursor-default border-b border-r border-separator/60 bg-fill text-center text-caption text-label-secondary",
					r >= range.r0 && r <= range.r1 && "bg-accent/15 text-accent-text",
				)}
				style={{
					width: ROWNUM_W,
					height: ROW_HEIGHT,
					lineHeight: `${ROW_HEIGHT - 1}px`,
				}}
			>
				{r + 1}
			</div>
			{Array.from({ length: sheet.cols }, (_, c) => renderCell(r, c))}
		</div>
	);

	const setData = (update: (d: SheetData) => SheetData) =>
		hostRef.current.update(update);
	const pad = filling ? { top: filling.r0, bottom: filling.r1 } : null;
	void pad;

	return (
		<div
			ref={wrap}
			tabIndex={0}
			data-sheet
			role="grid"
			aria-label={`Spreadsheet, sheet ${sheet.name}`}
			aria-rowcount={sheet.rows}
			aria-colcount={sheet.cols}
			className="flex h-full min-h-0 flex-col outline-none"
		>
			<SheetToolbar
				cell={activeCell}
				frozen={sheet.frozenRows > 0}
				maximized={maximized}
				actions={actions}
			/>
			<div
				data-sheet-bar
				className="relative flex items-center gap-2 border-b border-separator/60 px-2 py-1"
			>
				<span
					aria-label="Selected cells"
					className="min-w-14 rounded-md bg-fill px-2 py-0.5 text-center font-mono text-caption text-label-secondary"
				>
					{selected}
				</span>
				<span
					aria-hidden
					className="font-serif text-footnote italic text-label-tertiary"
				>
					fx
				</span>
				<input
					aria-label="Formula bar"
					value={typed}
					spellCheck={false}
					autoComplete="off"
					placeholder="Type a value, or = to calculate"
					onFocus={() => {
						if (!live.current.edit)
							startEdit(active.row, active.col, undefined, "bar");
					}}
					onChange={(event) => {
						const current = live.current.edit ?? {
							row: active.row,
							col: active.col,
							from: "bar" as const,
						};
						setEdit({ ...current, from: "bar", text: event.target.value });
						setCaret(event.target.selectionStart ?? event.target.value.length);
						setChoice(0);
					}}
					onSelect={(event) =>
						setCaret((event.target as HTMLInputElement).selectionStart ?? 0)
					}
					onKeyDown={(event) => {
						const choicesNow = edit
							? suggestionsFor(edit.text, caret).items
							: [];
						if (
							choicesNow.length &&
							(event.key === "ArrowDown" || event.key === "ArrowUp")
						) {
							event.preventDefault();
							setChoice(
								(n) =>
									(n +
										(event.key === "ArrowDown" ? 1 : choicesNow.length - 1)) %
									choicesNow.length,
							);
						} else if (
							choicesNow.length &&
							(event.key === "Tab" || event.key === "Enter")
						) {
							event.preventDefault();
							pickFunction(
								choicesNow[Math.min(choice, choicesNow.length - 1)].name,
							);
						} else if (event.key === "Enter") {
							event.preventDefault();
							finish({ row: 1, col: 0 });
						} else if (event.key === "Escape") {
							event.preventDefault();
							cancel();
						}
					}}
					onBlur={(event) => {
						const next = event.relatedTarget as HTMLElement | null;
						if (next?.closest("[data-sheet-help]")) return;
						// Clicking a cell to build a formula must not end the edit.
						if (
							live.current.edit?.from === "bar" &&
							!next?.closest("[data-sheet]")
						)
							finish();
					}}
					ref={(node) => {
						if (edit?.from === "bar") field.current = node;
					}}
					className="min-w-0 grow rounded-md bg-transparent px-1 font-mono text-footnote outline-none"
				/>
				{helping && (
					<FormulaHelp
						text={edit?.text ?? ""}
						caret={caret}
						choice={choice}
						result={live_result}
						onPick={(item) => pickFunction(item.name)}
					/>
				)}
			</div>

			<div
				ref={scroller}
				className="relative min-h-0 grow overflow-auto"
				onScroll={(event) =>
					setView((v) => ({
						...v,
						top: (event.target as HTMLElement).scrollTop,
					}))
				}
			>
				<div
					style={{
						width: offsets.total + ROWNUM_W,
						height: HEAD_H + totalSlots * ROW_HEIGHT,
						position: "relative",
					}}
				>
					<div
						role="row"
						className="sticky top-0 z-30 flex bg-fill"
						style={{ height: HEAD_H, width: offsets.total + ROWNUM_W }}
					>
						<div
							onMouseDown={(event) => {
								event.preventDefault();
								wrap.current?.focus({ preventScroll: true });
								setAnchor({ row: 0, col: 0 });
								setActive({ row: sheet.rows - 1, col: sheet.cols - 1 });
							}}
							className="sticky left-0 z-40 shrink-0 border-b border-r border-separator/60 bg-fill"
							style={{ width: ROWNUM_W, height: HEAD_H }}
						/>
						{Array.from({ length: sheet.cols }, (_, c) => (
							<div
								key={c}
								role="columnheader"
								onMouseDown={(event) => {
									event.preventDefault();
									if (edit) finish();
									wrap.current?.focus({ preventScroll: true });
									setAnchor({ row: 0, col: c });
									setActive({ row: sheet.rows - 1, col: c });
								}}
								className={cn(
									"relative shrink-0 cursor-default border-b border-r border-separator/60 bg-fill text-center text-caption text-label-secondary",
									c >= range.c0 &&
										c <= range.c1 &&
										"bg-accent/15 text-accent-text",
									c < sheet.frozenCols && "sticky z-40",
								)}
								style={{
									width: `var(--w${c}, ${widthOf(c)}px)`,
									height: HEAD_H,
									lineHeight: `${HEAD_H - 1}px`,
									left: c < sheet.frozenCols ? frozenLeft(c) : undefined,
								}}
							>
								{letters(c)}
								<span
									aria-hidden
									onMouseDown={(event) => resize(event, c)}
									onDoubleClick={() =>
										setSheet((s) => {
											const widest = Math.max(
												DEFAULT_WIDTH / 2,
												...Array.from(
													{ length: s.rows },
													(_, r) =>
														(live.current.shown(r, c) || "").length * 7.4 + 18,
												),
											);

											return {
												...s,
												widths: {
													...s.widths,
													[c]: Math.min(420, Math.round(widest)),
												},
											};
										})
									}
									className="absolute inset-y-0 -right-1 z-10 w-2 cursor-col-resize hover:bg-accent/40"
								/>
							</div>
						))}
					</div>
					{frozenRows.map((r) => renderRow(r, true))}
					{rowsToDraw.map((r) => renderRow(r, false))}
					{picker && listAt(sheet.lists, picker.row, picker.col) && (
						<ul
							role="listbox"
							className="absolute z-40 m-0 min-w-32 list-none rounded-lg border border-separator bg-paper py-1 text-footnote shadow-lg"
							style={{
								top: HEAD_H + (slot(picker.row) + 1) * ROW_HEIGHT,
								left: ROWNUM_W + (offsets.list[picker.col] ?? 0),
							}}
						>
							{listAt(sheet.lists, picker.row, picker.col)?.map((item) => (
								<li key={item} role="option" aria-selected={false}>
									<button
										type="button"
										onMouseDown={(event) => {
											event.preventDefault();
											setSheet((s) =>
												withCell(s, picker.row, picker.col, { v: item }),
											);
											setPicker(null);
											refocus();
										}}
										className="block w-full px-3 py-1 text-start hover:bg-fill"
									>
										{item}
									</button>
								</li>
							))}
						</ul>
					)}
					{filling && (
						<div
							aria-hidden
							className="pointer-events-none absolute z-30 border-2 border-dashed border-accent"
							style={{
								top: HEAD_H + slot(range.r0) * ROW_HEIGHT,
								left: ROWNUM_W + (offsets.list[range.c0] ?? 0),
								height: (filling.r1 - range.r0 + 1) * ROW_HEIGHT,
								width:
									(offsets.list[Math.min(filling.c1, sheet.cols - 1)] ?? 0) +
									widthOf(Math.min(filling.c1, sheet.cols - 1)) -
									(offsets.list[range.c0] ?? 0),
							}}
						/>
					)}
				</div>
			</div>

			{panel === "rules" && (
				<RulesPanel
					range={range}
					rules={sheet.rules ?? []}
					onChange={(rules) => setSheet((s) => ({ ...s, rules }))}
					onClose={() => {
						setPanel(null);
						refocus();
					}}
				/>
			)}
			{panel === "list" && (
				<ListPanel
					range={range}
					current={
						sheet.lists?.find(
							(l) =>
								l.r0 === range.r0 &&
								l.c0 === range.c0 &&
								l.r1 === range.r1 &&
								l.c1 === range.c1,
						) ?? null
					}
					onApply={(items) =>
						setSheet((s) => {
							const rest = (s.lists ?? []).filter(
								(l) =>
									!(
										l.r0 === range.r0 &&
										l.c0 === range.c0 &&
										l.r1 === range.r1 &&
										l.c1 === range.c1
									),
							);

							return {
								...s,
								lists: items ? [...rest, { ...range, items }] : rest,
							};
						})
					}
					onClose={() => {
						setPanel(null);
						refocus();
					}}
				/>
			)}
			{panel === "filter" && (
				<FilterPanel
					key={active.col}
					column={letters(active.col)}
					values={columnValues(sheet, active.col, shown)}
					allow={sheet.filters?.[active.col]}
					onApply={(allow) =>
						setSheet((s) => {
							const next = { ...(s.filters ?? {}) };
							if (allow) next[active.col] = allow;
							else delete next[active.col];

							return {
								...s,
								filters: Object.keys(next).length ? next : undefined,
							};
						})
					}
					onClose={() => {
						setPanel(null);
						refocus();
					}}
				/>
			)}
			<input
				ref={files}
				type="file"
				accept=".csv,.tsv,.txt,text/csv,text/plain"
				className="hidden"
				aria-label="Import a CSV file"
				onChange={async (event) => {
					const file = event.target.files?.[0];
					event.target.value = "";
					if (!file) return;
					const rows = fromCsv(await file.text());
					const name =
						file.name.replace(/\.[^.]+$/, "").slice(0, 24) || "Imported";
					setData((d) => ({
						...d,
						sheets: [...d.sheets, sheetFromGrid(name, rows)],
						active: d.sheets.length,
					}));
					setActive({ row: 0, col: 0 });
					setAnchor({ row: 0, col: 0 });
					setNote(`Imported ${rows.length} rows`);
					setTimeout(() => setNote(""), 2500);
				}}
			/>
			{(sheet.charts?.length ?? 0) > 0 && (
				<div
					data-sheet-panel
					className="flex h-60 shrink-0 gap-3 overflow-x-auto border-t border-separator/60 bg-fill/30 p-2"
				>
					{sheet.charts?.map((chart) => (
						<figure
							key={chart.id}
							className="flex h-full w-[22rem] shrink-0 flex-col rounded-xl border border-separator/70 bg-paper p-2"
						>
							<figcaption className="flex items-center gap-1 text-caption text-label-secondary">
								<input
									aria-label="Chart title"
									value={chart.title}
									onChange={(event) =>
										setSheet((s) => ({
											...s,
											charts: s.charts?.map((x) =>
												x.id === chart.id
													? { ...x, title: event.target.value }
													: x,
											),
										}))
									}
									className="min-w-0 grow bg-transparent font-medium outline-none"
								/>
								<button
									type="button"
									aria-label="Remove chart"
									onClick={() =>
										setSheet((s) => ({
											...s,
											charts: s.charts?.filter((x) => x.id !== chart.id),
										}))
									}
									className="grid size-5 place-items-center rounded hover:bg-fill"
								>
									×
								</button>
							</figcaption>
							<div className="min-h-0 grow">
								<SheetChart
									kind={chart.kind}
									data={chartData(chart, computed)}
								/>
							</div>
						</figure>
					))}
				</div>
			)}
			<div
				role="tablist"
				aria-label="Sheets"
				className="flex items-center gap-1 border-t border-separator/60 px-2 py-1"
			>
				{data.sheets.map((s, index) =>
					renaming === index ? (
						<input
							key={`rename-${index}`}
							aria-label="Sheet name"
							ref={(node) => node?.focus()}
							defaultValue={s.name}
							onBlur={(event) => {
								const name = event.target.value.trim();
								if (name)
									setData((d) => ({
										...d,
										sheets: d.sheets.map((x, i) =>
											i === index ? { ...x, name } : x,
										),
									}));
								setRenaming(null);
							}}
							onKeyDown={(event) => {
								if (event.key === "Enter")
									(event.target as HTMLInputElement).blur();
								else if (event.key === "Escape") setRenaming(null);
								event.stopPropagation();
							}}
							className="w-24 rounded-md border border-accent bg-paper px-2 py-0.5 text-caption outline-none"
						/>
					) : (
						<button
							key={`${s.name}-${index}`}
							type="button"
							role="tab"
							aria-selected={index === data.active}
							onClick={() => {
								if (edit) finish();
								setData((d) => ({ ...d, active: index }));
								setActive({ row: 0, col: 0 });
								setAnchor({ row: 0, col: 0 });
							}}
							onDoubleClick={() => setRenaming(index)}
							className={cn(
								"rounded-md px-2.5 py-0.5 text-caption",
								index === data.active
									? "bg-accent/15 font-medium text-accent-text"
									: "text-label-secondary hover:bg-fill",
							)}
						>
							{s.name}
						</button>
					),
				)}
				<button
					type="button"
					aria-label="Add a sheet"
					onClick={() =>
						setData((d) => ({
							...d,
							sheets: [...d.sheets, emptySheet(`Sheet ${d.sheets.length + 1}`)],
							active: d.sheets.length,
						}))
					}
					className="grid size-6 place-items-center rounded-md text-label-secondary hover:bg-fill"
				>
					<PlusIcon className="size-3.5" />
				</button>
				{data.sheets.length > 1 && (
					<button
						type="button"
						onClick={() =>
							setData((d) => ({
								...d,
								sheets: d.sheets.filter((_, i) => i !== d.active),
								active: Math.max(0, d.active - 1),
							}))
						}
						className="ms-1 rounded-md px-2 py-0.5 text-caption text-label-tertiary hover:bg-fill"
					>
						Delete this sheet
					</button>
				)}
				<span className="grow" />
				<span className="text-caption2 text-label-tertiary">
					{note ||
						`${hidden.size ? `${hidden.size} rows hidden by a filter · ` : ""}${sheet.rows} rows · ${sheet.cols} columns`}
				</span>
			</div>
		</div>
	);
}

void insideCall;
