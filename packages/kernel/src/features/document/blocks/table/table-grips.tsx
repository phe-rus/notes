import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	$deleteTableColumnAtSelection,
	$deleteTableRowAtSelection,
	$getTableNodeFromLexicalNodeOrThrow,
	$insertTableColumnAtSelection,
	$insertTableRowAtSelection,
	$isTableCellNode,
	TableCellHeaderStates,
} from "@lexical/table";
import { $findMatchingParent } from "@lexical/utils";
import { ArrowDownIcon } from "@passui/icons/arrow-down";
import { ArrowLeftIcon } from "@passui/icons/arrow-left";
import { ArrowRightIcon } from "@passui/icons/arrow-right";
import { ArrowUpIcon } from "@passui/icons/arrow-up";
import { EraserIcon } from "@passui/icons/eraser";
import { HeadingIcon } from "@passui/icons/heading";
import { PlusSignIcon } from "@passui/icons/plus-sign";
import { TextAlignCenterIcon } from "@passui/icons/text-align-center";
import { TextAlignLeftIcon } from "@passui/icons/text-align-left";
import { TextAlignRightIcon } from "@passui/icons/text-align-right";
import { TrashIcon } from "@passui/icons/trash";
import { cn } from "@passui/react/cn";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import {
	$createParagraphNode,
	$getNearestNodeFromDOMNode,
	$getSelection,
	$isElementNode,
	$isRangeSelection,
	type ElementFormatType,
} from "lexical";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { $orderTable, type TableOrder } from "./table-order";

type Hover = { cell: HTMLTableCellElement; table: HTMLTableElement };

/** The column a cell starts in. */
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

/** The cell of a row that covers a column, if the row has one there. */
function cellAt(row: HTMLTableRowElement, column: number) {
	let at = 0;
	for (const cell of row.cells) {
		if (column < at + cell.colSpan) return cell;
		at += cell.colSpan;
	}

	return undefined;
}

/**
 * The quiet handles of a table: a grip over the column and one beside the row
 * under the pointer, each opening a menu (insert before or after, clear,
 * delete). The cell the caret is in gets an outline. Only the page is drawn
 * here; the table itself is changed through Lexical's own operations.
 */
