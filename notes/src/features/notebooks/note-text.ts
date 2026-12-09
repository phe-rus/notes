import { computeSheet } from "@notables/kernel/utils/sheet";

const PREVIEW_LENGTH = 140;

/** The start of a note's text on one line, for lists. The first line is the title, which a list already shows as the name. */
export function previewOf(text: string) {
	return text
		.split("\n")
		.slice(1)
		.map((line) => {
			const row = parseLine(line);

			return row.amount ? `${row.text} ${row.amount}` : row.text;
		})
		.join("\n")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, PREVIEW_LENGTH);
}

/** The notes in a folder and in every folder beneath it, newest first. "All notes" lists every note. */
export type PreviewLine = {
	kind: "check" | "bullet" | "number" | "heading" | "text";
	done: boolean;
	text: string;
	/** A line that ends in a number ("Rent 1,150") splits into its label and amount. */
	amount?: string;
};

const AMOUNT = /^(.*\S)\s+([-+]?[$€£]?\d[\d,]*(?:\.\d+)?[%kKmM]?)$/;

/** Reads the light markers the editor leaves in a note's saved text. */
export function parseLine(line: string): PreviewLine {
	const row = parseMarked(line);
	const split =
		row.kind === "text" || row.kind === "bullet" ? AMOUNT.exec(row.text) : null;

	return split ? { ...row, text: split[1], amount: split[2] } : row;
}

function parseMarked(line: string): PreviewLine {
	const check = /^- \[( |x)\] (.*)$/.exec(line);
	if (check) return { kind: "check", done: check[1] === "x", text: check[2] };
	const bullet = /^- (.*)$/.exec(line);
	if (bullet) return { kind: "bullet", done: false, text: bullet[1] };
	const number = /^\d+\. (.*)$/.exec(line);
	if (number) return { kind: "number", done: false, text: number[1] };
	const heading = /^## (.*)$/.exec(line);
	if (heading) return { kind: "heading", done: false, text: heading[1] };

	return { kind: "text", done: false, text: line };
}

/** What a card shows of a note: its lines after the title, as blocks, without blanks. */
export function previewLines(text: string, max = 7): PreviewLine[] {
	return text
		.split("\n")
		.slice(1)
		.filter((line) => line.trim() !== "")
		.slice(0, max)
		.map(parseLine);
}

export type Budget = {
	income: number;
	spent: number;
	left: number;
	/** The biggest spending rows, each with its share of the biggest one (0 to 1). */
	top: Array<{ label: string; amount: number; share: number }>;
};

const toNumber = (amount: string) =>
	Number.parseFloat(amount.replace(/[^\d.-]/g, "")) || 0;

/**
 * A note with an Income and a Spending section of "name amount" rows is a
 * budget: it reads as how much is left and where the money goes.
 */
export function budgetOf(text: string): Budget | null {
	let section: "income" | "spending" | null = null;
	const income: number[] = [];
	const spending: Array<{ label: string; amount: number }> = [];
	for (const raw of text.split("\n").slice(1)) {
		const line = parseLine(raw);
		if (
			line.kind === "heading" ||
			/^(income|earnings|spending|expenses)$/i.test(line.text)
		) {
			const name = line.text.toLowerCase();
			section = /income|earn|salary/.test(name)
				? "income"
				: /spend|expense|cost/.test(name)
					? "spending"
					: null;
			continue;
		}
		if (!section || !line.amount) continue;
		const amount = toNumber(line.amount);
		if (section === "income") income.push(amount);
		else spending.push({ label: line.text, amount });
	}
	if (income.length === 0 || spending.length === 0) return null;
	const total = income.reduce((sum, n) => sum + n, 0);
	const spent = spending.reduce((sum, row) => sum + row.amount, 0);
	const biggest = Math.max(...spending.map((row) => row.amount), 1);

	return {
		income: total,
		spent,
		left: total - spent,
		top: [...spending]
			.sort((a, b) => b.amount - a.amount)
			.slice(0, 2)
			.map((row) => ({ ...row, share: row.amount / biggest })),
	};
}

export type Countdown = {
	/** Whole days from today: 0 is today, negative is past. */
	days: number;
	date: Date;
	/** What is still to do, when the note has a checklist. */
	open: number;
	done: number;
};

