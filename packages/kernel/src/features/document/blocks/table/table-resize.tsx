import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	$getTableNodeFromLexicalNodeOrThrow,
	$isTableRowNode,
} from "@lexical/table";
import { $getNearestNodeFromDOMNode } from "lexical";
import { useEffect } from "react";

/** How close to a cell's edge (px) the pointer grabs it, and the smallest a column or row may get. */
const GRAB = 6;
const MIN_COL = 76;
const MIN_ROW = 36;

type Edge =
	| { kind: "col"; cell: HTMLTableCellElement; index: number; x: number }
	| {
			kind: "row";
			row: HTMLTableRowElement;
			cell: HTMLTableCellElement;
			y: number;
	  };

/** The column a cell starts in: the widths of the cells before it, in columns. */
function startColumn(cell: HTMLTableCellElement) {
	let column = 0;
	for (
		let before = cell.previousElementSibling as HTMLTableCellElement | null;
		before;
		before = before.previousElementSibling as HTMLTableCellElement | null
	) {
		column += before.colSpan;
	}

	return column;
}

/** The edge of a cell the pointer is on, if any: the right edge shared with the next column, or the bottom edge. */
function edgeAt(event: MouseEvent, root: HTMLElement): Edge | null {
	const cell = (event.target as HTMLElement).closest<HTMLTableCellElement>(
		"td, th",
	);
	const table = cell?.closest<HTMLTableElement>("table.note-table");
	if (!(cell && table && root.contains(table))) return null;
	const rect = cell.getBoundingClientRect();
	const end = startColumn(cell) + cell.colSpan - 1;
	if (rect.right - event.clientX <= GRAB) {
		return { kind: "col", cell, index: end, x: rect.right };
	}
	const before = cell.previousElementSibling as HTMLTableCellElement | null;
	if (event.clientX - rect.left <= GRAB && before) {
		return {
			kind: "col",
			cell: before,
			index: startColumn(before) + before.colSpan - 1,
			x: rect.left,
		};
	}
	if (rect.bottom - event.clientY <= GRAB) {
		return {
			kind: "row",
			row: cell.parentElement as HTMLTableRowElement,
			cell,
			y: rect.bottom,
		};
	}

	return null;
}

/** Each column's width as drawn now, a merged cell's width shared among the columns it covers. */
function measureColumns(table: HTMLTableElement) {
	const widths: number[] = [];
	for (const cell of table.rows[0]?.cells ?? []) {
		const each = cell.getBoundingClientRect().width / cell.colSpan;
		for (let i = 0; i < cell.colSpan; i++) widths.push(each);
	}

	return widths;
}

/**
 * Drag a column's edge to resize it (the width moves between it and the next
 * column, so the table keeps its width) or a row's bottom edge to make it
 * taller. A thin guide shows the edge while you hover and drag; the sizes are
 * saved in the note.
 */
