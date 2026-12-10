/**
 * Formulas for a table: a cell that starts with "=" such as `=SUM(B2:B5)`,
 * `=B2*C2`, `=IF(D2>100,"big","small")` or `=ROUND(SUM(B:B)*15%,2)`.
 * Columns are letters and rows are numbers counted from the header row, so the
 * first row of figures under a header is row 2, as in any spreadsheet.
 *
 * Numbers are written the way people write them in a cell: `1,200`, `$5.50`,
 * `UGX 50,000`, `15%` (which is 0.15). Text is ignored by SUM, AVG and the like.
 */

export type SheetError =
	| "#ERR"
	| "#DIV/0!"
	| "#NAME?"
	| "#VALUE!"
	| "#REF!"
	| "#CYCLE";

type Failure = { failure: SheetError };
type Cell = number | string | boolean | null | Failure;
type Table = { table: Cell[][] };
type Value = Cell | Table;

const fail = (failure: SheetError): Failure => ({ failure });
const isFail = (v: unknown): v is Failure =>
	typeof v === "object" && v !== null && "failure" in v;
const isTable = (v: unknown): v is Table =>
	typeof v === "object" && v !== null && "table" in v;

const NUMBER =
	/^(?:[A-Z]{3}\s?)?[-+]?[$€£¥]?\s?\d[\d,]*(?:\.\d+)?%?(?:\s?[A-Z]{3})?$/;
const CELL = /^\$?([A-Za-z]{1,3})\$?(\d+)$/;
const COLUMN = /^\$?([A-Za-z]{1,3})$/;

const column = (letters: string) =>
	[...letters.toUpperCase()].reduce(
		(n, c) => n * 26 + c.charCodeAt(0) - 64,
		0,
	) - 1;

/** Whether a cell's text reads as a number (`1,200`, `$5`, `UGX 5,000`, `15%`). */
export function isNumberText(text: string) {
	return NUMBER.test(text.trim());
}

/** The number a cell's text stands for; a percent is the fraction (15% is 0.15). */
function numberOf(text: string): number | null {
	const plain = text.trim();
	if (!NUMBER.test(plain)) return null;
	const digits = plain.replace(/[A-Za-z$€£¥,\s%]/g, "");
	const n = Number(digits);
	if (Number.isNaN(n)) return null;

	return plain.endsWith("%") ? n / 100 : n;
}

/** The currency a number is written with: `$5`, `UGX 50,000`, `12 EUR`. */
type Unit = { before: string; after: string };
function unitOf(text: string): Unit | null {
	const plain = text.trim();
	const symbol = /^[-+]?([$€£¥])/.exec(plain);
	if (symbol) return { before: symbol[1], after: "" };
	const lead = /^([A-Z]{3})\s?[-+]?\d/.exec(plain);
	if (lead) return { before: `${lead[1].toUpperCase()} `, after: "" };
	const tail = /\d\s?([A-Z]{3})$/.exec(plain);
	if (tail) return { before: "", after: ` ${tail[1].toUpperCase()}` };

	return null;
}

const decimalsOf = (text: string) =>
	(text.split(".")[1] ?? "").replace(/\D/g, "").length;

// ---------------------------------------------------------------- parsing

type Token =
	| { t: "num"; v: number }
	| { t: "str"; v: string }
	| { t: "word"; v: string }
	| { t: "op"; v: string };

