/**
 * Formulas for a table: a cell that starts with "=" such as `=SUM(B2:B5)`.
 * Columns are letters and rows are numbers counted from the header row, so the
 * first row of figures under a header is row 2, as in any spreadsheet.
 */

const FUNCTIONS = ["SUM", "AVG", "AVERAGE", "MIN", "MAX", "COUNT"] as const;
const CALL = new RegExp(
	`^=\\s*(${FUNCTIONS.join("|")})\\(([^)]*)\\)\\s*$`,
	"i",
);
const REF = /^([A-Z]+)(\d+)$/i;
const NUMBER = /^[-+]?[$€£]?\d[\d,]*(\.\d+)?%?$/;
const ERROR = "#ERR";

const column = (letters: string) =>
	[...letters.toUpperCase()].reduce(
		(n, c) => n * 26 + c.charCodeAt(0) - 64,
		0,
	) - 1;

function numberOf(text: string): number | null {
	const plain = text.trim();
	if (!NUMBER.test(plain)) return null;

	return Number(plain.replace(/[,$€£%]/g, ""));
}

/** The numbers an argument stands for: a cell, a range, or a plain number. */
function valuesOf(
	arg: string,
	grid: string[][],
	value: (r: number, c: number) => number | null,
	decimals: number[],
) {
	const part = arg.trim();
	const range = /^([A-Z]+\d+):([A-Z]+\d+)$/i.exec(part);
	const single = REF.exec(part);
	const cells: Array<[number, number]> = [];
	if (range) {
		const from = REF.exec(range[1]);
		const to = REF.exec(range[2]);
		if (!from || !to) return null;
		const [r0, r1] = [Number(from[2]) - 1, Number(to[2]) - 1].sort(
			(a, b) => a - b,
		);
		const [c0, c1] = [column(from[1]), column(to[1])].sort((a, b) => a - b);
		for (let r = r0; r <= r1; r++)
			for (let c = c0; c <= c1; c++) cells.push([r, c]);
	} else if (single) {
		cells.push([Number(single[2]) - 1, column(single[1])]);
	} else {
		const literal = numberOf(part);

		return literal === null ? null : [literal];
	}

	return cells
		.flatMap(([r, c]) => {
			if (grid[r]?.[c] === undefined) return [];
			// The decimals a cell is written with, so 62.80 stays 62.80 in a total.
			decimals.push((grid[r][c].split(".")[1] ?? "").replace(/\D/g, "").length);

			return [value(r, c)];
		})
		.filter((v): v is number => v !== null);
}

function show(n: number, decimals: number) {
	return n.toLocaleString("en-US", {
		minimumFractionDigits: decimals,
		maximumFractionDigits: decimals,
	});
}

/**
 * The shown result of every formula cell in a grid of cell texts; null for a
 * cell that is not a formula. A formula may use cells that are formulas.
 */
export function computeSheet(grid: string[][]): Array<Array<string | null>> {
	const memo = new Map<string, number | null>();
	const decimalsSeen = new Map<string, number>();

	const value = (r: number, c: number, depth = 0): number | null => {
		const key = `${r}:${c}`;
		const text = grid[r]?.[c] ?? "";
		if (!text.trim().startsWith("=")) return numberOf(text);
		if (memo.has(key)) return memo.get(key) ?? null;
		memo.set(key, null); // a formula that refers to itself ends here
		if (depth > 8) return null;
		const call = CALL.exec(text.trim());
		if (!call) return null;
		const written: number[] = [];
		const pieces = call[2]
			.split(",")
			.map((arg) =>
				valuesOf(arg, grid, (rr, cc) => value(rr, cc, depth + 1), written),
			);
		if (pieces.some((p) => p === null)) return null;
		const values = (pieces as number[][]).flat();
		const fn = call[1].toUpperCase();
		const result =
			fn === "COUNT"
				? values.length
				: values.length === 0
					? 0
					: fn === "SUM"
						? values.reduce((a, b) => a + b, 0)
						: fn === "MIN"
							? Math.min(...values)
							: fn === "MAX"
								? Math.max(...values)
								: values.reduce((a, b) => a + b, 0) / values.length;
		// Keep the most decimals its inputs are written with, to two at most.
		const decimals = Math.min(2, Math.max(0, ...written));
		decimalsSeen.set(
			key,
			fn === "AVG" || fn === "AVERAGE" ? Math.max(decimals, 1) : decimals,
		);
		memo.set(key, result);

		return result;
	};

	return grid.map((row, r) =>
		row.map((text, c) => {
			if (!text.trim().startsWith("=")) return null;
			const result = value(r, c);

			return result === null
				? ERROR
				: show(result, decimalsSeen.get(`${r}:${c}`) ?? 0);
		}),
	);
}
