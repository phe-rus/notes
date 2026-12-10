import { readNumber } from "../../../../utils/sheet";

/**
 * A spreadsheet's data. Cells are sparse, keyed by their address ("B7"), and
 * hold what was typed: a value or a formula. What a formula works out to is
 * never stored; the view computes it with `computeSheet`.
 */

export type NumberFormat =
	| "auto"
	| "number"
	| "currency"
	| "percent"
	| "date"
	| "text";

export type Align = "left" | "center" | "right";

export type SheetCell = {
	/** What was typed. */
	v: string;
	format?: NumberFormat;
	/** Decimals for number, currency and percent. */
	decimals?: number;
	/** The currency symbol or code for the currency format. */
	currency?: string;
	bold?: boolean;
	italic?: boolean;
	align?: Align;
	/** A text colour and a fill, as CSS colours. */
	color?: string;
	fill?: string;
};

export type Sheet = {
	name: string;
	rows: number;
	cols: number;
	cells: Record<string, SheetCell>;
	/** Column widths in pixels, by column index; the rest use the default. */
	widths: Record<number, number>;
	/** How many top rows and left columns stay in view while scrolling. */
	frozenRows: number;
	frozenCols: number;
	/** Highlight rules, drop-down lists and charts; most sheets have none. */
	rules?: FormatRule[];
	lists?: ListRule[];
	charts?: ChartSpec[];
	/** Per column, the values still shown; rows with any other value are hidden. */
	filters?: Record<number, string[]>;
};

export type SheetData = { sheets: Sheet[]; active: number };

export const DEFAULT_WIDTH = 104;
export const ROW_HEIGHT = 28;
export const MAX_ROWS = 5000;
export const MAX_COLS = 78;

export const emptySheet = (name = "Sheet 1", rows = 60, cols = 14): Sheet => ({
	name,
	rows,
	cols,
	cells: {},
	widths: {},
	frozenRows: 1,
	frozenCols: 0,
});

export const emptyData = (): SheetData => ({
	sheets: [emptySheet()],
	active: 0,
});

/** "A", "B", … "Z", "AA": the letters of a column. */
export function letters(column: number) {
	let result = "";
	for (let n = column + 1; n > 0; n = Math.floor((n - 1) / 26))
		result = String.fromCharCode(65 + ((n - 1) % 26)) + result;

	return result;
}

export const columnOf = (name: string) =>
	[...name.toUpperCase()].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) -
	1;

export const addressOf = (row: number, column: number) =>
	`${letters(column)}${row + 1}`;

export type Pos = { row: number; col: number };

export function parseAddress(address: string): Pos | null {
	const found = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(address.trim());

	return found ? { row: Number(found[2]) - 1, col: columnOf(found[1]) } : null;
}

export type Range = { r0: number; c0: number; r1: number; c1: number };

export const rangeOf = (a: Pos, b: Pos): Range => ({
	r0: Math.min(a.row, b.row),
	r1: Math.max(a.row, b.row),
	c0: Math.min(a.col, b.col),
	c1: Math.max(a.col, b.col),
});

export const rangeLabel = (r: Range) =>
	r.r0 === r.r1 && r.c0 === r.c1
		? addressOf(r.r0, r.c0)
		: `${addressOf(r.r0, r.c0)}:${addressOf(r.r1, r.c1)}`;

export const inRange = (r: Range, row: number, col: number) =>
	row >= r.r0 && row <= r.r1 && col >= r.c0 && col <= r.c1;

/** The texts of a sheet as a grid, for the formula engine. */
export function gridOf(sheet: Sheet): string[][] {
	const grid: string[][] = Array.from({ length: sheet.rows }, () =>
		Array.from({ length: sheet.cols }, () => ""),
	);
	for (const [address, cell] of Object.entries(sheet.cells)) {
		const at = parseAddress(address);
		if (at && grid[at.row] && at.col < sheet.cols)
			grid[at.row][at.col] = cell.v;
	}

	return grid;
}

/** Sets or clears one cell; an empty cell with no style is removed. */
export function withCell(
	sheet: Sheet,
	row: number,
	col: number,
	patch: Partial<SheetCell>,
): Sheet {
	const address = addressOf(row, col);
	const next: SheetCell = { ...(sheet.cells[address] ?? { v: "" }), ...patch };
	const cells = { ...sheet.cells };
	const plain =
		next.v === "" &&
		!next.format &&
		!next.bold &&
		!next.italic &&
		!next.align &&
		!next.color &&
		!next.fill;
	if (plain) delete cells[address];
	else cells[address] = next;

	return { ...sheet, cells };
}