function tokenize(source: string): Token[] | null {
	const tokens: Token[] = [];
	let i = 0;
	while (i < source.length) {
		const ch = source[i];
		if (/\s/.test(ch)) {
			i++;
			continue;
		}
		if (ch === '"') {
			let out = "";
			i++;
			for (;;) {
				if (i >= source.length) return null;
				if (source[i] === '"') {
					if (source[i + 1] === '"') {
						out += '"';
						i += 2;
						continue;
					}
					i++;
					break;
				}
				out += source[i++];
			}
			tokens.push({ t: "str", v: out });
			continue;
		}
		const number = /^(?:\d[\d,]*(?:\.\d+)?|\.\d+)/.exec(source.slice(i));
		if (number) {
			// A comma inside a number is only a thousands mark when digits follow it.
			const text = /^\d{1,3}(?:,\d{3})+(?:\.\d+)?/.exec(number[0])
				? number[0]
				: (/^(?:\d+(?:\.\d+)?|\.\d+)/.exec(number[0])?.[0] ?? number[0]);
			tokens.push({ t: "num", v: Number(text.replace(/,/g, "")) });
			i += text.length;
			continue;
		}
		const word = /^[$A-Za-z_][$A-Za-z0-9_.]*/.exec(source.slice(i));
		if (word) {
			tokens.push({ t: "word", v: word[0] });
			i += word[0].length;
			continue;
		}
		const two = source.slice(i, i + 2);
		if (two === "<>" || two === "<=" || two === ">=") {
			tokens.push({ t: "op", v: two });
			i += 2;
			continue;
		}
		if ("+-*/^&=<>(),;:%".includes(ch)) {
			tokens.push({ t: "op", v: ch === ";" ? "," : ch });
			i++;
			continue;
		}
		return null;
	}

	return tokens;
}

type Node =
	| { k: "num"; v: number }
	| { k: "str"; v: string }
	| { k: "bool"; v: boolean }
	| { k: "ref"; r: number; c: number }
	| { k: "range"; r0: number; c0: number; r1: number; c1: number }
	| { k: "cols"; c0: number; c1: number }
	| { k: "neg"; x: Node }
	| { k: "pct"; x: Node }
	| { k: "bin"; op: string; l: Node; r: Node }
	| { k: "call"; name: string; args: Node[] };

function parse(tokens: Token[]): Node | null {
	let at = 0;
	const peek = () => tokens[at];
	const isOp = (...ops: string[]) => {
		const t = tokens[at];

		return t?.t === "op" && ops.includes(t.v);
	};
	const fault = () => {
		throw new SyntaxError("formula");
	};

	function comparison(): Node {
		let left = concat();
		while (isOp("=", "<>", "<", ">", "<=", ">=")) {
			const op = (tokens[at++] as { v: string }).v;
			left = { k: "bin", op, l: left, r: concat() };
		}

		return left;
	}
	function concat(): Node {
		let left = sum();
		while (isOp("&")) {
			at++;
			left = { k: "bin", op: "&", l: left, r: sum() };
		}

		return left;
	}
	function sum(): Node {
		let left = product();
		while (isOp("+", "-")) {
			const op = (tokens[at++] as { v: string }).v;
			left = { k: "bin", op, l: left, r: product() };
		}

		return left;
	}
	function product(): Node {
		let left = unary();
		while (isOp("*", "/")) {
			const op = (tokens[at++] as { v: string }).v;
			left = { k: "bin", op, l: left, r: unary() };
		}

		return left;
	}
	function unary(): Node {
		if (isOp("-")) {
			at++;

			return { k: "neg", x: unary() };
		}
		if (isOp("+")) {
			at++;

			return unary();
		}

		return power();
	}
	function power(): Node {
		const base = postfix();
		if (isOp("^")) {
			at++;

			return { k: "bin", op: "^", l: base, r: unary() };
		}

		return base;
	}
	function postfix(): Node {
		let node = primary();
		while (isOp("%")) {
			at++;
			node = { k: "pct", x: node };
		}

		return node;
	}
	function primary(): Node {
		const t = peek();
		if (!t) return fault();
		at++;
		if (t.t === "num") return { k: "num", v: t.v };
		if (t.t === "str") return { k: "str", v: t.v };
		if (t.t === "op") {
			if (t.v !== "(") return fault();
			const inner = comparison();
			if (!isOp(")")) return fault();
			at++;

			return inner;
		}
		const upper = t.v.toUpperCase();
		if (isOp("(")) {
			at++;
			const args: Node[] = [];
			if (isOp(")")) at++;
			else {
				for (;;) {
					args.push(comparison());
					if (isOp(",")) {
						at++;
						continue;
					}
					if (isOp(")")) {
						at++;
						break;
					}

					return fault();
				}
			}

			return { k: "call", name: upper, args };
		}
		if (upper === "TRUE" || upper === "FALSE")
			return { k: "bool", v: upper === "TRUE" };
		const cell = CELL.exec(t.v);
		if (cell) {
			const first = { r: Number(cell[2]) - 1, c: column(cell[1]) };
			if (isOp(":")) {
				at++;
				const next = tokens[at++];
				const other = next?.t === "word" ? CELL.exec(next.v) : null;
				if (!other) return fault();
				const second = { r: Number(other[2]) - 1, c: column(other[1]) };

				return {
					k: "range",
					r0: Math.min(first.r, second.r),
					r1: Math.max(first.r, second.r),
					c0: Math.min(first.c, second.c),
					c1: Math.max(first.c, second.c),
				};
			}

			return { k: "ref", ...first };
		}
		const letters = COLUMN.exec(t.v);
		if (letters && isOp(":")) {
			at++;
			const next = tokens[at++];
			const other = next?.t === "word" ? COLUMN.exec(next.v) : null;
			if (!other) return fault();
			const [a, b] = [column(letters[1]), column(other[1])];

			return { k: "cols", c0: Math.min(a, b), c1: Math.max(a, b) };
		}

		return fault();
	}

	try {
		const tree = comparison();

		return at === tokens.length ? tree : null;
	} catch (error) {
		if (error instanceof SyntaxError) return null;
		throw error;
	}
}