export function TableGripsPlugin() {
	const [editor] = useLexicalComposerContext();
	const [hover, setHover] = useState<Hover | null>(null);
	const [, redraw] = useState(0);
	const keep = useRef(false);
	const timer = useRef<number>(0);

	useEffect(() => {
		const leave = () => {
			window.clearTimeout(timer.current);
			timer.current = window.setTimeout(() => {
				if (!keep.current) setHover(null);
			}, 220);
		};
		const move = (event: MouseEvent) => {
			const cell = (event.target as HTMLElement).closest<HTMLTableCellElement>(
				"td, th",
			);
			const table = cell?.closest<HTMLTableElement>("table.note-table");
			window.clearTimeout(timer.current);
			if (cell && table) {
				setHover((now) => (now?.cell === cell ? now : { cell, table }));
			} else leave();
		};
		const unregister = editor.registerRootListener((root, previous) => {
			previous?.removeEventListener("mousemove", move);
			previous?.removeEventListener("mouseleave", leave);
			root?.addEventListener("mousemove", move);
			root?.addEventListener("mouseleave", leave);
		});
		// Handles follow the page when it scrolls or the table changes.
		// At most one redraw a frame, so scrolling and typing never queue layout work.
		let frame = 0;
		const again = () => {
			if (frame) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				redraw((count) => count + 1);
			});
		};
		window.addEventListener("scroll", again, true);
		window.addEventListener("resize", again);
		const unlisten = editor.registerUpdateListener(
			({ editorState, dirtyLeaves, dirtyElements, tags }) => {
				// Handles step aside while the text is being written, and come back with the pointer.
				if (
					(dirtyLeaves.size > 0 || dirtyElements.size > 0) &&
					!tags.has("collaboration")
				) {
					keep.current = false;
					setHover((now) => (now ? null : now));
				}
				// The cell with the caret in it is outlined; the mark lives on the page only.
				const next = editorState.read(() => {
					const selection = $getSelection();
					if (!$isRangeSelection(selection)) return null;
					const cell = $findMatchingParent(
						selection.anchor.getNode(),
						$isTableCellNode,
					);

					return cell ? editor.getElementByKey(cell.getKey()) : null;
				});
				for (const marked of editor
					.getRootElement()
					?.querySelectorAll("[data-focus]") ?? []) {
					if (marked !== next) marked.removeAttribute("data-focus");
				}
				if (next && !next.hasAttribute("data-focus"))
					next.setAttribute("data-focus", "");
			},
		);

		return () => {
			unregister();
			unlisten();
			window.removeEventListener("scroll", again, true);
			window.removeEventListener("resize", again);
			window.clearTimeout(timer.current);
			cancelAnimationFrame(frame);
		};
	}, [editor]);

	if (!hover?.cell.isConnected) return null;
	const { cell, table } = hover;
	const row = cell.parentElement as HTMLTableRowElement;
	const tableBox = table.getBoundingClientRect();
	// The page the table scrolls in: handles stay inside it.
	const pageBox = (table.parentElement ?? table).getBoundingClientRect();
	const rowBox = row.getBoundingClientRect();
	const column = startColumn(cell);
	const rows = [...table.rows];
	const simple = rows.every(
		(row) =>
			row.cells.length === rows[0].cells.length &&
			[...row.cells].every((cell) => cell.colSpan === 1 && cell.rowSpan === 1),
	);
	const fixed = rows.map(
		(row) =>
			[...row.cells].every((cell) => cell.tagName === "TH") ||
			[...row.cells].some((cell) =>
				/^total\b/i.test(cell.textContent?.trim() ?? ""),
			),
	);
	const canMoveRow = (direction: -1 | 1) => {
		const to = row.rowIndex + direction;
		return (
			simple &&
			to >= 0 &&
			to < rows.length &&
			!fixed[row.rowIndex] &&
			!fixed[to]
		);
	};
	const canSort = simple && fixed.filter((value) => !value).length > 1;
	const head = cellAt(table.rows[0], column) ?? cell;
	const headBox = head.getBoundingClientRect();

	/** Puts the caret in a cell (the hovered one unless told), then runs one of Lexical's table operations. */
	const act = (run: () => void, at: HTMLTableCellElement = cell) =>
		editor.update(() => {
			const node = $getNearestNodeFromDOMNode(at);
			const target = node && $findMatchingParent(node, $isTableCellNode);
			if (!target) return;
			target.selectEnd();
			run();
		});

	const clear = (cells: Array<HTMLTableCellElement | undefined>) =>
		editor.update(() => {
			for (const dom of cells) {
				const node = dom && $getNearestNodeFromDOMNode(dom);
				const target = node && $findMatchingParent(node, $isTableCellNode);
				if (!target) continue;
				target.clear();
				target.append($createParagraphNode());
			}
		});

	const order = (action: TableOrder) =>
		act(() => {
			const node = $getNearestNodeFromDOMNode(cell);
			const target = node && $findMatchingParent(node, $isTableCellNode);
			if (target) $orderTable(target, action);
		});

	/** Sets how the text sits in each of these cells. */
	const align = (
		cells: Array<HTMLTableCellElement | undefined>,
		format: ElementFormatType,
	) =>
		editor.update(() => {
			for (const dom of cells) {
				const node = dom && $getNearestNodeFromDOMNode(dom);
				const target = node && $findMatchingParent(node, $isTableCellNode);
				if (!target) continue;
				for (const child of target.getChildren()) {
					if ($isElementNode(child)) child.setFormat(format);
				}
			}
		});

	/** Turns the first row into a header row, or back into plain cells. */
	const toggleHeader = () =>
		editor.update(() => {
			for (const dom of table.rows[0]?.cells ?? []) {
				const node = $getNearestNodeFromDOMNode(dom);
				const target = node && $findMatchingParent(node, $isTableCellNode);
				target?.toggleHeaderStyle(TableCellHeaderStates.ROW);
			}
		});

	const ours = {
		onMouseEnter: () => {
			keep.current = true;
			window.clearTimeout(timer.current);
		},
		onMouseLeave: () => {
			keep.current = false;
		},
	};
	const open = ({ open }: { open: boolean }) => {
		keep.current = open;
	};

	return createPortal(
		<>
			<Grip
				label="Column"
				vertical={false}
				style={{
					left: Math.min(
						Math.max(headBox.left + headBox.width / 2 - 16, pageBox.left),
						pageBox.right - 32,
					),
					top: tableBox.top - 15,
				}}
				ours={ours}
				onOpenChange={open}
			>
				<Item
					icon={<ArrowLeftIcon />}
					onSelect={() => act(() => $insertTableColumnAtSelection(false))}
				>
					Insert column left
				</Item>
				<Item
					icon={<ArrowRightIcon />}
					onSelect={() => act(() => $insertTableColumnAtSelection(true))}
				>
					Insert column right
				</Item>
				<DropdownMenuSeparator />
				<Item
					icon={<ArrowLeftIcon />}
					disabled={!simple || column === 0}
					onSelect={() => order({ type: "column", direction: -1 })}
				>
					Move column left
				</Item>
				<Item
					icon={<ArrowRightIcon />}
					disabled={!simple || column === rows[0].cells.length - 1}
					onSelect={() => order({ type: "column", direction: 1 })}
				>
					Move column right
				</Item>
				<DropdownMenuSeparator />
				<Item
					icon={<ArrowUpIcon />}
					disabled={!canSort}
					onSelect={() => order({ type: "sort", direction: 1 })}
				>
					Sort ascending
				</Item>
				<Item
					icon={<ArrowDownIcon />}
					disabled={!canSort}
					onSelect={() => order({ type: "sort", direction: -1 })}
				>
					Sort descending
				</Item>
				<DropdownMenuSeparator />
				{(
					[
						["Align left", "left", <TextAlignLeftIcon key="l" />],
						["Align center", "center", <TextAlignCenterIcon key="c" />],
						["Align right", "right", <TextAlignRightIcon key="r" />],
					] as const
				).map(([label, format, icon]) => (
					<Item
						key={format}
						icon={icon}
						onSelect={() =>
							align(
								[...table.rows].map((r) => cellAt(r, column)),
								format,
							)
						}
					>
						{label}
					</Item>
				))}
				<DropdownMenuSeparator />
				<Item
					icon={<EraserIcon />}
					onSelect={() => clear([...table.rows].map((r) => cellAt(r, column)))}
				>
					Clear column
				</Item>
				<Item
					icon={<TrashIcon />}
					onSelect={() => act(() => $deleteTableColumnAtSelection())}
				>
					Delete column
				</Item>
			</Grip>
			<Grip
				label="Row"
				vertical
				style={{
					left: pageBox.left - 15,
					top: rowBox.top + rowBox.height / 2 - 16,
				}}
				ours={ours}
				onOpenChange={open}
			>
				<Item
					icon={<ArrowUpIcon />}
					onSelect={() => act(() => $insertTableRowAtSelection(false))}
				>
					Insert row above
				</Item>
				<Item
					icon={<ArrowDownIcon />}
					onSelect={() => act(() => $insertTableRowAtSelection(true))}
				>
					Insert row below
				</Item>
				<DropdownMenuSeparator />
				<Item
					icon={<ArrowUpIcon />}
					disabled={!canMoveRow(-1)}
					onSelect={() => order({ type: "row", direction: -1 })}
				>
					Move row up
				</Item>
				<Item
					icon={<ArrowDownIcon />}
					disabled={!canMoveRow(1)}
					onSelect={() => order({ type: "row", direction: 1 })}
				>
					Move row down
				</Item>
				<DropdownMenuSeparator />
				<Item icon={<HeadingIcon />} onSelect={toggleHeader}>
					Header row
				</Item>
				<Item icon={<EraserIcon />} onSelect={() => clear([...row.cells])}>
					Clear row
				</Item>
				<Item
					icon={<TrashIcon />}
					onSelect={() => act(() => $deleteTableRowAtSelection())}
				>
					Delete row
				</Item>
				<DropdownMenuSeparator />
				<Item
					icon={<TrashIcon />}
					onSelect={() =>
						act(() => {
							const node = $getNearestNodeFromDOMNode(cell);
							if (node) $getTableNodeFromLexicalNodeOrThrow(node).remove();
						})
					}
				>
					Delete table
				</Item>
			</Grip>
			<AddButton
				label="Add column"
				style={{
					left: Math.min(tableBox.right, pageBox.right) + 6,
					top: tableBox.top + tableBox.height / 2 - 10,
				}}
				ours={ours}
				onClick={() =>
					act(
						() => $insertTableColumnAtSelection(true),
						row.cells[row.cells.length - 1],
					)
				}
			/>
			<AddButton
				label="Add row"
				style={{
					left: Math.min(tableBox.right, pageBox.right) - 26,
					top: tableBox.bottom + 6,
				}}
				ours={ours}
				onClick={() =>
					act(
						() => $insertTableRowAtSelection(true),
						table.rows[table.rows.length - 1]?.cells[0],
					)
				}
			/>
		</>,
		document.body,
	);
}