export function TableResizePlugin() {
	const [editor] = useLexicalComposerContext();

	useEffect(() => {
		const guide = document.createElement("div");
		guide.className =
			"pointer-events-none fixed z-40 rounded-[1px] bg-accent/85";
		guide.hidden = true;
		document.body.append(guide);

		const place = (table: HTMLTableElement, edge: Edge, at: number) => {
			const rect = table.getBoundingClientRect();
			const style = guide.style;
			if (edge.kind === "col") {
				style.left = `${at - 1}px`;
				style.top = `${rect.top}px`;
				style.width = "2px";
				style.height = `${rect.height}px`;
			} else {
				style.left = `${rect.left}px`;
				style.top = `${at - 1}px`;
				style.width = `${rect.width}px`;
				style.height = "2px";
			}
			guide.hidden = false;
		};

		const commitWidths = (cell: HTMLTableCellElement, widths: number[]) =>
			editor.update(
				() => {
					const node = $getNearestNodeFromDOMNode(cell);
					if (node)
						$getTableNodeFromLexicalNodeOrThrow(node).setColWidths(
							widths.map(Math.round),
						);
				},
				{ discrete: true },
			);

		const commitHeight = (row: HTMLTableRowElement, height: number) =>
			editor.update(
				() => {
					const node = $getNearestNodeFromDOMNode(row);
					if ($isTableRowNode(node)) node.setHeight(Math.round(height));
				},
				{ discrete: true },
			);

		let hover: Edge | null = null;
		let drag: (() => void) | null = null;

		const onMove = (event: MouseEvent, root: HTMLElement) => {
			if (drag) return;
			hover = edgeAt(event, root);
			root.style.cursor = hover
				? hover.kind === "col"
					? "col-resize"
					: "row-resize"
				: "";
			const table = hover?.cell.closest<HTMLTableElement>("table");
			if (hover && table)
				place(table, hover, hover.kind === "col" ? hover.x : hover.y);
			else guide.hidden = true;
		};

		const onDown = (event: MouseEvent) => {
			const edge = hover;
			const table = edge?.cell.closest<HTMLTableElement>("table");
			if (!(edge && table) || event.button !== 0) return;
			event.preventDefault();
			event.stopPropagation();
			document.body.style.cursor =
				edge.kind === "col" ? "col-resize" : "row-resize";

			if (edge.kind === "col") {
				const widths = measureColumns(table);
				commitWidths(edge.cell, widths);
				const cols = table.querySelectorAll<HTMLElement>(
					":scope > colgroup > col",
				);
				const startX = event.clientX;
				const start = [...widths];
				const last = widths.length - 1;
				const total = start.reduce((sum, width) => sum + width, 0);
				// The page the table sits in: a table narrower than it is filled by its last column;
				// a wider one scrolls sideways.
				const room = (table.parentElement ?? table).clientWidth;
				const fits = total <= room + 1;
				const move = (e: MouseEvent) => {
					widths.splice(0, widths.length, ...start);
					widths[edge.index] = Math.max(
						MIN_COL,
						start[edge.index] + e.clientX - startX,
					);
					const others = widths.reduce(
						(sum, width, i) => (i === last ? sum : sum + width),
						0,
					);
					if (edge.index !== last) {
						if (fits) widths[last] = Math.max(MIN_COL, room - others);
					} else widths[last] = Math.max(widths[last], room - others);
					widths.forEach((width, i) => {
						if (cols[i]) cols[i].style.width = `${width}px`;
					});
					place(table, edge, edge.x + widths[edge.index] - start[edge.index]);
				};
				drag = () => commitWidths(edge.cell, widths);
				window.addEventListener("mousemove", move);
				window.addEventListener("mouseup", finish, { once: true });
				removeMove = () => window.removeEventListener("mousemove", move);
			} else {
				const startY = event.clientY;
				const start = edge.row.getBoundingClientRect().height;
				let height = start;
				const move = (e: MouseEvent) => {
					height = Math.max(MIN_ROW, start + e.clientY - startY);
					edge.row.style.height = `${height}px`;
					place(table, edge, edge.y + height - start);
				};
				drag = () => commitHeight(edge.row, height);
				window.addEventListener("mousemove", move);
				window.addEventListener("mouseup", finish, { once: true });
				removeMove = () => window.removeEventListener("mousemove", move);
			}
		};

		let removeMove = () => {};
		function finish() {
			removeMove();
			drag?.();
			drag = null;
			hover = null;
			guide.hidden = true;
			document.body.style.cursor = "";
		}

		const handlers = {
			root: null as HTMLElement | null,
			move: (event: MouseEvent) =>
				handlers.root && onMove(event, handlers.root),
			leave: () => {
				if (drag) return;
				hover = null;
				guide.hidden = true;
			},
		};

		const unregister = editor.registerRootListener((root, previous) => {
			previous?.removeEventListener("mousemove", handlers.move);
			previous?.removeEventListener("mousedown", onDown, true);
			previous?.removeEventListener("mouseleave", handlers.leave);
			if (!root) return;
			handlers.root = root;
			root.addEventListener("mousemove", handlers.move);
			root.addEventListener("mousedown", onDown, true);
			root.addEventListener("mouseleave", handlers.leave);
		});

		return () => {
			unregister();
			handlers.root?.removeEventListener("mousemove", handlers.move);
			handlers.root?.removeEventListener("mousedown", onDown, true);
			handlers.root?.removeEventListener("mouseleave", handlers.leave);
			removeMove();
			guide.remove();
			document.body.style.cursor = "";
		};
	}, [editor]);

	return null;
}
