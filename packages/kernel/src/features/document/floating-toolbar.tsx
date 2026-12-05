import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { CodeIcon } from "@passui/icons/code";
import { HighlighterIcon } from "@passui/icons/highlighter";
import { TextBoldIcon } from "@passui/icons/text-bold";
import { TextItalicIcon } from "@passui/icons/text-italic";
import { TextStrikethroughIcon } from "@passui/icons/text-strikethrough";
import { TextUnderlineIcon } from "@passui/icons/text-underline";
import { cn } from "@passui/react/cn";
import {
	$getSelection,
	$isRangeSelection,
	FORMAT_TEXT_COMMAND,
	type TextFormatType,
} from "lexical";
import { AnimatePresence } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FloatingSurface } from "../../components/floating-surface";
import { IconButton } from "../../components/icon-button";
import { useSelectionState } from "./selection";

const MARKS: Array<{
	format: TextFormatType;
	label: string;
	icon: ReactNode;
}> = [
	{ format: "bold", label: "Bold", icon: <TextBoldIcon /> },
	{ format: "italic", label: "Italic", icon: <TextItalicIcon /> },
	{ format: "underline", label: "Underline", icon: <TextUnderlineIcon /> },
	{
		format: "strikethrough",
		label: "Strikethrough",
		icon: <TextStrikethroughIcon />,
	},
	{ format: "highlight", label: "Highlight", icon: <HighlighterIcon /> },
	{ format: "code", label: "Code", icon: <CodeIcon /> },
];

/** Where the selected words are on screen, or null when no words are selected in the page. */
function selectedBox(root: HTMLElement | null, text: string): DOMRect | null {
	const selection = window.getSelection();
	if (!(root && selection) || selection.isCollapsed || !text.trim())
		return null;
	if (!root.contains(selection.anchorNode)) return null;
	const rect = selection.getRangeAt(0).getBoundingClientRect();

	return rect.width > 0 ? rect : null;
}

/**
 * The bar that floats over selected words with the marks (bold, italic,
 * underline, strikethrough, highlight, code), so the common ones are one tap
 * away without the Aa panel. It waits for the pointer to let go, so it never
 * chases a selection that is still being dragged.
 */
export function FloatingToolbar() {
	const [editor] = useLexicalComposerContext();
	const on = useSelectionState();
	const [box, setBox] = useState<DOMRect | null>(null);

	useEffect(() => {
		let frame = 0;
		let held = false;
		const place = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				const text = editor.getEditorState().read(() => {
					const selection = $getSelection();

					return $isRangeSelection(selection) ? selection.getTextContent() : "";
				});
				setBox(held ? null : selectedBox(editor.getRootElement(), text));
			});
		};
		const down = (event: MouseEvent) => {
			if (editor.getRootElement()?.contains(event.target as Node)) {
				held = true;
				setBox(null);
			}
		};
		const up = () => {
			held = false;
			place();
		};
		document.addEventListener("selectionchange", place);
		document.addEventListener("mousedown", down);
		document.addEventListener("mouseup", up);
		window.addEventListener("scroll", place, true);
		const stop = editor.registerUpdateListener(place);

		return () => {
			cancelAnimationFrame(frame);
			document.removeEventListener("selectionchange", place);
			document.removeEventListener("mousedown", down);
			document.removeEventListener("mouseup", up);
			window.removeEventListener("scroll", place, true);
			stop();
		};
	}, [editor]);

	return createPortal(
		<AnimatePresence>
			{box && (
				<div
					key="floating"
					className="fixed z-40"
					style={{
						left: Math.min(
							Math.max(box.left + box.width / 2, 120),
							window.innerWidth - 120,
						),
						top: Math.max(box.top - 8, 56),
						translate: "-50% -100%",
					}}
				>
					<FloatingSurface from="below" className="flex items-center gap-0.5">
						{MARKS.map(({ format, label, icon }) => (
							<IconButton
								key={format}
								label={label}
								aria-pressed={on[format as keyof typeof on] === true}
								onMouseDown={(event) => event.preventDefault()}
								onClick={() =>
									editor.dispatchCommand(FORMAT_TEXT_COMMAND, format)
								}
								className={cn(
									on[format as keyof typeof on] === true &&
										"bg-accent-soft text-accent-text",
								)}
							>
								{icon}
							</IconButton>
						))}
					</FloatingSurface>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}