/** A small round plus on the table's right or bottom edge: one more column or row at the end. */
function AddButton({
	label,
	style,
	ours,
	onClick,
}: {
	label: string;
	style: React.CSSProperties;
	ours: { onMouseEnter: () => void; onMouseLeave: () => void };
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			style={style}
			{...ours}
			onMouseDown={(event) => event.preventDefault()}
			onClick={onClick}
			className="fixed z-20 grid size-5 place-items-center rounded-full bg-fill text-label-tertiary outline-none transition-colors hover:bg-accent-soft hover:text-accent-text [&_svg]:size-3"
		>
			<PlusSignIcon />
		</button>
	);
}

function Item({
	icon,
	disabled,
	onSelect,
	children,
}: {
	icon: ReactNode;
	disabled?: boolean;
	onSelect: () => void;
	children: ReactNode;
}) {
	return (
		<DropdownMenuItem
			value={String(children)}
			disabled={disabled}
			className="gap-2 text-footnote! [&_svg]:size-4"
			onSelect={onSelect}
		>
			{icon}
			{children}
		</DropdownMenuItem>
	);
}

/** A small pill of three dots on the edge of the table: the handle of a column or a row. */
function Grip({
	label,
	vertical,
	style,
	ours,
	onOpenChange,
	children,
}: {
	label: string;
	vertical: boolean;
	style: React.CSSProperties;
	ours: { onMouseEnter: () => void; onMouseLeave: () => void };
	onOpenChange: (details: { open: boolean }) => void;
	children: ReactNode;
}) {
	return (
		<div className="fixed z-20" style={style} {...ours}>
			<DropdownMenu placement="bottom-start" onOpenChange={onOpenChange}>
				<DropdownMenuTrigger
					render={
						<button
							type="button"
							aria-label={`${label} options`}
							onMouseDown={(event) => event.preventDefault()}
							className={cn(
								"grid place-items-center rounded-full bg-fill text-xs leading-none tracking-[0.05em] text-label-tertiary outline-none transition-colors hover:bg-accent-soft hover:text-accent-text data-[state=open]:bg-accent-soft data-[state=open]:text-accent-text",
								vertical ? "h-8 w-[0.8125rem]" : "h-[0.8125rem] w-8",
							)}
						/>
					}
				>
					<span
						aria-hidden
						className={cn(
							vertical && "tracking-widest [writing-mode:vertical-rl]",
						)}
					>
						···
					</span>
				</DropdownMenuTrigger>
				<DropdownMenuContent>{children}</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);
}
