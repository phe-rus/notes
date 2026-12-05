import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { DraggableBlockPlugin_EXPERIMENTAL } from "@lexical/react/LexicalDraggableBlockPlugin";
import { DragHandleIcon } from "@passui/icons/drag-handle";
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
	$getNearestNodeFromDOMNode,
	$isElementNode,
	$isTextNode,
	type LexicalNode,
} from "lexical";
import { useRef, useState } from "react";
import { type BlockType, setBlockType } from "./document";

const TURN_INTO: Array<[string, BlockType]> = [
	["Text", "body"],
	["Title", "title"],
	["Heading", "heading"],
	["Subheading", "subheading"],
	["Bulleted list", "bullet"],
	["Numbered list", "number"],
	["Checklist", "check"],
	["Quote", "quote"],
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
 * draws the drop line), or click it for "Turn into" and delete. The dragging
 * is Lexical's own plugin; the menu is PassUI's.
 */
export function DragHandlePlugin({ anchor }: { anchor: HTMLElement }) {
	const [editor] = useLexicalComposerContext();
	const menuRef = useRef<HTMLDivElement>(null);
	const lineRef = useRef<HTMLDivElement>(null);
	const [block, setBlock] = useState<HTMLElement | null>(null);

	/** Runs an edit on the block the grip is beside, with the caret placed across it. */
	const onBlock = (run: (node: LexicalNode) => void, select = true) => {
		if (!block) return;
		editor.update(
			() => {
				const node = $getNearestNodeFromDOMNode(block);
				if (!node) return;
				if (select) $selectAll(node);
				run(node);
			},
			{ discrete: true },
		);
	};

	return (
		<DraggableBlockPlugin_EXPERIMENTAL
			anchorElem={anchor}
			menuRef={menuRef}
			targetLineRef={lineRef}
			onElementChanged={setBlock}
			isOnMenu={(element) => !!element.closest("[data-drag-handle]")}
			menuComponent={
				<div
					ref={menuRef}
					data-drag-handle
					className="absolute top-0 left-0 cursor-grab opacity-0 will-change-transform active:cursor-grabbing"
				>
					<DropdownMenu placement="bottom-start">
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
						<DropdownMenuContent>
							<DropdownMenuSub placement="right-start">
								<DropdownMenuSubTrigger>Turn into</DropdownMenuSubTrigger>
								<DropdownMenuSubContent>
									{TURN_INTO.map(([label, type]) => (
										<DropdownMenuItem
											key={type}
											value={type}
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
								value="delete"
								className="gap-2 [&_svg]:size-4"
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
