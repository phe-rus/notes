import type { Artifact } from "@/features/notebooks/notebook";

/**
 * An in-memory stand-in for the Rust artifact store, used when the UI runs in a
 * plain browser (`bun dev`). It follows the same rules as `core/artifacts.rs`.
 */
const PROTECTED_ID = "all";

let items: Artifact[] = [
	{
		id: "all",
		name: "All notes",
		kind: "folder",
		parentId: null,
		updatedAt: Date.now(),
		body: "",
	},
	{
		id: "basics",
		name: "Basics",
		kind: "folder",
		parentId: null,
		updatedAt: Date.now(),
		body: "",
	},
];
let next = 1;

type Args = Record<string, unknown>;

const clean = (name: unknown) => {
	const trimmed = String(name ?? "").trim();
	if (!trimmed) throw new Error("The artifact name is empty");
	return trimmed;
};

const find = (id: unknown) => {
	const found = items.find((item) => item.id === id);
	if (!found) throw new Error("The artifact was not found");
	return found;
};

const guard = (id: unknown) => {
	if (id === PROTECTED_ID) throw new Error("This artifact cannot be changed");
};

const descendants = (id: string) => {
	const found = [id];
	for (const parent of found) {
		for (const item of items) {
			if (item.parentId === parent) found.push(item.id);
		}
	}
	return found;
};

export const browserCommands: Record<string, (args: Args) => unknown> = {
	list_artifacts: () => items,
	create_artifact({ name, kind, parentId }) {
		const parent = parentId ? find(parentId).id : null;
		const artifact: Artifact = {
			id: `artifact-${next++}`,
			name: clean(name),
			kind: kind === "folder" ? "folder" : "file",
			parentId: parent,
			updatedAt: Date.now(),
			body: "",
		};
		items = [...items, artifact];
		return artifact;
	},
	rename_artifact({ id, name }) {
		guard(id);
		const artifact = find(id);
		artifact.name = clean(name);
		artifact.updatedAt = Date.now();
		return artifact;
	},
	delete_artifact({ id }) {
		guard(id);
		const doomed = descendants(find(id).id);
		items = items.filter((item) => !doomed.includes(item.id));
	},
	update_artifact_body({ id, body }) {
		guard(id);
		const artifact = find(id);
		artifact.body = String(body ?? "");
		artifact.updatedAt = Date.now();
		return artifact;
	},
	move_artifact({ id, parentId, beforeId }) {
		guard(id);
		const artifact = find(id);
		const parent = parentId ? find(parentId).id : null;
		if (parent && descendants(artifact.id).includes(parent)) {
			throw new Error("An artifact cannot be moved into itself");
		}
		const before = beforeId ? find(beforeId) : null;
		if (before && (before.parentId !== parent || before.id === artifact.id)) {
			throw new Error("An artifact cannot be moved into itself");
		}
		const rest = items.filter((item) => item.id !== artifact.id);
		const moved = { ...artifact, parentId: parent, updatedAt: Date.now() };
		const index = before
			? rest.findIndex((item) => item.id === before.id)
			: rest.length;
		items = [...rest.slice(0, index), moved, ...rest.slice(index)];
		return moved;
	},
};