// ------------------------------------------------------------- evaluating

/** What is known about a formula cell while it is worked out, for how it is shown. */
type Trace = {
	written: number[];
	pct: number;
	plain: number;
	fixed: number | null;
	/** The currencies of the numbers used: one means the answer is in it too. */
	units: Map<string, Unit>;
};

const flat = (v: Value): Cell[] => (isTable(v) ? v.table.flat() : [v]);

function toNumber(v: Value): number | Failure {
	if (isFail(v)) return v;
	if (isTable(v)) return fail("#VALUE!");
	if (v === null) return 0;
	if (typeof v === "number") return v;
	if (typeof v === "boolean") return v ? 1 : 0;
	const n = numberOf(v);

	return n === null ? fail("#VALUE!") : n;
}

const toText = (v: Cell): string =>
	v === null
		? ""
		: typeof v === "boolean"
			? v
				? "TRUE"
				: "FALSE"
			: typeof v === "number"
				? String(v)
				: isFail(v)
					? v.failure
					: v;

/** The numbers among some values: ranges keep only their numbers, a lone value must be one. */
function numbersIn(args: Value[]): number[] | Failure {
	const out: number[] = [];
	for (const arg of args) {
		if (isFail(arg)) return arg;
		if (isTable(arg)) {
			for (const v of arg.table.flat()) {
				if (isFail(v)) return v;
				if (typeof v === "number") out.push(v);
			}
		} else {
			if (arg === null) continue;
			const n = toNumber(arg);
			if (isFail(n)) return n;
			out.push(n);
		}
	}

	return out;
}

/** `">100"`, `"<>paid"`, `"x"`, or a number: the test SUMIF and COUNTIF apply to each cell. */
function matcher(criteria: Cell): (v: Cell) => boolean {
	if (typeof criteria === "number")
		return (v) => typeof v === "number" && v === criteria;
	const text = toText(criteria).trim();
	const op = /^(<>|<=|>=|=|<|>)?\s*(.*)$/.exec(text) as RegExpExecArray;
	const sign = op[1] ?? "=";
	const want = op[2];
	const wantNumber = numberOf(want);
	return (v) => {
		if (isFail(v)) return false;
		const number = typeof v === "number" ? v : null;
		if (wantNumber !== null && number !== null) {
			if (sign === "=") return number === wantNumber;
			if (sign === "<>") return number !== wantNumber;
			if (sign === "<") return number < wantNumber;
			if (sign === ">") return number > wantNumber;
			if (sign === "<=") return number <= wantNumber;

			return number >= wantNumber;
		}
		const have = toText(v).toLowerCase();
		const target = want.toLowerCase();
		if (sign === "<>") return have !== target;
		if (sign === "=") return have === target;

		return false;
	};
}

