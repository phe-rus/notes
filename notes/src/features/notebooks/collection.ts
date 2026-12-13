import { invokeCommand } from "@/lib/platform";
import { useDatabaseFilter } from "./database-filter";
import { applyRules } from "./database-rules";
import { type Artifact, type DatabaseConfig, useArtifacts } from "./notebook";

type Configure = { id: string; config: DatabaseConfig };
type SetProperty = {
	id: string;
	key: string;
	value: Artifact["props"][string];
};

/** The same folder view can be shown as an item or inside a document. */
export function useCollection(folder: Artifact, artifacts: Artifact[]) {
	const { create } = useArtifacts();
	const typed = useDatabaseFilter();
	const filter =
		typed.folderId === folder.id ? typed.text : (folder.database?.filter ?? "");
	const config = folder.database;
	const enabled = config?.enabled === true;
	const matched = artifacts.filter(
		(a) =>
			a.parentId === folder.id &&
			a.kind === "file" &&
			`${a.name} ${a.text} ${Object.values(a.props).join(" ")}`
				.toLowerCase()
				.includes(filter.toLowerCase()),
	);
	const rows = enabled ? applyRules(matched, config) : matched;
	if (enabled)
		rows.sort((a, b) => {
			const key = config.sortBy ?? "name";
			const av = key === "name" ? a.name : a.props[key];
			const bv = key === "name" ? b.name : b.props[key];
			if (av === undefined || av === null || av === "")
				return bv === undefined || bv === null || bv === "" ? 0 : 1;
			if (bv === undefined || bv === null || bv === "") return -1;
			const order =
				typeof av === "number" && typeof bv === "number"
					? av - bv
					: String(av).localeCompare(String(bv), undefined, { numeric: true });
			return (config.descending ? -order : order) || a.id.localeCompare(b.id);
		});
	if (enabled) return { rows, config, enabled: true as const, filter, create };
	return { rows, config, enabled: false as const, filter, create };
}

export function configureDatabase(args: Configure) {
	return invokeCommand("configure_database", { args });
}
export function setDatabaseProperty(args: SetProperty) {
	return invokeCommand("set_property", { args });
}
