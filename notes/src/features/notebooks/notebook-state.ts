import { toast } from "@passui/react/toast";
import { useMatch, useNavigate, useRouterState } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { type ComponentProps, useMemo, useState } from "react";
import {
	ALL_NOTES_ID,
	type Artifact,
	isWithin,
	useArtifacts,
} from "@/features/notebooks/notebook";
import { recentAtom } from "@/features/notebooks/recent";
import { useTrash } from "@/features/notebooks/trash";
import { preferences } from "@/features/settings/preferences";

export type Notebook = ReturnType<typeof useNotebook>;

/**
 * Everything the notebook can do, shared by the desktop and phone layouts, so
 * neither keeps state of its own about the notes. Which note is open is the
 * URL, so this only reads it and navigates.
 */
export function useNotebook() {
	const navigate = useNavigate();
	const {
		artifacts,
		create,
		createFromTemplate,
		duplicate,
		setTemplate,
		setPinned,
		setSensitive,
		rename,
		remove,
		move,
	} = useArtifacts();
	const { restore } = useTrash();
	const open = useMatch({ from: "/_notes/note/$id", shouldThrow: false });
	const visits = useSelector(recentAtom);
	const atFront = useRouterState({
		select: (state) => state.location.pathname === "/",
	});
	const inFolder = useMatch({ from: "/_notes/folder/$id", shouldThrow: false });
	const [editingId, setEditingId] = useState<string | null>(null);

	const byId = useMemo(
		() => new Map(artifacts.map((artifact) => [artifact.id, artifact])),
		[artifacts],
	);
	const childrenOf = (id: string | null) =>
		artifacts.filter((artifact) => artifact.parentId === id);
	const selectedId = open && byId.has(open.params.id) ? open.params.id : null;

	const attempt = async <T>(work: () => Promise<T>) => {
		try {
			return await work();
		} catch (error) {
			toast.error("Couldn't update workspace", {
				description: describe(error),
			});
		}
	};

	const pending = setTemplate.isPending || createFromTemplate.isPending;
	const sensitivePending = setSensitive.isPending;

	// One object for as long as nothing it exposes has changed, so the Library
	// and its children can skip re-rendering while a note opens. The mutation
	// functions are stable; only their pending flags are watched.
	return useMemo(
		() => ({
			artifacts,
			byId,
			childrenOf,
			/** What is inside it. "All notes" holds every other note. */
			countOf: (artifact: Artifact) =>
				artifact.id === ALL_NOTES_ID
					? artifacts.length - 1
					: childrenOf(artifact.id).length,

			editingId,
			selectedId,
			/** True on the notebook's front page, where "All notes" is the current place. */
			atFront,
			/** The folder whose notes are listed, when a folder is open. */
			folderId: inFolder?.params.id ?? null,
			recent: visits.flatMap(({ id, at }) => {
				const artifact = byId.get(id);
				return artifact ? [{ artifact, at }] : [];
			}),

			/** Opens a note, or with `null` goes back to the notebook's front page. */
			select(id: string | null) {
				if (id === null || id === ALL_NOTES_ID) void navigate({ to: "/" });
				else void navigate({ to: "/note/$id", params: { id } });
			},
			startEditing: setEditingId,

			/** Opens a folder's list of notes. "All notes" is the front page. */
			openFolder(id: string) {
				if (id === ALL_NOTES_ID) void navigate({ to: "/" });
				else void navigate({ to: "/folder/$id", params: { id } });
			},
			/** Creates a note, then drops it straight into rename. */
			async create(parentId: string | null) {
				const templateId = preferences.get().defaultTemplate;
				if (
					templateId !== "builtin:blank" &&
					(templateId.startsWith("builtin:") ||
						artifacts.some((a) => a.id === templateId && a.isTemplate))
				) {
					const item = await attempt(() =>
						createFromTemplate.mutateAsync({ templateId, parentId }),
					);
					if (item) void navigate({ to: "/note/$id", params: { id: item.id } });
					return;
				}
				const created = await attempt(() =>
					create.mutateAsync({ name: "Untitled", kind: "file", parentId }),
				);
				if (created) setEditingId(created.id);
			},

			/** Creates a folder, then drops it straight into rename. */
			async createFolder(parentId: string | null) {
				const created = await attempt(() =>
					create.mutateAsync({
						name: "Untitled folder",
						kind: "folder",
						parentId,
					}),
				);
				if (created) setEditingId(created.id);
			},
			move: (id: string, parentId: string | null, beforeId: string | null) =>
				attempt(() => move.mutateAsync({ id, parentId, beforeId })),
			templatePending: pending,
			sensitivePending,
			setSensitive: (id: string, sensitive: boolean) =>
				attempt(() => setSensitive.mutateAsync({ id, sensitive })),
			setPinned: (id: string, pinned: boolean) =>
				attempt(() => setPinned.mutateAsync({ id, pinned })),
			setTemplate: (id: string, template: boolean) =>
				attempt(() => setTemplate.mutateAsync({ id, template })),
			async duplicate(id: string) {
				const item = await attempt(() => duplicate.mutateAsync(id));
				if (item) void navigate({ to: "/note/$id", params: { id: item.id } });
			},
			async useTemplate(id: string, parentId: string | null) {
				const item = await attempt(() =>
					createFromTemplate.mutateAsync({ templateId: id, parentId }),
				);
				if (item) void navigate({ to: "/note/$id", params: { id: item.id } });
			},

			/** Deleting is recoverable, so it happens at once and the toast offers Undo. */
			async askDelete(target: Artifact) {
				// Leave the page first, so it never shows a note that is gone.
				if (selectedId && isWithin(byId, target.id, selectedId)) {
					await navigate({ to: "/" });
				}
				try {
					await remove.mutateAsync(target.id);
				} catch (error) {
					toast.error("Couldn't delete", { description: describe(error) });
					return;
				}
				toast.success(`“${target.name}” moved to Recently deleted`, {
					action: {
						label: "Undo",
						onClick: () =>
							void restore.mutateAsync({ id: target.id, name: target.name }),
					},
				});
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
						setEditingId(null);
						if (
							input.dataset.cancel !== undefined ||
							!name ||
							name === artifact.name
						) {
							return;
						}
						void attempt(() => rename.mutateAsync({ ...artifact, name }));
					},
				};
			},
		}),
		[
			artifacts,
			byId,
			editingId,
			selectedId,
			atFront,
			inFolder?.params.id,
			visits,
			pending,
			sensitivePending,
			navigate,
		],
	);
}

function describe(error: unknown) {
	if (error instanceof Error) return error.message;
	if (typeof error === "object" && error && "message" in error) {
		return String(error.message);
	}
	return String(error);
}