const rounded = (n: number, places: number, mode: "near" | "up" | "down") => {
	const scale = 10 ** places;
	const x = n * scale;
	const r =
		mode === "near"
			? Math.sign(x) * Math.round(Math.abs(x) + 1e-9)
			: mode === "up"
				? Math.sign(x) * Math.ceil(Math.abs(x) - 1e-9)
				: Math.sign(x) * Math.floor(Math.abs(x) + 1e-9);

	return r / scale;
};

export const SHEET_FUNCTIONS = [
	"SUM",
	"AVG",
	"AVERAGE",
	"MIN",
	"MAX",
	"COUNT",
	"COUNTA",
	"MEDIAN",
	"PRODUCT",
	"ROUND",
	"ROUNDUP",
	"ROUNDDOWN",
	"ABS",
	"INT",
	"SQRT",
	"POWER",
	"MOD",
	"IF",
	"IFERROR",
	"AND",
	"OR",
	"NOT",
	"SUMIF",
	"COUNTIF",
	"AVERAGEIF",
	"SUMPRODUCT",
	"VLOOKUP",
	"INDEX",
	"MATCH",
	"CONCAT",
	"LEN",
	"UPPER",
	"LOWER",
	"TRIM",
	"PMT",
	"FV",
] as const;

/**
 * The shown result of every formula cell in a grid of cell texts; null for a
 * cell that is not a formula. A formula may use cells that are formulas.
 */
