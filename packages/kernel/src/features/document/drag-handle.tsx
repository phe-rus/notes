import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { DraggableBlockPlugin_EXPERIMENTAL } from "@lexical/react/LexicalDraggableBlockPlugin";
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
	$isTextNode,
	$parseSerializedNode,
	type LexicalNode,
} from "lexical";
import { type PointerEvent, useRef, useState } from "react";
import { type BlockType, setBlockType } from "./document";

/** Block menu panels: tighter corners, and a gap kept from the screen edge when the list is tall. */
const MENU_PANEL = "max-h-[calc(var(--available-height,24rem)-1rem)]! [--squircle-radius:0.875rem]!";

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
		target: { el: HTMLElement; after: boolean } | null;
	} | null>(null);
	const justDragged = useRef(false);

	const hideLine = () => {
		if (lineRef.current) lineRef.current.style.opacity = "0";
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

	const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
		const state = drag.current;
		const root = editor.getRootElement();
		const line = lineRef.current;
		if (!state || !root || !line) return;
		if (!state.moving) {
			if (Math.abs(event.clientY - state.startY) < 5) return;
			state.moving = true;
			justDragged.current = true;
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
		state.target = { el: target, after };
		const box = target.getBoundingClientRect();
		const page = anchor.getBoundingClientRect();
		const rootBox = scope.getBoundingClientRect();
		line.style.width = `${rootBox.width}px`;
		line.style.transform = `translate(${rootBox.left - page.left}px, ${(after ? box.bottom : box.top) - page.top - 1}px)`;
		line.style.opacity = "1";
	};

	const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
		const state = drag.current;
		drag.current = null;
		hideLine();
		const trigger = event.currentTarget.querySelector("button");
		if (trigger?.hasPointerCapture(event.pointerId))
			trigger.releasePointerCapture(event.pointerId);
		window.setTimeout(() => {
			justDragged.current = false;
		}, 0);
		if (!state?.moving || !state.target) return;
		const { el, after } = state.target;
		editor.update(() => {
			const moved = $getNearestNodeFromDOMNode(
				state.block,
			)?.getTopLevelElement();
			const beside = $getNearestNodeFromDOMNode(el)?.getTopLevelElement();
			if (!moved || !beside || moved.is(beside)) return;
			if (after) beside.insertAfter(moved);
			else beside.insertBefore(moved);
		});
	};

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

	const duplicate = () =>
		onBlock((node) => {
			const { top, index } = topOf(node);
			if (index === 0) return;
			const json = editor.getEditorState().toJSON().root.children[index];
			if (json) top.insertAfter($parseSerializedNode(json));
		}, false);

	const moveUp = () =>
		onBlock((node) => {
			const { top } = topOf(node);
			const before = top.getPreviousSibling();
			// Never above the first block, the note's name.
			if (before && before.getIndexWithinParent() > 0) before.insertBefore(top);
		}, false);

	const moveDown = () =>
		onBlock((node) => {
			const { top, index } = topOf(node);
			if (index === 0) return;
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

	return (
		<DraggableBlockPlugin_EXPERIMENTAL
			anchorElem={anchor}
			menuRef={menuRef}
			targetLineRef={lineRef}
			onElementChanged={setBlock}
			isOnMenu={(element) =>
				menuOpen || !!element.closest("[data-drag-handle]")
			}
			menuComponent={
				// biome-ignore lint/a11y/noStaticElementInteractions: the grip is dragged with the pointer; its button inside carries the keyboard menu
				<div
					ref={menuRef}
					data-drag-handle
					data-menu-open={menuOpen || undefined}
					className="absolute top-0 left-0 -ml-6 flex items-center cursor-grab touch-none opacity-0 will-change-transform select-none active:cursor-grabbing data-menu-open:flex!"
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
						className="grid size-6 cursor-pointer place-items-center rounded-md text-label-tertiary outline-none transition-colors hover:bg-fill hover:text-label"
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
									className="grid size-6 place-items-center rounded-md text-label-tertiary outline-none transition-colors hover:bg-fill hover:text-label data-[state=open]:bg-fill"
								/>
							}
						>
							<DragHandleIcon className="size-4" />
						</DropdownMenuTrigger>
						<DropdownMenuContent className={MENU_PANEL}>
							<DropdownMenuSub placement="right-start" positioning={{ placement: "right-start", offset: { mainAxis: 6 }, overflowPadding: 16 }}>
								<DropdownMenuSubTrigger className="rounded-lg opacity-100!">Turn into</DropdownMenuSubTrigger>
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
								className="gap-2 rounded-lg [&_svg]:size-4"
								onSelect={() => onBlock((node) => node.remove(), false)}
							>
								<TrashIcon />
								Delete
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			}
			targetLineComponent={
				<div
					ref={lineRef}
					className="pointer-events-none absolute top-0 left-0 h-0.5 rounded-full bg-accent opacity-0 will-change-transform"
				/>
			}
		/>
	);
}