const MONTHS = [
	"jan",
	"feb",
	"mar",
	"apr",
	"may",
	"jun",
	"jul",
	"aug",
	"sep",
	"oct",
	"nov",
	"dec",
];
const DATE =
	/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:,?\s+(\d{4}))?/i;
const OCCASION =
	/birthday|wedding|trip|flight|deadline|due|party|anniversary|holiday/i;

/** A note named for an occasion that mentions a date counts down to it. */
export function countdownOf(
	name: string,
	text: string,
	now: number,
): Countdown | null {
	if (!OCCASION.test(name)) return null;
	const found = DATE.exec(text);
	if (!found) return null;
	const today = new Date(now);
	const month = MONTHS.indexOf(found[2].toLowerCase());
	const date = new Date(
		found[3] ? Number(found[3]) : today.getFullYear(),
		month,
		Number(found[1]),
	);
	const midnight = new Date(
		today.getFullYear(),
		today.getMonth(),
		today.getDate(),
	);
	const lines = text.split("\n").map(parseLine);

	return {
		days: Math.round((date.getTime() - midnight.getTime()) / 86_400_000),
		date,
		open: lines.filter((l) => l.kind === "check" && !l.done).length,
		done: lines.filter((l) => l.kind === "check" && l.done).length,
	};
}

export type Secrets = {
	/** Rows of "label: value". Secret values are never kept for the card, only whether a row is one. */
	rows: Array<{ label: string; value: string | null }>;
};

const SECRET = /password|passcode|pin|secret|key|token/i;
const VAULT = /password|login|logins|wi-?fi|account|credential/i;

/** A note named like a vault of logins reads as a card whose secrets stay hidden. */
export function secretsOf(name: string, text: string): Secrets | null {
	if (!VAULT.test(name)) return null;
	const rows = text
		.split("\n")
		.slice(1)
		.map((line) => /^(.{1,40}?):\s*(.+)$/.exec(line))
		.filter((m): m is RegExpExecArray => m !== null)
		.map(([, label, value]) => ({
			label,
			// A secret's value is dropped here, so it can never reach the card.
			value: SECRET.test(label) ? null : value,
		}));

	return rows.length > 0 ? { rows: rows.slice(0, 4) } : null;
}

/** The rows of a note that holds a grid ("| a | b |" lines); null when it has none. */
export function gridOf(text: string): string[][] | null {
	const rows = text
		.split("\n")
		.filter((line) => /^\|.*\|$/.test(line.trim()))
		.map((line) =>
			line
				.trim()
				.slice(1, -1)
				.split("|")
				.map((cell) => cell.trim()),
		);

	if (rows.length < 2) return null;
	// Formula cells show what they work out to.
	const results = computeSheet(rows);

	return rows.map((row, r) => row.map((cell, c) => results[r]?.[c] ?? cell));
}

export type ColumnTotal = {
	label: string;
	/** A column that adds up shows its sum; a column of scores shows its average. */
	mode: "sum" | "average";
	value: number;
	decimals: number;
};

/** Columns whose numbers are one thing each (a price, a level, an age), so adding them up means nothing. */
const NOT_ADDITIVE =
	/price|rate|reorder|minimum|\bmin\b|\bmax\b|level|\bage\b|size|year|^#$|\bid\b|^no\.?$|^total$|%|per |each|unit|length|\bkg\b|number/i;
/** Columns of marks or ratings, where the average is the useful figure. */
const SCORE_LIKE = /score|rating|grade|mark|technical|communication|culture/i;

const PAIRS: [RegExp, RegExp, string][] = [
	[/planned|budget|expected|target/i, /spent|actual/i, "Left"],
	[/\bdue\b|owed|price|fee|billed|invoice/i, /paid|received/i, "Outstanding"],
];

const asNumber = (cell: string | undefined) =>
	(cell ?? "").replace(/[,$€£]/g, "");
const isNumber = (cell: string) => /^-?\d+(\.\d+)?$/.test(cell);