export function computeSheet(grid: string[][]): Array<Array<string | null>> {
	const done = new Map<string, { value: Cell; trace: Trace }>();
	const running = new Set<string>();
	const trees = new Map<string, Node | null>();

	const cellAt = (r: number, c: number, into: Trace | null): Cell => {
		if (r < 0 || c < 0 || r >= grid.length) return fail("#REF!");
		const text = grid[r]?.[c];
		if (text === undefined) return null;
		const raw = text.trim();
		if (raw.startsWith("=")) {
			const result = formula(r, c);
			if (into) {
				into.written.push(
					result.trace.written.length ? Math.max(...result.trace.written) : 0,
				);
				for (const [k, u] of result.trace.units) into.units.set(k, u);
				if (result.trace.pct > 0 && result.trace.plain === 0) into.pct++;
				else into.plain++;
			}

			return result.value;
		}
		if (raw === "") return null;
		const n = numberOf(raw);
		if (n === null) return raw;
		if (into) {
			const unit = unitOf(raw);
			if (unit) into.units.set(`${unit.before}|${unit.after}`, unit);
			into.written.push(decimalsOf(raw.replace(/%$/, "")));
			if (raw.endsWith("%")) into.pct++;
			else into.plain++;
		}

		return n;
	};

	function formula(r: number, c: number) {
		const key = `${r}:${c}`;
		const known = done.get(key);
		if (known) return known;
		const trace: Trace = {
			written: [],
			pct: 0,
			plain: 0,
			fixed: null,
			units: new Map(),
		};
		if (running.has(key)) return { value: fail("#CYCLE") as Cell, trace };
		running.add(key);
		let tree = trees.get(key);
		if (tree === undefined) {
			const tokens = tokenize(grid[r][c].trim().slice(1));
			tree = tokens?.length ? parse(tokens) : null;
			trees.set(key, tree);
		}
		let value: Cell;
		if (!tree) value = fail("#ERR");
		else {
			const out = evaluate(tree, trace, r, c);
			value = isTable(out) ? fail("#VALUE!") : out;
		}
		running.delete(key);
		const entry = { value, trace };
		done.set(key, entry);

		return entry;
	}

	function evaluate(node: Node, trace: Trace, row: number, col: number): Value {
		const go = (n: Node) => evaluate(n, trace, row, col);
		const num = (n: Node) => toNumber(go(n));
		switch (node.k) {
			case "num":
				trace.written.push(0);
				return node.v;
			case "str":
				return node.v;
			case "bool":
				return node.v;
			case "ref":
				return cellAt(node.r, node.c, trace);
			case "range":
			case "cols": {
				const r0 = node.k === "range" ? node.r0 : 0;
				const r1 = node.k === "range" ? node.r1 : grid.length - 1;
				const table: Cell[][] = [];
				for (let r = r0; r <= r1; r++) {
					const line: Cell[] = [];
					for (let c = node.c0; c <= node.c1; c++) {
						// A whole column holds this very cell: leave it out rather than loop.
						line.push(
							node.k === "cols" && r === row && c === col
								? null
								: cellAt(r, c, trace),
						);
					}
					table.push(line);
				}

				return { table };
			}
			case "neg": {
				const x = num(node.x);

				return isFail(x) ? x : -x;
			}
			case "pct": {
				const x = num(node.x);
				trace.pct++;

				return isFail(x) ? x : x / 100;
			}
			case "bin":
				return binary(node);
			case "call":
				return call(node);
		}

		function binary(n: Extract<Node, { k: "bin" }>): Value {
			const l = go(n.l);
			const r = go(n.r);
			if (isFail(l)) return l;
			if (isFail(r)) return r;
			if (n.op === "&")
				return toText(flat(l)[0] ?? null) + toText(flat(r)[0] ?? null);
			if (["=", "<>", "<", ">", "<=", ">="].includes(n.op)) {
				const a = isTable(l) ? null : l;
				const b = isTable(r) ? null : r;
				const bothNumbers = typeof a === "number" && typeof b === "number";
				const x = bothNumbers ? (a as number) : toText(a).toLowerCase();
				const y = bothNumbers ? (b as number) : toText(b).toLowerCase();
				if (n.op === "=") return x === y;
				if (n.op === "<>") return x !== y;
				if (n.op === "<") return x < y;
				if (n.op === ">") return x > y;
				if (n.op === "<=") return x <= y;

				return x >= y;
			}
			const a = toNumber(l);
			const b = toNumber(r);
			if (isFail(a)) return a;
			if (isFail(b)) return b;
			if (n.op === "+") return a + b;
			if (n.op === "-") return a - b;
			if (n.op === "*") return a * b;
			if (n.op === "/") return b === 0 ? fail("#DIV/0!") : a / b;

			return a ** b;
		}

		function call(n: Extract<Node, { k: "call" }>): Value {
			const name = n.name;
			const args = n.args;
			// These choose what to evaluate, so an error in the branch not taken is harmless.
			if (name === "IF") {
				if (args.length < 2) return fail("#ERR");
				const test = go(args[0]);
				if (isFail(test)) return test;
				const on = isTable(test)
					? false
					: typeof test === "boolean"
						? test
						: toNumber(test) !== 0;
				if (on) return go(args[1]);

				return args[2] ? go(args[2]) : false;
			}
			if (name === "IFERROR") {
				if (args.length !== 2) return fail("#ERR");
				const first = go(args[0]);

				return isFail(first) ? go(args[1]) : first;
			}
			const values = args.map(go);
			for (const v of values) if (isFail(v)) return v;
			const scalar = (i: number) => {
				const v = values[i];

				return isTable(v) ? (v.table[0]?.[0] ?? null) : (v ?? null);
			};
			const number = (i: number, fallback?: number) =>
				values[i] === undefined && fallback !== undefined
					? fallback
					: toNumber(scalar(i));

			switch (name) {
				case "SUM":
				case "AVG":
				case "AVERAGE":
				case "MIN":
				case "MAX":
				case "MEDIAN":
				case "PRODUCT": {
					const nums = numbersIn(values);
					if (isFail(nums)) return nums;
					if (name === "SUM") return nums.reduce((a, b) => a + b, 0);
					if (name === "PRODUCT") return nums.reduce((a, b) => a * b, 1);
					if (nums.length === 0)
						return name === "MIN" || name === "MAX" ? 0 : fail("#DIV/0!");
					if (name === "MIN") return Math.min(...nums);
					if (name === "MAX") return Math.max(...nums);
					if (name === "MEDIAN") {
						const sorted = [...nums].sort((a, b) => a - b);
						const mid = sorted.length >> 1;

						return sorted.length % 2
							? sorted[mid]
							: (sorted[mid - 1] + sorted[mid]) / 2;
					}
					trace.fixed = null;

					return nums.reduce((a, b) => a + b, 0) / nums.length;
				}
				case "COUNT": {
					trace.units.clear();
					const nums = numbersIn(values);

					return isFail(nums) ? nums : nums.length;
				}
				case "COUNTA":
					trace.units.clear();

					return values.flatMap(flat).filter((v) => v !== null && v !== "")
						.length;
				case "ROUND":
				case "ROUNDUP":
				case "ROUNDDOWN": {
					const x = number(0);
					const places = number(1, 0);
					if (isFail(x)) return x;
					if (isFail(places)) return places;
					trace.fixed = Math.max(0, Math.min(6, places));

					return rounded(
						x,
						places,
						name === "ROUND" ? "near" : name === "ROUNDUP" ? "up" : "down",
					);
				}
				case "ABS": {
					const x = number(0);

					return isFail(x) ? x : Math.abs(x);
				}
				case "INT": {
					const x = number(0);

					return isFail(x) ? x : Math.floor(x);
				}
				case "SQRT": {
					const x = number(0);
					if (isFail(x)) return x;

					return x < 0 ? fail("#VALUE!") : Math.sqrt(x);
				}
				case "POWER": {
					const a = number(0);
					const b = number(1);
					if (isFail(a)) return a;
					if (isFail(b)) return b;

					return a ** b;
				}
				case "MOD": {
					const a = number(0);
					const b = number(1);
					if (isFail(a)) return a;
					if (isFail(b)) return b;

					return b === 0 ? fail("#DIV/0!") : a - b * Math.floor(a / b);
				}
				case "AND":
				case "OR": {
					const items = values.flatMap(flat).filter((v) => v !== null);
					const truth = items.map((v) =>
						typeof v === "boolean" ? v : toNumber(v) !== 0,
					);

					return name === "AND" ? truth.every(Boolean) : truth.some(Boolean);
				}
				case "NOT": {
					const v = scalar(0);

					return typeof v === "boolean" ? !v : toNumber(v) === 0;
				}
				case "SUMIF":
				case "COUNTIF":
				case "AVERAGEIF": {
					const watch = isTable(values[0]) ? values[0].table.flat() : [];
					const pass = matcher(scalar(1));
					const from =
						name === "COUNTIF"
							? watch
							: isTable(values[2])
								? values[2].table.flat()
								: watch;
					const hits = watch.flatMap((v, i) => (pass(v) ? [from[i]] : []));
					if (name === "COUNTIF") {
						trace.units.clear();

						return hits.length;
					}
					const nums = hits.filter((v): v is number => typeof v === "number");
					if (name === "SUMIF") return nums.reduce((a, b) => a + b, 0);

					return nums.length
						? nums.reduce((a, b) => a + b, 0) / nums.length
						: fail("#DIV/0!");
				}
				case "SUMPRODUCT": {
					const lists = values.map((v) => flat(v));
					const length = lists[0]?.length ?? 0;
					if (lists.some((l) => l.length !== length)) return fail("#VALUE!");
					let total = 0;
					for (let i = 0; i < length; i++) {
						let product = 1;
						for (const list of lists)
							product *= typeof list[i] === "number" ? (list[i] as number) : 0;
						total += product;
					}

					return total;
				}
				case "VLOOKUP": {
					const table = values[1];
					const index = number(2);
					if (!isTable(table) || isFail(index)) return fail("#VALUE!");
					const key = scalar(0);
					const exact = scalar(3);
					const near =
						exact === true || (typeof exact === "number" && exact !== 0);
					const match = matcher(
						typeof key === "number" ? key : `=${toText(key)}`,
					);
					let found = table.table.find((line) => match(line[0] ?? null));
					if (!found && near && typeof key === "number") {
						// An approximate match takes the last row not above the key.
						for (const line of table.table)
							if (typeof line[0] === "number" && line[0] <= key) found = line;
					}
					if (!found) return fail("#REF!");

					return found[index - 1] ?? fail("#REF!");
				}
				case "MATCH": {
					const list = isTable(values[1]) ? values[1].table.flat() : [];
					const key = scalar(0);
					const match = matcher(
						typeof key === "number" ? key : `=${toText(key)}`,
					);
					const at = list.findIndex((v) => match(v));

					trace.units.clear();

					return at < 0 ? fail("#REF!") : at + 1;
				}
				case "INDEX": {
					const table = values[0];
					const row = number(1, 1);
					const col = number(2, 1);
					if (!isTable(table) || isFail(row) || isFail(col))
						return fail("#VALUE!");
					const lines = table.table;
					// One column or one row: the second number counts along it.
					const [rr, cc] =
						lines.length === 1 && values[2] === undefined
							? [1, row]
							: [row, col];

					return lines[rr - 1]?.[cc - 1] ?? fail("#REF!");
				}
				case "CONCAT":
					return values.flatMap(flat).map(toText).join("");
				case "LEN":
					trace.units.clear();

					return toText(scalar(0)).length;
				case "UPPER":
					return toText(scalar(0)).toUpperCase();
				case "LOWER":
					return toText(scalar(0)).toLowerCase();
				case "TRIM":
					return toText(scalar(0)).trim().replace(/\s+/g, " ");
				case "PMT":
				case "FV": {
					const rate = number(0);
					const periods = number(1);
					const amount = number(2);
					if (isFail(rate)) return rate;
					if (isFail(periods)) return periods;
					if (isFail(amount)) return amount;
					trace.fixed = 2;
					// Plain signs: borrow 1,000 and PMT is the payment (positive), save 100 a month and FV is what you will have.
					if (name === "PMT") {
						if (rate === 0)
							return periods === 0 ? fail("#DIV/0!") : amount / periods;
						const growth = (1 + rate) ** periods;

						return (rate * amount * growth) / (growth - 1);
					}
					if (rate === 0) return amount * periods;

					return (amount * ((1 + rate) ** periods - 1)) / rate;
				}
				default:
					return fail("#NAME?");
			}
		}
	}

	const show = (n: number, decimals: number) =>
		n.toLocaleString("en-US", {
			minimumFractionDigits: decimals,
			maximumFractionDigits: decimals,
		});

	return grid.map((row, r) =>
		row.map((text, c) => {
			if (!text.trim().startsWith("=")) return null;
			const { value, trace } = formula(r, c);
			if (isFail(value)) return value.failure;
			if (typeof value === "string") return value;
			if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
			if (value === null) return "";
			if (!Number.isFinite(value)) return "#VALUE!";
			// Only percentages in, and a plain figure out: show it as a percentage.
			if (trace.pct > 0 && trace.plain === 0 && trace.fixed === null) {
				const pct = Math.round(value * 1e8) / 1e6;

				return `${show(pct, Number.isInteger(pct) ? 0 : Math.min(2, decimalsOf(String(pct))))}%`;
			}
			// Keep the most decimals the inputs are written with (two at most); a result
			// that needs more than that is shown with two rather than rounded to a whole number.
			let decimals = trace.fixed ?? Math.min(2, Math.max(0, ...trace.written));
			if (
				trace.fixed === null &&
				Math.abs(value - Number(value.toFixed(decimals))) > 1e-9
			)
				decimals = 2;

			const shown = show(Math.abs(value), decimals);
			const [unit] = trace.units.size === 1 ? trace.units.values() : [];
			const sign =
				value < 0 && Number(shown.replace(/[,.0]/g, "")) !== 0 ? "-" : "";

			return unit
				? `${sign}${unit.before}${shown}${unit.after}`
				: `${sign}${shown}`;
		}),
	);
}
export const readNumber = numberOf;
