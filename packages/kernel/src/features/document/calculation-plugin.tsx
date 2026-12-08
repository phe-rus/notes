import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { Text } from "@passui/react/text";
import {
	$getRoot,
	$getSelection,
	$isElementNode,
	$isRangeSelection,
	$isTextNode,
	COMMAND_PRIORITY_HIGH,
	type ElementNode,
	KEY_ENTER_COMMAND,
	KEY_ESCAPE_COMMAND,
	KEY_TAB_COMMAND,
} from "lexical";
import { AnimatePresence } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FloatingSurface } from "../../components/floating-surface";
import { calculate } from "../../utils/calculator";

type Offer = { result?: string; hint?: string; left: number; top: number };

type Line = { key: string; text: string };

/** The note as lines of text, in order, so a calculation can read the ones above it. */
function collect(parent: ElementNode, out: Line[]) {
	for (const child of parent.getChildren()) {
		if (!$isElementNode(child)) continue;
		const type = child.getType();
		if (type === "table" || type === "code") continue;
		if (type === "list") {
			collect(child, out);
			continue;
		}
		const own = child
			.getChildren()
			.filter((c) => c.getType() !== "list")
			.map((c) => c.getTextContent())
			.join("");
		out.push({ key: child.getKey(), text: own });
		if (type === "listitem") collect(child, out);
	}
}

/** The caret's box, so the result can sit just under it. */
function caretBox(): DOMRect | null {
	const range = window.getSelection()?.getRangeAt(0);
	if (!range) return null;
	const rect = range.getClientRects()[0] ?? range.getBoundingClientRect();
	return rect.height > 0 ? rect : null;
}

/**
 * Type "12 * 4 =" at the end of a line and the answer shows under the caret.
 * Tab or Enter writes it after the "="; typing on or Escape dismisses it.
 */
export function CalculationPlugin() {
	const [editor] = useLexicalComposerContext();
	const [offer, setOffer] = useState<Offer | null>(null);
	const live = useRef<string | null>(null);
	const hidden = useRef<string | null>(null);

	useEffect(() => {
		let frame = 0;
		const look = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				const found = editor.getEditorState().read(() => {
					const selection = $getSelection();
					if (!$isRangeSelection(selection) || !selection.isCollapsed())
						return null;
					const node = selection.anchor.getNode();
					if (!$isTextNode(node)) return null;
					if (selection.anchor.offset !== node.getTextContentSize())
						return null;
					const block = node.getParent();
					const top = node.getTopLevelElement();
					if (!block || top?.getType() === "code") return null;
					if (block.getType() === "tablecell") return null;
					if (!block.getLastDescendant()?.is(node)) return null;
					const lines: Line[] = [];
					collect($getRoot(), lines);
					const at = lines.findIndex((l) => l.key === block.getKey());
					return at < 0
						? null
						: calculate(
								lines.map((l) => l.text),
								at,
							);
				});
				const shown = found ? ("text" in found ? found.text : found.hint) : "";
				const box = found && hidden.current !== shown ? caretBox() : null;
				if (!found || !box) {
					live.current = null;
					setOffer(null);
					return;
				}
				live.current = "text" in found ? found.text : null;
				setOffer({
					result: "text" in found ? found.text : undefined,
					hint: "hint" in found ? found.hint : undefined,
					left: box.right + 8,
					top: box.top + box.height / 2,
				});
			});
		};
		const take = () => {
			const result = live.current;
			if (result === null) return false;
			editor.update(() => {
				const selection = $getSelection();
				if ($isRangeSelection(selection)) selection.insertText(` ${result}`);
			});
			live.current = null;
			setOffer(null);
			return true;
		};
		const dismiss = () => {
			if (live.current === null) return false;
			hidden.current = live.current;
			live.current = null;
			setOffer(null);
			return true;
		};
		const stops = [
			editor.registerUpdateListener(({ dirtyLeaves }) => {
				// A new edit brings the offer back; only Escape keeps it away.
				if (dirtyLeaves.size > 0) hidden.current = null;
				look();
			}),
			editor.registerCommand(
				KEY_TAB_COMMAND,
				() => take(),
				COMMAND_PRIORITY_HIGH,
			),
			editor.registerCommand(
				KEY_ENTER_COMMAND,
				(event) => {
					if (!take()) return false;
					event?.preventDefault();
					return true;
				},
				COMMAND_PRIORITY_HIGH,
			),
			editor.registerCommand(
				KEY_ESCAPE_COMMAND,
				() => dismiss(),
				COMMAND_PRIORITY_HIGH,
			),
		];
		return () => {
			cancelAnimationFrame(frame);
			for (const stop of stops) stop();
		};
	}, [editor]);

	return createPortal(
		<AnimatePresence>
			{offer && (
				<div
					key="calculation"
					role="status"
					className="fixed z-50"
					style={{ left: offer.left, top: offer.top, translate: "0 -50%" }}
				>
					<FloatingSurface
						from="above"
						className="flex items-center gap-1.5 px-2 py-0.5"
					>
						{offer.result !== undefined ? (
							<>
								<Text
									as="span"
									size="footnote"
									weight="semibold"
									className="tabular-nums"
								>
									{offer.result}
								</Text>
								<Text as="span" size="caption" tone="secondary">
									Tab
								</Text>
							</>
						) : (
							<Text as="span" size="caption" tone="secondary">
								{offer.hint}
							</Text>
						)}
					</FloatingSurface>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}