/** Applies a style to every cell in a range, keeping what each one holds. */
export function styleRange(
	sheet: Sheet,
	range: Range,
	patch: Partial<SheetCell>,
): Sheet {
	let next = sheet;
	for (let r = range.r0; r <= range.r1; r++)
		for (let c = range.c0; c <= range.c1; c++)
			next = withCell(next, r, c, patch);

	return next;
}

export function clearRange(sheet: Sheet, range: Range): Sheet {
	const cells = { ...sheet.cells };
	for (let r = range.r0; r <= range.r1; r++)
		for (let c = range.c0; c <= range.c1; c++) {
			const address = addressOf(r, c);
			const cell = cells[address];
			if (!cell) continue;
			const { v: _v, ...style } = cell;
			if (Object.keys(style).length === 0) delete cells[address];
			else cells[address] = { v: "", ...style };
		}

	return { ...sheet, cells };
}

/** Moves every reference in a formula after rows or columns were added or removed. */
function shiftRefs(
	text: string,
	axis: "row" | "col",
	at: number,
	by: number,
): string {
	if (!text.startsWith("=")) return text;

	return text.replace(
		/(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![\d(])/g,
		(whole, d1: string, col: string, d2: string, row: string) => {
			if (/[A-Za-z]$/.test(text.slice(0, text.indexOf(whole)))) return whole;
			let c = columnOf(col);
			let r = Number(row) - 1;
			if (axis === "row" && r >= at) r = Math.max(at, r + by);
			if (axis === "col" && c >= at) c = Math.max(at, c + by);

			return `${d1}${letters(c)}${d2}${r + 1}`;
		},
	);
}

/** Adds blank rows or columns before `at`. */
export function insertLines(
	sheet: Sheet,
	axis: "row" | "col",
	at: number,
	count = 1,
): Sheet {
	const cells: Record<string, SheetCell> = {};
	for (const [address, cell] of Object.entries(sheet.cells)) {
		const pos = parseAddress(address) as Pos;
		const moved: Pos =
			axis === "row" && pos.row >= at
				? { row: pos.row + count, col: pos.col }
				: axis === "col" && pos.col >= at
					? { row: pos.row, col: pos.col + count }
					: pos;
		cells[addressOf(moved.row, moved.col)] = {
			...cell,
			v: shiftRefs(cell.v, axis, at, count),
		};
	}
	const widths: Record<number, number> = {};
	for (const [key, value] of Object.entries(sheet.widths)) {
		const col = Number(key);
		widths[axis === "col" && col >= at ? col + count : col] = value;
	}

	return {
		...sheet,
		...movedExtras(sheet, axis, at, count, false),
		cells,
		widths,
		rows: Math.min(MAX_ROWS, sheet.rows + (axis === "row" ? count : 0)),
		cols: Math.min(MAX_COLS, sheet.cols + (axis === "col" ? count : 0)),
	};
}

/** Removes `count` rows or columns from `at`; formulas that pointed into them lose that part. */
export function removeLines(
	sheet: Sheet,
	axis: "row" | "col",
	at: number,
	count = 1,
): Sheet {
	const cells: Record<string, SheetCell> = {};
	for (const [address, cell] of Object.entries(sheet.cells)) {
		const pos = parseAddress(address) as Pos;
		const index = axis === "row" ? pos.row : pos.col;
		if (index >= at && index < at + count) continue;
		const moved: Pos =
			axis === "row" && pos.row >= at + count
				? { row: pos.row - count, col: pos.col }
				: axis === "col" && pos.col >= at + count
					? { row: pos.row, col: pos.col - count }
					: pos;
		cells[addressOf(moved.row, moved.col)] = {
			...cell,
			v: shiftRefs(cell.v, axis, at + count, -count),
		};
	}
	const widths: Record<number, number> = {};
	for (const [key, value] of Object.entries(sheet.widths)) {
		const col = Number(key);
		if (axis === "col" && col >= at && col < at + count) continue;
		widths[axis === "col" && col >= at + count ? col - count : col] = value;
	}

	return {
		...sheet,
		...movedExtras(sheet, axis, at, count, true),
		cells,
		widths,
		rows: Math.max(1, sheet.rows - (axis === "row" ? count : 0)),
		cols: Math.max(1, sheet.cols - (axis === "col" ? count : 0)),
	};
}

/** Sorts the rows of a range by one of its columns; a header row, if the range starts on one, stays put. */
export function sortRows(
	sheet: Sheet,
	range: Range,
	col: number,
	direction: 1 | -1,
	computed: (row: number, col: number) => string,
): Sheet {
	const first = range.r0 + (range.r0 === 0 && sheet.frozenRows > 0 ? 1 : 0);
	const rows: number[] = [];
	for (let r = first; r <= range.r1; r++) rows.push(r);
	const key = (r: number) => computed(r, col).trim();
	const number = (text: string) => Number(text.replace(/[^\d.+-]/g, ""));
	const collator = new Intl.Collator(undefined, { numeric: true });
	const sorted = [...rows].sort((a, b) => {
		const [x, y] = [key(a), key(b)];
		if (!x || !y) return Number(!x) - Number(!y);
		const bothNumbers =
			/\d/.test(x) && /\d/.test(y) && !/[a-z]{2}/i.test(x + y);

		return (
			(bothNumbers ? number(x) - number(y) : collator.compare(x, y)) * direction
		);
	});
	const cells = { ...sheet.cells };
	for (const [at, from] of sorted.entries()) {
		const target = rows[at];
		for (let c = range.c0; c <= range.c1; c++) {
			const source = sheet.cells[addressOf(from, c)];
			const address = addressOf(target, c);
			if (source)
				cells[address] = {
					...source,
					v: source.v.startsWith("=")
						? shiftRowRefs(source.v, target - from)
						: source.v,
				};
			else delete cells[address];
		}
	}

	return { ...sheet, cells };
}

/** Moves the row numbers in a formula's relative references down (or up). */
function shiftRowRefs(text: string, by: number): string {
	return text.replace(
		/(?<![A-Za-z$])(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![\d(])/g,
		(_whole, d1: string, col: string, d2: string, row: string) =>
			d2 === "$"
				? `${d1}${col}${d2}${row}`
				: `${d1}${col}${d2}${Math.max(1, Number(row) + by)}`,
	);
}

/**
 * Copies a cell's formula to another place, moving its relative references the
 * same distance (B2*C2 copied one row down is B3*C3). `$A$1` stays fixed.
 */
export function moveFormula(text: string, rows: number, cols: number): string {
	if (!text.startsWith("=")) return text;

	return text.replace(
		/(?<![A-Za-z$])(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![\d(])/g,
		(_whole, d1: string, col: string, d2: string, row: string) => {
			const c = d1 === "$" ? columnOf(col) : Math.max(0, columnOf(col) + cols);
			const r = d2 === "$" ? Number(row) : Math.max(1, Number(row) + rows);

			return `${d1}${letters(c)}${d2}${r}`;
		},
	);
}

/** Fills a range from its first row or column: formulas copy along, a run of numbers carries on. */
export function fillRange(sheet: Sheet, source: Range, target: Range): Sheet {
	let next = sheet;
	const down = target.r1 > source.r1 || target.r0 < source.r0;
	const height = source.r1 - source.r0 + 1;
	const width = source.c1 - source.c0 + 1;
	for (let r = target.r0; r <= target.r1; r++) {
		for (let c = target.c0; c <= target.c1; c++) {
			if (inRange(source, r, c)) continue;
			const sr = down
				? source.r0 + ((((r - source.r0) % height) + height) % height)
				: r;
			const sc = down
				? c
				: source.c0 + ((((c - source.c0) % width) + width) % width);
			const from = sheet.cells[addressOf(sr, sc)];
			if (!from) {
				next = clearRange(next, { r0: r, r1: r, c0: c, c1: c });
				continue;
			}
			let value = moveFormula(from.v, r - sr, c - sc);
			// One number in a run of at least two carries on by the same step.
			if (!from.v.startsWith("=") && /^-?\d+(\.\d+)?$/.test(from.v)) {
				const step = seriesStep(sheet, source, sr, sc, down);
				if (step !== null) {
					const distance = down ? r - sr : c - sc;
					const periods = Math.floor(distance / (down ? height : width)) + 1;
					value = String(
						Number(from.v) + step * periods * (down ? height : width) + 0,
					);
				}
			}
			next = withCell(next, r, c, { ...from, v: value });
		}
	}

	return next;
}

function seriesStep(
	sheet: Sheet,
	source: Range,
	row: number,
	col: number,
	down: boolean,
): number | null {
	const size = down ? source.r1 - source.r0 + 1 : source.c1 - source.c0 + 1;
	if (size < 2) return null;
	const at = (i: number) =>
		sheet.cells[
			addressOf(down ? source.r0 + i : row, down ? col : source.c0 + i)
		]?.v;
	const a = Number(at(0));
	const b = Number(at(1));
	if (
		!Number.isFinite(a) ||
		!Number.isFinite(b) ||
		at(0) === "" ||
		at(1) === ""
	)
		return null;

	return b - a;
}

/** Tab-separated text for copying, and back. */
export function toTsv(
	sheet: Sheet,
	range: Range,
	shown?: (r: number, c: number) => string,
) {
	const lines: string[] = [];
	for (let r = range.r0; r <= range.r1; r++) {
		const line: string[] = [];
		for (let c = range.c0; c <= range.c1; c++)
			line.push(shown ? shown(r, c) : (sheet.cells[addressOf(r, c)]?.v ?? ""));
		lines.push(line.join("\t"));
	}

	return lines.join("\n");
}

export function fromTsv(text: string): string[][] {
	if (!text.includes("\t") && text.includes("\n")) {
		// Several lines with the same number of comma (or semicolon) parts are a CSV.
		for (const d of [",", ";"]) {
			const rows = fromCsv(text.replace(/\n$/, ""), d);
			const width = rows[0]?.length ?? 0;
			if (width > 1 && rows.length > 1 && rows.every((r) => r.length === width))
				return rows;
		}
	}

	return text
		.replace(/\r/g, "")
		.replace(/\n$/, "")
		.split("\n")
		.map((line) => line.split("\t"));
}

/** Puts pasted text into the sheet from a corner, growing it when needed. */
export function pasteGrid(sheet: Sheet, at: Pos, values: string[][]): Sheet {
	let next = sheet;
	const needRows = at.row + values.length;
	const needCols = at.col + Math.max(...values.map((line) => line.length));
	if (needRows > next.rows || needCols > next.cols)
		next = {
			...next,
			rows: Math.min(MAX_ROWS, Math.max(next.rows, needRows)),
			cols: Math.min(MAX_COLS, Math.max(next.cols, needCols)),
		};
	for (const [r, line] of values.entries())
		for (const [c, value] of line.entries())
			next = withCell(next, at.row + r, at.col + c, { v: value });

	return next;
}

/** The first sheet as "| a | b |" lines, so a card can draw it like a table and search still finds its values. */
export function gridLines(data: SheetData, maxRows = 12, maxCols = 6) {
	const sheet = data.sheets[data.active] ?? data.sheets[0];
	if (!sheet) return [];
	let rows = 0;
	let cols = 0;
	const filled = new Map<string, string>();
	for (const [address, cell] of Object.entries(sheet.cells)) {
		const at = parseAddress(address);
		if (!cell.v || !at || at.row >= maxRows || at.col >= maxCols) continue;
		filled.set(`${at.row}:${at.col}`, cell.v.replace(/\|/g, "/"));
		rows = Math.max(rows, at.row + 1);
		cols = Math.max(cols, at.col + 1);
	}

	return Array.from(
		{ length: rows },
		(_, row) =>
			`| ${Array.from({ length: cols }, (_, col) => filled.get(`${row}:${col}`) ?? "").join(" | ")} |`,
	);
}

/** Plain text of a sheet for search: every typed value, row by row. */
export function textOf(data: SheetData) {
	const parts: string[] = [];
	for (const sheet of data.sheets) {
		const byRow = new Map<number, string[]>();
		for (const [address, cell] of Object.entries(sheet.cells)) {
			if (!cell.v) continue;
			const at = parseAddress(address);
			if (!at) continue;
			byRow.set(at.row, [...(byRow.get(at.row) ?? []), cell.v]);
		}
		parts.push(
			[...byRow.entries()]
				.sort((a, b) => a[0] - b[0])
				.map(([, values]) => values.join(" "))
				.join("\n"),
		);
	}

	return parts.join("\n").slice(0, 20_000);
}

/** The cell a run of numbers above (or left of) a cell ends in: what "AutoSum" adds up. */
export function autoSumRange(
	sheet: Sheet,
	computed: (row: number, col: number) => string,
	at: Pos,
): string | null {
	const numeric = (r: number, c: number) =>
		r >= 0 &&
		c >= 0 &&
		/^[^a-z]*\d/i.test(computed(r, c)) &&
		computed(r, c) !== "";
	let top = at.row;
	while (numeric(top - 1, at.col)) top--;
	if (top < at.row)
		return `${addressOf(top, at.col)}:${addressOf(at.row - 1, at.col)}`;
	let left = at.col;
	while (numeric(at.row, left - 1)) left--;
	if (left < at.col)
		return `${addressOf(at.row, left)}:${addressOf(at.row, at.col - 1)}`;
	void sheet;

	return null;
}

/** A value shown the way its cell asks: number, currency, percent, date or text. */
export function formatShown(
	text: string,
	cell: SheetCell | undefined,
	readNumber: (text: string) => number | null,
): string {
	const format = cell?.format ?? "auto";
	if (format === "auto" || format === "text" || text === "") return text;
	if (format === "date") {
		const n = Number(text);
		const when =
			Number.isFinite(n) && /^\d+(\.\d+)?$/.test(text)
				? new Date(Date.UTC(1899, 11, 30) + n * 86_400_000)
				: new Date(text);

		return Number.isNaN(when.getTime())
			? text
			: when.toLocaleDateString("en-GB", {
					day: "numeric",
					month: "short",
					year: "numeric",
					timeZone: "UTC",
				});
	}
	const n = readNumber(text);
	if (n === null) return text;
	const decimals =
		cell?.decimals ??
		(format === "percent" ? 0 : format === "currency" ? 2 : undefined);
	const body = (value: number) =>
		value.toLocaleString("en-US", {
			minimumFractionDigits: decimals ?? 0,
			maximumFractionDigits: decimals ?? 6,
		});
	if (format === "percent") return `${body(n * 100)}%`;
	if (format === "currency") {
		const code = cell?.currency ?? "$";
		const sign = n < 0 ? "-" : "";
		const amount = body(Math.abs(n));

		return /^[A-Z]{3}$/.test(code)
			? `${sign}${code} ${amount}`
			: `${sign}${code}${amount}`;
	}

	return body(n);
}

/** Closes what a formula left open: a quote, then any brackets. `=SUM(D2:D3` becomes `=SUM(D2:D3)`. */
export function closeFormula(text: string): string {
	if (!text.startsWith("=")) return text;
	let open = 0;
	let quoted = false;
	for (const ch of text) {
		if (ch === '"') quoted = !quoted;
		else if (!quoted && ch === "(") open++;
		else if (!quoted && ch === ")") open = Math.max(0, open - 1);
	}

	return `${text}${quoted ? '"' : ""}${")".repeat(open)}`;
}

// ------------------------------------------------- highlight rules, lists, charts

export type RuleTest =
	| "gt"
	| "lt"
	| "eq"
	| "ne"
	| "between"
	| "contains"
	| "empty";

/** Colours a range when its cells pass a test: "greater than 100", "contains late", … */
export type FormatRule = Range & {
	test: RuleTest;
	a: string;
	b?: string;
	fill: string;
	color: string;
};

/** A drop-down of fixed choices on a range of cells. */
export type ListRule = Range & { items: string[] };

export type ChartKind = "bar" | "line" | "pie";
export type ChartSpec = {
	id: string;
	kind: ChartKind;
	title: string;
} & Range;

export const RULE_TESTS: { value: RuleTest; label: string }[] = [
	{ value: "gt", label: "is greater than" },
	{ value: "lt", label: "is less than" },
	{ value: "eq", label: "is equal to" },
	{ value: "ne", label: "is not equal to" },
	{ value: "between", label: "is between" },
	{ value: "contains", label: "contains" },
	{ value: "empty", label: "is empty" },
];

export const RULE_COLOURS = [
	{ name: "Red", fill: "#fbd5d5", color: "#9b1c1c" },
	{ name: "Yellow", fill: "#fdf1b8", color: "#7a5a00" },
	{ name: "Green", fill: "#d3f0d8", color: "#1b6b34" },
	{ name: "Blue", fill: "#d5e6fb", color: "#1d4f91" },
	{ name: "Grey", fill: "#e6e3de", color: "#444444" },
];

const inside = (range: Range, r: number, c: number) =>
	r >= range.r0 && r <= range.r1 && c >= range.c0 && c <= range.c1;

/** Whether a rule's test passes for what a cell shows. */
export function ruleHit(rule: FormatRule, shown: string): boolean {
	const text = shown.trim();
	if (rule.test === "empty") return text === "";
	if (text === "") return false;
	if (rule.test === "contains")
		return rule.a !== "" && text.toLowerCase().includes(rule.a.toLowerCase());
	const n = readNumber(text);
	const a = readNumber(rule.a);
	if (rule.test === "between") {
		const b = readNumber(rule.b ?? "");
		if (n === null || a === null || b === null) return false;

		return n >= Math.min(a, b) && n <= Math.max(a, b);
	}
	if (n !== null && a !== null) {
		if (rule.test === "gt") return n > a;
		if (rule.test === "lt") return n < a;
		if (rule.test === "eq") return n === a;

		return n !== a;
	}
	const same = text.toLowerCase() === rule.a.trim().toLowerCase();
	if (rule.test === "eq") return same;
	if (rule.test === "ne") return !same;

	return false;
}

/** The colours a cell takes from the highlight rules; the first rule that passes wins. */
export function ruleStyle(
	rules: FormatRule[] | undefined,
	r: number,
	c: number,
	shown: string,
) {
	if (!rules?.length) return null;
	for (const rule of rules)
		if (inside(rule, r, c) && ruleHit(rule, shown))
			return { fill: rule.fill, color: rule.color };

	return null;
}

/** The choices a cell offers, if it is in a drop-down range. */
export function listAt(lists: ListRule[] | undefined, r: number, c: number) {
	return lists?.find((list) => inside(list, r, c))?.items ?? null;
}

/** What a chart draws: labels, and one or more series of numbers. */
export type ChartData = {
	labels: string[];
	series: { name: string; values: number[] }[];
};

/**
 * Reads a chart's range: a first column of text is the labels, a first row of
 * text names the series, and every other column of numbers is a series.
 */
export function chartData(
	range: Range,
	valueAt: (r: number, c: number) => string,
): ChartData {
	const isNumber = (text: string) => readNumber(text.trim()) !== null;
	const firstIsLabels =
		range.c1 > range.c0 &&
		Array.from({ length: range.r1 - range.r0 + 1 }, (_, i) =>
			valueAt(range.r0 + i, range.c0),
		).some((t) => t.trim() !== "" && !isNumber(t));
	const from = firstIsLabels ? range.c0 + 1 : range.c0;
	const named = Array.from({ length: range.c1 - from + 1 }, (_, i) =>
		valueAt(range.r0, from + i),
	).every((t) => t.trim() === "" || !isNumber(t));
	const top = named ? range.r0 + 1 : range.r0;
	const labels: string[] = [];
	for (let r = top; r <= range.r1; r++)
		labels.push(firstIsLabels ? valueAt(r, range.c0) : String(r - top + 1));
	const series = Array.from({ length: range.c1 - from + 1 }, (_, i) => {
		const c = from + i;

		return {
			name: named ? valueAt(range.r0, c) || letters(c) : letters(c),
			values: labels.map((_, k) => readNumber(valueAt(top + k, c).trim()) ?? 0),
		};
	});

	return { labels, series };
}

// ------------------------------------------- moving ranges, filters, CSV

/** A range after rows or columns were added or taken away; null when it was removed whole. */
function movedRange<T extends Range>(
	item: T,
	axis: "row" | "col",
	at: number,
	count: number,
	removing: boolean,
): T | null {
	let a = axis === "row" ? item.r0 : item.c0;
	let b = axis === "row" ? item.r1 : item.c1;
	if (!removing) {
		if (a >= at) a += count;
		if (b >= at) b += count;
	} else {
		const end = at + count;
		a = a < at ? a : a >= end ? a - count : at;
		b = b < at ? b : b >= end ? b - count : at - 1;
		if (b < a) return null;
	}

	return axis === "row" ? { ...item, r0: a, r1: b } : { ...item, c0: a, c1: b };
}

/** Rules, lists, charts and filters follow their cells when lines are inserted or removed. */
function movedExtras(
	sheet: Sheet,
	axis: "row" | "col",
	at: number,
	count: number,
	removing: boolean,
): Pick<Sheet, "rules" | "lists" | "charts" | "filters"> {
	const keep = <T extends Range>(list: T[] | undefined) =>
		list
			?.map((item) => movedRange(item, axis, at, count, removing))
			.filter((item): item is T => item !== null);
	let filters = sheet.filters;
	if (filters && axis === "col") {
		const next: Record<number, string[]> = {};
		for (const [key, allow] of Object.entries(filters)) {
			const col = Number(key);
			if (!removing) next[col >= at ? col + count : col] = allow;
			else if (col < at) next[col] = allow;
			else if (col >= at + count) next[col - count] = allow;
		}
		filters = next;
	}

	return {
		rules: keep(sheet.rules),
		lists: keep(sheet.lists),
		charts: keep(sheet.charts),
		filters,
	};
}

/** The last row that holds anything; rows below it are never filtered away. */
function lastUsedRow(sheet: Sheet) {
	let last = 0;
	for (const [address, cell] of Object.entries(sheet.cells)) {
		const at = parseAddress(address);
		if (at && cell.v !== "") last = Math.max(last, at.row);
	}

	return last;
}

/** The rows a sheet's filters hide: the first row is the header and always stays. */
export function hiddenRows(
	sheet: Sheet,
	shown: (r: number, c: number) => string,
): Set<number> {
	const hidden = new Set<number>();
	const columns = Object.entries(sheet.filters ?? {});
	if (!columns.length) return hidden;
	const last = lastUsedRow(sheet);
	for (let r = 1; r <= last; r++)
		for (const [key, allow] of columns)
			if (!allow.includes(shown(r, Number(key)).trim())) {
				hidden.add(r);
				break;
			}

	return hidden;
}

/** The different values in a column below the header, in first-seen order, with how often each shows. */
export function columnValues(
	sheet: Sheet,
	col: number,
	shown: (r: number, c: number) => string,
) {
	const counts = new Map<string, number>();
	const last = lastUsedRow(sheet);
	for (let r = 1; r <= last; r++) {
		const text = shown(r, col).trim();
		counts.set(text, (counts.get(text) ?? 0) + 1);
	}

	return [...counts.entries()].map(([text, count]) => ({ text, count }));
}

/** Comma separated text: quotes wrap a value that holds a comma, a quote or a new line. */
export function toCsv(rows: string[][]) {
	const quote = (value: string) =>
		/[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

	return `${rows.map((line) => line.map(quote).join(",")).join("\n")}\n`;
}

/** Reads comma, semicolon or tab separated text, with quoted values. */
export function fromCsv(text: string, delimiter?: string): string[][] {
	const source = text.replace(/\r\n?/g, "\n");
	const first = source.split("\n", 1)[0] ?? "";
	const sep =
		delimiter ??
		[",", ";", "\t"]
			.map((d) => [d, first.split(d).length] as const)
			.sort((a, b) => b[1] - a[1])[0][0];
	const rows: string[][] = [];
	let line: string[] = [];
	let value = "";
	let quoted = false;
	for (let i = 0; i < source.length; i++) {
		const ch = source[i];
		if (quoted) {
			if (ch === '"' && source[i + 1] === '"') {
				value += '"';
				i++;
			} else if (ch === '"') quoted = false;
			else value += ch;
		} else if (ch === '"' && value === "") quoted = true;
		else if (ch === sep) {
			line.push(value);
			value = "";
		} else if (ch === "\n") {
			line.push(value);
			rows.push(line);
			line = [];
			value = "";
		} else value += ch;
	}
	if (value !== "" || line.length) {
		line.push(value);
		rows.push(line);
	}

	return rows;
}

/** A new sheet holding imported rows. */
export function sheetFromGrid(name: string, rows: string[][]): Sheet {
	const width = Math.max(1, ...rows.map((line) => line.length));
	const sheet = emptySheet(
		name,
		Math.min(MAX_ROWS, Math.max(60, rows.length + 20)),
		Math.min(MAX_COLS, Math.max(14, width + 2)),
	);
	for (const [r, line] of rows.entries())
		for (const [c, value] of line.entries())
			if (value !== "" && r < MAX_ROWS && c < MAX_COLS)
				sheet.cells[addressOf(r, c)] = { v: value };

	return sheet;
}
