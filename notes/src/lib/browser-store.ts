import type { Artifact } from "@/features/notebooks/notebook";

/**
 * An in-memory stand-in for the Rust artifact store, used when the UI runs in a
 * plain browser (`bun dev`). It follows the same rules as `core/artifacts.rs`.
 */
const PROTECTED_ID = "all";

/** What the browser keeps: the list leaves `body` out, as the Rust store does. */
type Item = Artifact & { body: string };

let items: Item[] = [
	{
		id: "all",
		name: "Home",
		kind: "folder",
		parentId: null,
		updatedAt: Date.now(),
		text: "",
		body: "",
		database: null,
		book: null,
		props: {},
		isTemplate: false,
		pinned: false,
		sensitive: false,
		tags: [],
		words: 0,
		truncated: false,
		links: [],
	},
	{
		id: "basics",
		name: "Basics",
		kind: "folder",
		parentId: null,
		updatedAt: Date.now(),
		text: "",
		body: "",
		database: null,
		book: null,
		props: {},
		isTemplate: false,
		pinned: false,
		sensitive: false,
		tags: [],
		words: 0,
		truncated: false,
		links: [],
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
	duplicate_artifact({ id }) {
		guard(id);
		const source = find(id);
		if (source.kind !== "file") throw new Error("Only notes can be duplicated");
		const artifact: Item = {
			...structuredClone(source),
			id: `artifact-${next++}`,
			name: `${source.name} copy`,
			pinned: false,
		};
		items.push(artifact);
		return artifact;
	},
	start_mind_map({ id }) {
		guard(id);
		const artifact = find(id);
		if (artifact.kind !== "folder" || artifact.sensitive)
			throw new Error("This folder cannot have a mind map");
		artifact.props["notables:mindmap"] = true;
		return artifact;
	},
	set_smart_folder({ id, query }) {
		guard(id);
		const artifact = find(id);
		if (artifact.kind !== "folder")
			throw new Error("Only folders can be smart");
		const text = String(query ?? "").trim();
		if (text) artifact.props["notables:smart"] = text;
		else delete artifact.props["notables:smart"];
		return artifact;
	},
	set_look({ id, icon, cover, width, small, coverImage }) {
		guard(id);
		const artifact = find(id);
		if (artifact.kind !== "file") throw new Error("Only notes have a look");
		for (const [key, value] of [
			["notables:icon", icon],
			["notables:cover", cover],
			["notables:width", width],
			["notables:small", small],
			["notables:coverimage", coverImage],
		] as const) {
			if (value == null) continue;
			const text = String(value).trim();
			if (text) artifact.props[key] = text;
			else delete artifact.props[key];
		}
		return artifact;
	},
	set_comments({ id, comments }) {
		guard(id);
		const artifact = find(id);
		const text = String(comments ?? "").trim();
		if (text && text !== "{}") artifact.props["notables:comments"] = text;
		else delete artifact.props["notables:comments"];
		return artifact;
	},
	set_pinned({ id, pinned }) {
		guard(id);
		const artifact = find(id);
		artifact.pinned = Boolean(pinned);
		return artifact;
	},
	set_word_goal({ id, words }) {
		guard(id);
		const artifact = find(id);
		if (artifact.kind !== "file") throw new Error("Only notes have word goals");
		if (words == null || words === 0)
			delete artifact.props["notables:word-goal"];
		else {
			if (
				!Number.isInteger(words) ||
				Number(words) < 1 ||
				Number(words) > 4294967295
			)
				throw new Error("Enter a positive whole number");
			artifact.props["notables:word-goal"] = Number(words);
		}
		return artifact;
	},
	list_artifacts: () => items.map(({ body, ...rest }) => rest),
	get_artifact_body: ({ id }) => find(id).body,
	create_artifact({ name, kind, parentId }) {
		const parent = parentId ? find(parentId).id : null;
		const artifact: Item = {
			id: `artifact-${next++}`,
			name: clean(name),
			kind: kind === "folder" ? "folder" : "file",
			parentId: parent,
			updatedAt: Date.now(),
			text: "",
			body: "",
			database: null,
			book: null,
			props: {},
			isTemplate: false,
			pinned: false,
			sensitive: false,
			tags: [],
			words: 0,
			truncated: false,
			links: [],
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
	update_artifact_body({ id, body, text }) {
		guard(id);
		const artifact = find(id);
		artifact.body = String(body ?? "");
		artifact.text = String(text ?? "");
		artifact.tags = artifact.text.match(/(?<=^|\s)#[\p{L}\p{N}_-]+/gu) ?? [];
		artifact.words = artifact.text.split(/\s+/).filter(Boolean).length;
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
