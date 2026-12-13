import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ArrowDownIcon } from "@passui/icons/arrow-down";
import { ArrowUpIcon } from "@passui/icons/arrow-up";
import { CopyIcon } from "@passui/icons/copy";
import { DragHandleIcon } from "@passui/icons/drag-handle";
import { DuplicateIcon } from "@passui/icons/duplicate";
import { PlusIcon } from "@passui/icons/plus";
import { TrashIcon } from "@passui/icons/trash";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import {
	$createParagraphNode,
	$createTextNode,
	$getNearestNodeFromDOMNode,
	$isElementNode,
	$isRootNode,
	$isTextNode,
	$parseSerializedNode,
	$setState,
	type LexicalNode,
	type SerializedLexicalNode,
} from "lexical";
import {
	type PointerEvent,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { tintState } from "./blocks/block-tint";
import {
	$createColumnNode,
	$createColumnsNode,
	$isColumnNode,
	$isColumnsNode,
} from "./blocks/columns-node";
import { type BlockType, setBlockType } from "./document";
import {
	backgroundColorValue,
	COLOR_LABELS,
	NOTE_COLORS,
	type NoteColor,
} from "./text-colors";
import { useBlockHold } from "./use-block-hold";

/** How close to the page's left or right edge a drop makes a column instead of a line. */
const SIDE = 56;

/** Block menu panels: tighter corners, and a gap kept from the screen edge when the list is tall. */
const MENU_PANEL =
	"max-h-[calc(var(--available-height,24rem)-1rem)]! [--squircle-radius:0.875rem]!";

export const TURN_INTO: Array<[string, BlockType]> = [
	["Text", "body"],
	["Title", "title"],
	["Heading", "heading"],
	["Subheading", "subheading"],
	["Heading 4", "heading4"],
	["Heading 5", "heading5"],
	["Heading 6", "heading6"],
	["Bulleted list", "bullet"],
	["Numbered list", "number"],
	["Checklist", "check"],
	["Quote", "quote"],
	["Callout", "callout"],
	["Code", "code"],
];

/** A node and everything under it as plain data, to make a copy of it. */
function $toJSON(node: LexicalNode): SerializedLexicalNode {
	const json = node.exportJSON() as SerializedLexicalNode & {
		children?: unknown[];
	};
	if ($isElementNode(node)) json.children = node.getChildren().map($toJSON);

	return json;
}

/** The block the pointer is beside: one of the page's blocks, or one inside the column it is over. */
function blockAt(root: HTMLElement, x: number, y: number): HTMLElement | null {
	const column = [...root.querySelectorAll<HTMLElement>(".note-column")].find(
		(el) => {
			const box = el.getBoundingClientRect();

			return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
		},
	);
	const list = [...(column ?? root).children].filter(
		(el): el is HTMLElement => el instanceof HTMLElement,
	);
	for (const el of list) {
		const box = el.getBoundingClientRect();
		if (y >= box.top - 4 && y <= box.bottom + 4) return el;
	}

	return null;
}

/** Selects everything in a block, so a block type applies to all of it (a whole list, not one item). */
function $selectAll(node: LexicalNode) {
	const first = ($isElementNode(node) && node.getFirstDescendant()) || node;
	const last = ($isElementNode(node) && node.getLastDescendant()) || node;
	const selection = first.selectStart();
	if ($isTextNode(last)) {
		selection.focus.set(last.getKey(), last.getTextContentSize(), "text");
	} else if ($isElementNode(last)) {
		selection.focus.set(last.getKey(), last.getChildrenSize(), "element");
	}
}

/**
 * A grip beside the block under the pointer: drag it to move the block (Lexical
 * draws the hover grip), or click it for "Turn into" and delete. Pointer events
 * move the block; PassUI owns the menu.
 */
export function DragHandlePlugin({ anchor }: { anchor: HTMLElement }) {
	const [editor] = useLexicalComposerContext();
	const menuRef = useRef<HTMLDivElement>(null);
	const lineRef = useRef<HTMLDivElement>(null);
	const [block, setBlock] = useState<HTMLElement | null>(null);
	const [menuOpen, setMenuOpen] = useState(false);
	const menuBlock = useRef<HTMLElement | null>(null);

	// Dragging is done with the pointer, not the browser's drag-and-drop, which
	// the desktop webview does not start from a grip.
	const drag = useRef<{
		block: HTMLElement;
		startY: number;
		moving: boolean;
		verticalOnly?: boolean;
		target: { el: HTMLElement; after: boolean; side?: "left" | "right" } | null;
	} | null>(null);
	const justDragged = useRef(false);

	const hideLine = () => {
		if (lineRef.current) {
			lineRef.current.style.opacity = "0";
			lineRef.current.style.height = "";
		}
	};

	const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
		const root = editor.getRootElement();
		// The + beside the grip is a plain button, never a drag.
		if ((event.target as Element).closest("[data-add-block]")) return;
		// The first block is the note's name: it stays where it is.
		if (
			event.button !== 0 ||
			!block ||
			!root ||
			block === root.firstElementChild
		)
			return;
		drag.current = {
			block,
			startY: event.clientY,
			moving: false,
			target: null,
		};
		// Capture on the trigger itself: capturing on the wrapper retargets the
		// following click to that div, so PassUI never receives its menu click.
		(event.target as Element)
			.closest("button")
			?.setPointerCapture(event.pointerId);
	};

	const onPointerMove = (event: { clientX: number; clientY: number }) => {
		const state = drag.current;
		const root = editor.getRootElement();
		const line = lineRef.current;
		if (!state || !root || !line) return;
		if (!state.moving) {
			if (Math.abs(event.clientY - state.startY) < 5) return;
			state.moving = true;
			state.block.setAttribute("data-block-dragging", "");
			justDragged.current = true;
		}
		const scroller = anchor.closest<HTMLElement>("[data-note-scroll]");
		if (scroller) {
			const bounds = scroller.getBoundingClientRect();
			if (event.clientY < bounds.top + 40) scroller.scrollTop -= 12;
			else if (event.clientY > bounds.bottom - 40) scroller.scrollTop += 12;
		}
		// Over a column the block would land in that column; a row of columns never goes inside one.
		const column = state.block.classList.contains("note-columns")
			? undefined
			: (document
					.elementsFromPoint(event.clientX, event.clientY)
					.find(
						(el): el is HTMLElement =>
							el instanceof HTMLElement &&
							el.classList.contains("note-column") &&
							root.contains(el),
					) ?? undefined);
		const scope = column ?? root;
		const others = [...scope.children].filter(
			(child): child is HTMLElement =>
				child instanceof HTMLElement && child !== state.block,
		);
		// Never above the first block of the page, the note's name.
		let target = others[0];
		let after = true;
		for (const child of column ? others : others.slice(1)) {
			const box = child.getBoundingClientRect();
			target = child;
			if (event.clientY < box.top + box.height / 2) {
				after = false;
				break;
			}
		}
		if (!target) return;
		// Near the page's left or right edge, over a block: a drop there makes columns (or adds one).
		const edge = root.getBoundingClientRect();
		const side =
			!state.verticalOnly &&
			!column &&
			!state.block.classList.contains("note-columns")
				? event.clientX >= edge.left && event.clientX <= edge.left + SIDE
					? "left"
					: event.clientX <= edge.right && event.clientX >= edge.right - SIDE
						? "right"
						: undefined
				: undefined;
		const under = side
			? others.slice(1).find((child) => {
					const b = child.getBoundingClientRect();

					return event.clientY >= b.top && event.clientY <= b.bottom;
				})
			: undefined;
		const page = anchor.getBoundingClientRect();
		if (side && under) {
			state.target = { el: under, after, side };
			const b = under.getBoundingClientRect();
			line.style.width = "3px";
			line.style.height = `${b.height}px`;
			line.style.transform = `translate(${(side === "left" ? b.left : b.right) - page.left - 1}px, ${b.top - page.top}px)`;
			line.style.opacity = "1";

			return;
		}
		line.style.height = "";
		state.target = { el: target, after };
		const box = target.getBoundingClientRect();
		const rootBox = scope.getBoundingClientRect();
		line.style.width = `${rootBox.width}px`;
		line.style.transform = `translate(${rootBox.left - page.left}px, ${(after ? box.bottom : box.top) - page.top - 1}px)`;
		line.style.opacity = "1";
	};

	const finishDrag = (cancelled: boolean) => {
		const state = drag.current;
		state?.block.removeAttribute("data-block-dragging");
		drag.current = null;
		hideLine();
		window.setTimeout(() => {
			justDragged.current = false;
		}, 0);
		if (cancelled || !state?.moving || !state.target) return;
		const { el, after, side } = state.target;
		editor.update(() => {
			const moved = $getNearestNodeFromDOMNode(
				state.block,
			)?.getTopLevelElement();
			const beside = $getNearestNodeFromDOMNode(el)?.getTopLevelElement();
			if (!moved || !beside || moved.is(beside)) return;
			if (side) {
				// Beside a block: the two become columns; beside a row, it gains one (up to three).
				if ($isColumnsNode(beside)) {
					if (beside.getChildrenSize() >= 3) return;
					const column = $createColumnNode();
					column.append(moved);
					if (side === "left") beside.getFirstChild()?.insertBefore(column);
					else beside.append(column);

					return;
				}
				const row = $createColumnsNode();
				const first = $createColumnNode();
				const second = $createColumnNode();
				beside.insertBefore(row);
				row.append(first, second);
				if (side === "left") {
					first.append(moved);
					second.append(beside);
				} else {
					first.append(beside);
					second.append(moved);
				}

				return;
			}
			if (after) beside.insertAfter(moved);
			else beside.insertBefore(moved);
		});
	};
	const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
		const trigger = [...event.currentTarget.querySelectorAll("button")].find(
			(button) => button.hasPointerCapture(event.pointerId),
		);
		trigger?.releasePointerCapture(event.pointerId);
		finishDrag(event.type === "pointercancel");
	};
	useBlockHold({
		editor,
		onStart: (held, point) => {
			drag.current = {
				block: held,
				startY: point.clientY,
				moving: false,
				target: null,
				verticalOnly: true,
			};
		},
		onMove: onPointerMove,
		onDrop: finishDrag,
	});

	/** Runs an edit on the block the grip is beside, with the caret placed across it. */
	const onBlock = (run: (node: LexicalNode) => void, select = true) => {
		const target = menuBlock.current ?? block;
		if (!target) return;
		editor.update(
			() => {
				const node = $getNearestNodeFromDOMNode(target);
				if (!node) return;
				if (select) $selectAll(node);
				run(node);
			},
			{ discrete: true },
		);
	};

	/** The block under the grip as a top-level block, and where it sits (the first one is the note's name). */
	const topOf = (node: LexicalNode) => {
		const top = node.getTopLevelElement() ?? node;

		return { top, index: top.getIndexWithinParent() };
	};

	/** The page's first block is the note's name: it stays put. */
	const isName = (node: LexicalNode) =>
		$isRootNode(node.getParent()) && node.getIndexWithinParent() === 0;

	/** The column the block sits in and its row, or null when it is a plain page block. */
	const columnOf = (node: LexicalNode) => {
		let at: LexicalNode | null = node;
		while (at && !$isColumnNode(at)) at = at.getParent();
		const row = at?.getParent();

		return at && $isColumnNode(at) && $isColumnsNode(row)
			? { column: at, row }
			: null;
	};

	const ROW_MOST = 5;
	const inColumn = !!block?.closest(".note-column");

	const addColumn = () =>
		onBlock((node) => {
			const found = columnOf(node);
			if (!found || found.row.getChildrenSize() >= ROW_MOST) return;
			const next = $createColumnNode();
			next.append($createParagraphNode());
			found.column.insertAfter(next);
			next.selectStart();
		}, false);

	const equalWidths = () =>
		onBlock((node) => {
			const found = columnOf(node);
			if (!found) return;
			for (const column of found.row.getChildren())
				if ($isColumnNode(column)) column.setWidth(1);
		}, false);

	/** The column goes; its blocks move into the one beside it, so nothing is lost. */
	const removeColumn = () =>
		onBlock((node) => {
			const found = columnOf(node);
			if (!found) return;
			const before = found.column.getPreviousSibling();
			const after = found.column.getNextSibling();
			const moved = found.column.getChildren();
			if ($isColumnNode(before))
				for (const child of moved) before.append(child);
			else if ($isColumnNode(after))
				for (const child of moved.reverse())
					after.getFirstChild()?.insertBefore(child);
			else return;
			found.column.remove();
		}, false);

	/** The whole row becomes plain blocks again, in reading order. */
	const unwrapColumns = () =>
		onBlock((node) => {
			const found = columnOf(node);
			if (!found) return;
			for (const column of found.row.getChildren())
				if ($isColumnNode(column))
					for (const child of column.getChildren())
						found.row.insertBefore(child);
			found.row.remove();
		}, false);

	/** Gives the block a background, or takes it away. The page's name never has one. */
	const tint = (color: NoteColor | null) =>
		onBlock((node) => {
			const { top } = topOf(node);
			if (isName(top)) return;
			$setState(top, tintState, color);
		}, false);

	const duplicate = () =>
		onBlock((node) => {
			const { top } = topOf(node);
			if (isName(top)) return;
			top.insertAfter($parseSerializedNode($toJSON(top)));
		}, false);

	const moveUp = () =>
		onBlock((node) => {
			const { top } = topOf(node);
			const before = top.getPreviousSibling();
			// Never above the first block of the page, the note's name.
			if (before && !isName(before)) before.insertBefore(top);
		}, false);

	const moveDown = () =>
		onBlock((node) => {
			const { top } = topOf(node);
			if (isName(top)) return;
			top.getNextSibling()?.insertAfter(top);
		}, false);

	const copyText = () => {
		const target = menuBlock.current ?? block;
		if (!target) return;
		editor.read(() => {
			const node = $getNearestNodeFromDOMNode(target);
			const text = node ? topOf(node).top.getTextContent() : "";
			if (text) void navigator.clipboard?.writeText(text);
		});
	};

	/** Notion's +: an empty line under this block, with "/" typed so the menu opens right there. */
	const addBelow = () => {
		const target = block;
		if (!target) return;
		editor.update(
			() => {
				const node = $getNearestNodeFromDOMNode(target)?.getTopLevelElement();
				if (!node) return;
				const line = $createParagraphNode();
				line.append($createTextNode("/"));
				node.insertAfter(line);
				line.selectEnd();
			},
			{ discrete: true },
		);
		editor.focus();
	};

	// The grip follows the pointer to the block beside it, in a column or out.
	useEffect(() => {
		const root = editor.getRootElement();
		const scroller = anchor.parentElement;
		if (!root || !scroller) return;
		const move = (event: globalThis.PointerEvent) => {
			const target = event.target;
			if (!(target instanceof HTMLElement)) return;
			if (menuOpen || target.closest("[data-drag-handle]")) return;
			const found = blockAt(root, event.clientX, event.clientY);
			if (found) setBlock(found);
		};
		const leave = () => {
			if (!menuOpen) setBlock(null);
		};
		scroller.addEventListener("pointermove", move);
		scroller.addEventListener("pointerdown", move);
		scroller.addEventListener("mouseleave", leave);

		return () => {
			scroller.removeEventListener("pointermove", move);
			scroller.removeEventListener("pointerdown", move);
			scroller.removeEventListener("mouseleave", leave);
		};
	}, [editor, anchor, menuOpen]);

	// Reposition after layout, scrolling and page motion rather than retaining old coordinates.
	useLayoutEffect(() => {
		const menu = menuRef.current;
		if (!menu) return;
		if (!block) {
			menu.style.display = "none";
			return;
		}
		const scroller = anchor.closest<HTMLElement>("[data-note-scroll]");
		let active = true;
		let frame = 0;
		const place = () => {
			if (!active) return;
			menu.style.display = "flex";
			menu.style.translate = "";
			const box = block.getBoundingClientRect();
			const page = anchor.getBoundingClientRect();
			const bounds = scroller?.getBoundingClientRect();
			const line = Number.parseFloat(getComputedStyle(block).lineHeight);
			const own = menu.getBoundingClientRect();
			const sx = page.width / (anchor.offsetWidth || page.width || 1);
			const sy = page.height / (anchor.offsetHeight || page.height || 1);
			const arrow = block.hasAttribute("data-foldable") ? 28 : 0;
			const x = Math.max(
				(bounds?.left ?? 0) + 4,
				box.left - own.width - 4 - arrow,
			);
			const y =
				box.top +
				((Number.isNaN(line) ? box.height : line * sy) - own.height) / 2;
			menu.style.opacity = "1";
			menu.style.transform = `translate(${(x - page.left) / sx}px, ${(y - page.top) / sy + anchor.scrollTop}px)`;
		};
		const schedule = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(place);
		};
		place();
		const observer = new ResizeObserver(schedule);
		observer.observe(anchor);
		if (scroller) observer.observe(scroller);
		scroller?.addEventListener("scroll", schedule, { passive: true });
		window.addEventListener("resize", schedule);
		for (let node: HTMLElement | null = anchor; node; node = node.parentElement)
			for (const animation of node.getAnimations())
				void animation.finished.then(schedule, () => {});
		return () => {
			active = false;
			cancelAnimationFrame(frame);
			observer.disconnect();
			scroller?.removeEventListener("scroll", schedule);
			window.removeEventListener("resize", schedule);
		};
	}, [block, anchor]);

	return createPortal(
		<>
			<div
				ref={menuRef}
				role="toolbar"
				aria-label="Block controls"
				data-drag-handle
				data-menu-open={menuOpen || undefined}
				className="absolute top-0 left-0 flex items-center cursor-grab touch-none opacity-0 will-change-transform select-none active:cursor-grabbing data-menu-open:flex! max-md:hidden! pointer-coarse:hidden!"
				onMouseDown={(event) => event.preventDefault()}
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onPointerUp={onPointerUp}
				onPointerCancel={onPointerUp}
				onClickCapture={(event) => {
					if (!justDragged.current) return;
					event.preventDefault();
					event.stopPropagation();
				}}
			>
				<button
					type="button"
					data-add-block
					aria-label="Add a block below"
					className="grid size-6 cursor-pointer place-items-center rounded-md text-label-tertiary outline-none transition-colors hover:bg-fill hover:text-label max-md:size-10"
					onClick={addBelow}
				>
					<PlusIcon className="size-4" />
				</button>
				<DropdownMenu
					placement="bottom-start"
					onOpenChange={({ open }) => {
						// The menu is portalled outside Lexical's hover area. Keep its
						// trigger visible and its block fixed until the menu closes.
						if (open) menuBlock.current = block;
						setMenuOpen(open);
					}}
				>
					<DropdownMenuTrigger
						render={
							<button
								type="button"
								aria-label="Block options"
								className="grid size-6 place-items-center rounded-md text-label-tertiary outline-none transition-colors hover:bg-fill hover:text-label data-[state=open]:bg-fill max-md:size-10"
							/>
						}
					>
						<DragHandleIcon className="size-4" />
					</DropdownMenuTrigger>
					<DropdownMenuContent className={MENU_PANEL}>
						<DropdownMenuSub placement="right-start">
							<DropdownMenuSubTrigger className="rounded-lg opacity-100!">
								Turn into
							</DropdownMenuSubTrigger>
							<DropdownMenuSubContent className={MENU_PANEL}>
								{TURN_INTO.map(([label, type]) => (
									<DropdownMenuItem
										key={type}
										value={type}
										className="rounded-lg"
										onSelect={() => {
											onBlock(() => setBlockType(editor, type));
										}}
									>
										{label}
									</DropdownMenuItem>
								))}
							</DropdownMenuSubContent>
						</DropdownMenuSub>
						<DropdownMenuSub placement="right-start">
							<DropdownMenuSubTrigger className="rounded-lg opacity-100!">
								Background
							</DropdownMenuSubTrigger>
							<DropdownMenuSubContent className={MENU_PANEL}>
								<DropdownMenuItem
									value="none"
									className="rounded-lg"
									onSelect={() => tint(null)}
								>
									Default
								</DropdownMenuItem>
								{NOTE_COLORS.map((color) => (
									<DropdownMenuItem
										key={color}
										value={color}
										className="gap-2 rounded-lg"
										onSelect={() => tint(color)}
									>
										<span
											aria-hidden
											className="size-4 shrink-0 rounded-sm border border-separator/60"
											style={{ background: backgroundColorValue(color) }}
										/>
										{COLOR_LABELS[color]}
									</DropdownMenuItem>
								))}
							</DropdownMenuSubContent>
						</DropdownMenuSub>
						{inColumn && (
							<DropdownMenuSub placement="right-start">
								<DropdownMenuSubTrigger className="rounded-lg opacity-100!">
									Columns
								</DropdownMenuSubTrigger>
								<DropdownMenuSubContent className={MENU_PANEL}>
									<DropdownMenuItem
										value="add-column"
										className="rounded-lg"
										onSelect={addColumn}
									>
										Add a column
									</DropdownMenuItem>
									<DropdownMenuItem
										value="equal"
										className="rounded-lg"
										onSelect={equalWidths}
									>
										Equal widths
									</DropdownMenuItem>
									<DropdownMenuItem
										value="remove-column"
										className="rounded-lg"
										onSelect={removeColumn}
									>
										Remove this column
									</DropdownMenuItem>
									<DropdownMenuItem
										value="unwrap"
										className="rounded-lg"
										onSelect={unwrapColumns}
									>
										Make plain blocks
									</DropdownMenuItem>
								</DropdownMenuSubContent>
							</DropdownMenuSub>
						)}
						<DropdownMenuSeparator />
						<DropdownMenuItem
							value="duplicate"
							className="gap-2 rounded-lg [&_svg]:size-4"
							onSelect={duplicate}
						>
							<DuplicateIcon />
							Duplicate
						</DropdownMenuItem>
						<DropdownMenuItem
							value="copy"
							className="gap-2 rounded-lg [&_svg]:size-4"
							onSelect={copyText}
						>
							<CopyIcon />
							Copy text
						</DropdownMenuItem>
						<DropdownMenuItem
							value="up"
							className="gap-2 rounded-lg [&_svg]:size-4"
							onSelect={moveUp}
						>
							<ArrowUpIcon />
							Move up
						</DropdownMenuItem>
						<DropdownMenuItem
							value="down"
							className="gap-2 rounded-lg [&_svg]:size-4"
							onSelect={moveDown}
						>
							<ArrowDownIcon />
							Move down
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem
							value="delete"
							className="gap-2 rounded-lg text-danger! data-[highlighted]:bg-danger/15! [&_svg]:size-4"
							onSelect={() => onBlock((node) => node.remove(), false)}
						>
							<TrashIcon />
							Delete
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
			<div
				ref={lineRef}
				className="pointer-events-none absolute top-0 left-0 h-0.5 rounded-full bg-accent opacity-0 will-change-transform"
			/>
		</>,
		anchor,
	);
}
