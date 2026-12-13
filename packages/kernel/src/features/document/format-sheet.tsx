import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from "@passui/react/sheet";
import { FORMAT_ELEMENT_COMMAND, FORMAT_TEXT_COMMAND } from "lexical";
import { setBlockType } from "./document";
import { FormatPanel } from "./format-panel";
import type { useSelectionState } from "./selection";

/**
 * The phone's Format sheet, as the Format board draws it: the same panel the
 * desktop `Aa` popover holds, raised from the bottom of the screen.
 */
export function FormatSheet({
	open,
	onClose,
	on,
}: {
	open: boolean;
	onClose: () => void;
	on: ReturnType<typeof useSelectionState>;
}) {
	const [editor] = useLexicalComposerContext();

	return (
		<Sheet
			open={open}
			side="bottom"
			onOpenChange={({ open: next }) => {
				if (!next) onClose();
			}}
		>
			<SheetContent data-editor-panel className="floating-sheet format-sheet">
				<SheetHeader className="px-1 pb-0">
					<SheetTitle>Format</SheetTitle>
				</SheetHeader>
				<FormatPanel
					on={on}
					onBlock={(type) => setBlockType(editor, type, on.block)}
					onMark={(mark) => editor.dispatchCommand(FORMAT_TEXT_COMMAND, mark)}
					onAlign={(align) =>
						editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, align)
					}
				/>
			</SheetContent>
		</Sheet>
	);
}