/** The numeric columns of a grid (header row first) that are worth adding up, plus what is left when a plan meets what was spent. */
export function totalsOf(rows: string[][]): ColumnTotal[] {
	const [header, ...everyRow] = rows;
	// A row of its own totals is not counted again.
	const body = everyRow.filter((row) => !/^total/i.test(row[0] ?? ""));
	if (!header || body.length === 0) return [];

	const columns = header.flatMap((label, column) => {
		const cells = body.map((row) => asNumber(row[column]));
		if (!cells.every(isNumber)) return [];
		const decimals = Math.max(
			...cells.map((cell) => cell.split(".")[1]?.length ?? 0),
		);
		// Sum in the written units, so decimal amounts never drift.
		const scale = 10 ** decimals;
		const sum =
			cells.reduce(
				(total, cell) => total + Math.round(Number(cell) * scale),
				0,
			) / scale;

		return [{ label, column, sum, count: cells.length, decimals }];
	});

	const shown: ColumnTotal[] = [];
	for (const c of columns) {
		if (SCORE_LIKE.test(c.label)) {
			shown.push({
				label: c.label,
				mode: "average",
				value: c.sum / c.count,
				decimals: c.decimals,
			});
		} else if (!NOT_ADDITIVE.test(c.label)) {
			shown.push({
				label: c.label,
				mode: "sum",
				value: c.sum,
				decimals: c.decimals,
			});
		}
	}
	for (const [plan, done, name] of PAIRS) {
		const a = columns.find((c) => plan.test(c.label));
		const b = columns.find((c) => done.test(c.label));
		if (a && b && a !== b) {
			const decimals = Math.max(a.decimals, b.decimals);
			const scale = 10 ** decimals;
			shown.push({
				label: name,
				mode: "sum",
				value: Math.round(a.sum * scale - b.sum * scale) / scale,
				decimals,
			});
			break;
		}
	}

	// A yes/no "Paid" column beside an amount: what is still to pay.
	const paidAt = header.findIndex((h) => /^(paid|settled)$/i.test(h));
	const amount = columns.find(
		(c) =>
			/amount|cost|bill|fee|balance|owed/i.test(c.label) &&
			!NOT_ADDITIVE.test(c.label),
	);
	if (paidAt >= 0 && amount && !shown.some((c) => c.label === "Outstanding")) {
		const open = body.filter((row) => /^(no|false)$/i.test(row[paidAt] ?? ""));
		const decimals = amount.decimals;
		const scale = 10 ** decimals;
		const value =
			open.reduce(
				(n, row) =>
					n + Math.round(Number(asNumber(row[amount.column])) * scale),
				0,
			) / scale;
		if (open.length > 0)
			shown.push({ label: "Still to pay", mode: "sum", value, decimals });
	}

	return shown;
}

export type GridFlag = { label: string; items: string[] };

/** Rows that need attention: stock at or under its reorder level, and rows still marked "no" in a yes/no column. */
export function flagsOf(rows: string[][]): GridFlag[] {
	const [header, ...body] = rows;
	if (!header || body.length === 0) return [];
	const flags: GridFlag[] = [];
	const name = (row: string[]) => row[0] ?? "";

	const stock = header.findIndex((h) =>
		/stock|\bqty\b|quantity|on hand/i.test(h),
	);
	const reorder = header.findIndex((h) => /reorder|minimum|\bmin\b/i.test(h));
	if (stock >= 0 && reorder >= 0) {
		const low = body.filter((row) => {
			const have = asNumber(row[stock]);
			const need = asNumber(row[reorder]);
			return isNumber(have) && isNumber(need) && Number(have) < Number(need);
		});
		if (low.length > 0)
			flags.push({ label: "Low stock", items: low.map(name) });
	}

	header.forEach((label, column) => {
		if (column === 0) return;
		const cells = body.map((row) => (row[column] ?? "").toLowerCase());
		if (!cells.every((cell) => /^(yes|no|true|false)$/.test(cell))) return;
		const open = body.filter((_, i) => /^(no|false)$/.test(cells[i] ?? ""));
		if (open.length > 0) {
			flags.push({
				label: `Not ${label.toLowerCase()}`,
				items: open.map(name),
			});
		}
	});

	return flags;
}

/** Every #tag written in the notes with the notes that carry it: most used first, then by name. */
