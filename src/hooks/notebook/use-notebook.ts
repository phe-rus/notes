import { toast } from "@passui/react/toast";
import { type ComponentProps, useState } from "react";
import { useArtifacts } from "@/hooks/artifacts";
import type { Artifact } from "@/types";

/**
 * The built-in "All notes" folder. It shows every note and takes new ones, but
 * it can't be renamed, deleted or moved. The backend enforces the same rule.
 */
export const ALL_NOTES_ID = "all";

const RECENT_LIMIT = 5;

const describe = (error: unknown) =>
	error instanceof Error
		? error.message
		: typeof error === "object" && error && "message" in error
			? String(error.message)
			: String(error);

/**
 * Everything the notebook can do, shared by the desktop and phone layouts, so
 * neither keeps state of its own about the notes.
 */
export function useNotebook() {
	const { artifacts, create, rename, remove, move } = useArtifacts();
	const [editingId, setEditingId] = useState<string | null>(null);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [visits, setVisits] = useState<{ id: string; at: number }[]>([]);
	const [deleting, setDeleting] = useState<Artifact | null>(null);

	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
	const childrenOf = (id: string | null) =>
		artifacts.filter((artifact) => artifact.parentId === id);

	const attempt = async <T>(work: () => Promise<T>) => {
		try {
			return await work();
		} catch (error) {
			toast.error("Couldn't update workspace", {
				description: describe(error),
			});
		}
	};

	return {
		artifacts,
		byId,
		childrenOf,
		/** What is inside it. "All notes" holds every other note. */
		countOf: (artifact: Artifact) =>
			artifact.id === ALL_NOTES_ID
				? artifacts.length - 1
				: childrenOf(artifact.id).length,

		editingId,
		/** Only an artifact that still exists can be selected. */
		selectedId: selectedId && byId.has(selectedId) ? selectedId : null,
		recent: visits.flatMap(({ id, at }) => {
			const artifact = byId.get(id);
			return artifact ? [{ artifact, at }] : [];
		}),
		deleting,

		/** Opens a note, or with `null` closes whatever is open. */
		select(id: string | null) {
			setSelectedId(id);
			if (id === null) return;
			// "All notes" is the notebook itself, not something you came back to.
			if (id === ALL_NOTES_ID) return;
			setVisits((all) =>
				[{ id, at: Date.now() }, ...all.filter((v) => v.id !== id)].slice(
					0,
					RECENT_LIMIT,
				),
			);
		},
		startEditing: setEditingId,

		/** Creates a note, then drops it straight into rename. */
		async create(parentId: string | null) {
			const created = await attempt(() =>
				create.mutateAsync({ name: "Untitled", kind: "file", parentId }),
			);
			if (created) setEditingId(created.id);
		},
		move: (id: string, parentId: string | null, beforeId: string | null) =>
			attempt(() => move.mutateAsync({ id, parentId, beforeId })),

		askDelete: setDeleting,
		cancelDelete: () => setDeleting(null),
		async confirmDelete() {
			if (deleting) await attempt(() => remove.mutateAsync(deleting.id));
			setDeleting(null);
		},

		/**
		 * Props for the box a name is edited in: Enter or blur saves, Escape
		 * cancels, and an empty or unchanged name counts as cancelling.
		 */
		nameInput(artifact: Artifact): ComponentProps<"input"> {
			return {
				"aria-label": "Name",
				autoFocus: true,
				defaultValue: artifact.name,
				onFocus: (event) => event.currentTarget.select(),
				onKeyDown: (event) => {
					if (event.key === "Enter") event.currentTarget.blur();
					if (event.key === "Escape") {
						event.currentTarget.dataset.cancel = "";
						event.currentTarget.blur();
					}
				},
				onBlur: (event) => {
					const input = event.currentTarget;
					if (input.dataset.done !== undefined) return;
					input.dataset.done = "";
					const name = input.value.trim();
					if (
						input.dataset.cancel !== undefined ||
						!name ||
						name === artifact.name
					) {
						setEditingId(null);
						return;
					}
					setEditingId(null);
					void attempt(() => rename.mutateAsync({ ...artifact, name }));
				},
			};
		},
	};
}
