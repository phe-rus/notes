import { type DragEvent, useRef } from "react";
import {
	ALL_NOTES_ID,
	type Artifact,
	isWithin,
} from "@/features/notebooks/notebook";
import type { Notebook } from "@/features/notebooks/notebook-state";

type Zone = "before" | "after" | "inside";

/**
 * Drag and drop for the tree. Hands each row the props for being dragged and
 * for being dropped on. Highlights are set on the row element directly
 * (`data-zone`), not in state, so dragging never re-renders the tree.
 */
export function useTreeDrag(
	notebook: Notebook,
	onOpenFolder: (id: string) => void,
) {
	const { byId, childrenOf } = notebook;
	const dragging = useRef<string | null>(null);

	return (artifact: Artifact) => {
		const { id } = artifact;
		const fixed = id === ALL_NOTES_ID;

		return {
			source: {
				draggable: !fixed,
				onDragStart(event: DragEvent<HTMLElement>) {
					event.dataTransfer.effectAllowed = "move";
					event.dataTransfer.setData("text/plain", id);
					dragging.current = id;
				},
				onDragEnd() {
					dragging.current = null;
				},
			},
			target: {
				onDragOver(event: DragEvent<HTMLElement>) {
					const from = dragging.current;
					if (fixed || !from || from === id || isWithin(byId, from, id)) return;
					event.preventDefault();
					event.dataTransfer.dropEffect = "move";
					event.currentTarget.dataset.zone = zoneAt(event);
				},
				onDragLeave(event: DragEvent<HTMLElement>) {
					const inside = event.currentTarget.contains(
						event.relatedTarget as Node,
					);
					if (!inside) delete event.currentTarget.dataset.zone;
				},
				onDrop(event: DragEvent<HTMLElement>) {
					event.preventDefault();
					const zone = zoneAt(event);
					delete event.currentTarget.dataset.zone;
					const from = dragging.current;
					dragging.current = null;
					if (fixed || !from || from === id || isWithin(byId, from, id)) return;

					if (zone === "inside") {
						onOpenFolder(id);
						void notebook.move(from, id, null);
					} else if (zone === "before") {
						void notebook.move(from, artifact.parentId, id);
					} else {
						const siblings = childrenOf(artifact.parentId);
						const next = siblings[siblings.indexOf(artifact) + 1]?.id ?? null;
						if (next !== from)
							void notebook.move(from, artifact.parentId, next);
					}
				},
			},
		};
	};
}

function zoneAt(event: DragEvent<HTMLElement>): Zone {
	const box = event.currentTarget.getBoundingClientRect();
	const ratio = (event.clientY - box.top) / box.height;
	if (ratio < 0.25) return "before";
	return ratio > 0.75 ? "after" : "inside";
}
