import {
	$getTableNodeFromLexicalNodeOrThrow,
	$isSimpleTable,
	$moveTableColumn,
	$moveTableRow,
	TableCellHeaderStates,
	type TableCellNode,
	type TableRowNode,
} from "@lexical/table";
import { computeSheet } from "../../../../utils/sheet";

const collator = new Intl.Collator(undefined, {
	numeric: true,
	sensitivity: "base",
});
const NUMBER = /^[-+]?[$€£]?\d[\d,]*(\.\d+)?%?$/;
const REFERENCE = /\b[A-Z]+[1-9]\d*(?::[A-Z]+[1-9]\d*)?\b/gi;

export type TableOrder = {
	type: "row" | "column" | "sort";
	direction: -1 | 1;
};

/** Reorders existing cells in one editor update, keeping their formatting, sizes and formula targets. */
export function $orderTable(cell: TableCellNode, action: TableOrder) {
	const table = $getTableNodeFromLexicalNodeOrThrow(cell);
	if (!$isSimpleTable(table)) return;
	const rows = table.getChildren<TableRowNode>();
	const cells = rows.map((row) => row.getChildren<TableCellNode>());
	const grid = cells.map((row) => row.map((cell) => cell.getTextContent()));
	const rowOrder = rows.map((_, index) => index);
	const columnOrder = cells[0].map((_, index) => index);
	const rowIndex = cell.getParentOrThrow().getIndexWithinParent();
	const columnIndex = cell.getIndexWithinParent();
	const fixed = cells.map(
		(row) =>
			row.every((cell) => cell.hasHeaderState(TableCellHeaderStates.ROW)) ||
			row.some((cell) => /^total\b/i.test(cell.getTextContent().trim())),
	);

	if (action.type === "sort") {
		const indices = rowOrder.filter((index) => !fixed[index]);
		const results = computeSheet(grid);
		const sorted = [...indices].sort((a, b) => {
			const left = (results[a]?.[columnIndex] ?? grid[a][columnIndex]).trim();
			const right = (results[b]?.[columnIndex] ?? grid[b][columnIndex]).trim();
			// Empty cells stay at the end in either direction.
			if (!left || !right) return Number(!left) - Number(!right);
			const compare =
				NUMBER.test(left) && NUMBER.test(right)
					? Number(left.replace(/[,$€£%]/g, "")) -
						Number(right.replace(/[,$€£%]/g, ""))
					: collator.compare(left, right);
			return compare * action.direction;
		});
		indices.forEach((index, at) => {
			rowOrder[index] = sorted[at];
		});
		if (rowOrder.every((index, at) => index === at)) return;
		table.splice(
			0,
			rows.length,
			rowOrder.map((index) => rows[index]),
		);
	} else {
		const order = action.type === "row" ? rowOrder : columnOrder;
		const from = action.type === "row" ? rowIndex : columnIndex;
		const to = from + action.direction;
		if (to < 0 || to >= order.length) return;
		if (action.type === "row" && (fixed[from] || fixed[to])) return;
		[order[from], order[to]] = [order[to], order[from]];
		if (action.type === "row") $moveTableRow(table, from, to);
		else $moveTableColumn(table, from, to);
	}

	const rowPositions = positionsOf(rowOrder);
	const columnPositions = positionsOf(columnOrder);
	for (const row of cells)
		for (const cell of row)
			rewriteReferences(cell, rowPositions, columnPositions);
}

/** Each old coordinate's new position. */
function positionsOf(order: number[]) {
	const positions: number[] = [];
	order.forEach((old, next) => {
		positions[old] = next;
	});
	return positions;
}

/** Changes only reference text, keeping the other text nodes and their formatting intact. */
function rewriteReferences(
	cell: TableCellNode,
	rows: number[],
	columns: number[],
) {
	const nodes = cell.getAllTextNodes();
	const text = nodes.map((node) => node.getTextContent()).join("");
	if (!text.trim().startsWith("=")) return;
	let offset = 0;
	const spans = nodes.map((node) => {
		const start = offset;
		offset += node.getTextContentSize();
		return { node, start, end: offset };
	});
	// Work backwards so the offsets of earlier references stay valid.
	for (const match of [...text.matchAll(REFERENCE)].reverse()) {
		const next = referenceAt(match[0], rows, columns);
		if (next === match[0]) continue;
		const start = match.index;
		const end = start + match[0].length;
		const affected = spans.filter(
			(span) => span.start < end && span.end > start,
		);
		for (const span of [...affected].reverse()) {
			const from = Math.max(start, span.start) - span.start;
			const length = Math.min(end, span.end) - span.start - from;
			span.node.spliceText(from, length, span === affected[0] ? next : "");
		}
	}
}

function referenceAt(text: string, rows: number[], columns: number[]) {
	const [first, last] = text.split(":").map((ref) => {
		const letters = ref.match(/^[A-Z]+/i)?.[0] ?? "A";
		const column =
			[...letters.toUpperCase()].reduce(
				(value, char) => value * 26 + char.charCodeAt(0) - 64,
				0,
			) - 1;
		return [Number(ref.slice(letters.length)) - 1, column];
	});
	if (!last)
		return address(rows[first[0]] ?? first[0], columns[first[1]] ?? first[1]);
	// A move can split a range. Keep its exact cells as several arguments,
	// rather than widening the range and silently including unrelated values.
	const rowRuns = runs(first[0], last[0], rows);
	const columnRuns = runs(first[1], last[1], columns);
	return rowRuns
		.flatMap(([r0, r1]) =>
			columnRuns.map(([c0, c1]) => {
				const from = address(r0, c0);
				return r0 === r1 && c0 === c1 ? from : `${from}:${address(r1, c1)}`;
			}),
		)
		.join(",");
}

/** Consecutive coordinates can remain a range; references beyond the table do not move. */
function runs(first: number, last: number, positions: number[]) {
	const low = Math.min(first, last);
	const high = Math.max(first, last);
	const values = positions.slice(low, high + 1).sort((a, b) => a - b);
	const ranges: Array<[number, number]> = [];
	for (const value of values) {
		const previous = ranges.at(-1);
		if (previous && previous[1] + 1 === value) previous[1] = value;
		else ranges.push([value, value]);
	}
	if (high >= positions.length) {
		const from = Math.max(low, positions.length);
		const previous = ranges.at(-1);
		if (previous && previous[1] + 1 === from) previous[1] = high;
		else ranges.push([from, high]);
	}
	return ranges;
}

function address(row: number, column: number) {
	let letters = "";
	for (let value = column + 1; value > 0; value = Math.floor((value - 1) / 26))
		letters = String.fromCharCode(65 + ((value - 1) % 26)) + letters;
	return `${letters}${row + 1}`;
}
