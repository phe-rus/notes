import type { Artifact, DatabaseConfig, PropertyDefinition } from "./notebook";

export type Rule = DatabaseConfig["filters"][number];

export const NAME_PROPERTY = "name";

/** The tests a property can be checked with, as the menu words them. */
export function opsFor(kind: PropertyDefinition["kind"] | "name") {
	const gaps = [
		{ value: "empty", label: "is empty" },
		{ value: "filled", label: "is not empty" },
	];
	switch (kind) {
		case "number":
			return [
				{ value: "is", label: "equals" },
				{ value: "gt", label: "is more than" },
				{ value: "lt", label: "is less than" },
				...gaps,
			];
		case "date":
			return [
				{ value: "is", label: "is" },
				{ value: "gt", label: "is after" },
				{ value: "lt", label: "is before" },
				...gaps,
			];
		case "select":
		case "status":
			return [
				{ value: "is", label: "is" },
				{ value: "isnot", label: "is not" },
				...gaps,
			];
		case "multiselect":
			return [{ value: "contains", label: "includes" }, ...gaps];
		case "checkbox":
			return [{ value: "is", label: "is" }];
		default:
			return [
				{ value: "contains", label: "contains" },
				{ value: "is", label: "is" },
				{ value: "isnot", label: "is not" },
				...gaps,
			];
	}
}

const isEmpty = (value: unknown) =>
	value === undefined ||
	value === null ||
	value === "" ||
	(Array.isArray(value) && value.length === 0);

/** Does a note pass one rule? A rule still missing its value lets everything through. */
function passes(
	row: Artifact,
	rule: Rule,
	kind: PropertyDefinition["kind"] | "name",
) {
	const stored =
		rule.property === NAME_PROPERTY ? row.name : row.props[rule.property];
	if (kind === "edited") return true;
	if (rule.op === "empty") return isEmpty(stored);
	if (rule.op === "filled") return !isEmpty(stored);
	if (kind === "checkbox")
		return (stored === true) === (rule.value !== "false");
	if (rule.value === "") return true;
	if (isEmpty(stored)) return rule.op === "isnot";
	const text = String(stored).toLowerCase();
	const wanted = rule.value.toLowerCase();
	switch (rule.op) {
		case "contains":
			return Array.isArray(stored)
				? stored.some((item) => item.toLowerCase() === wanted)
				: text.includes(wanted);
		case "is":
			return kind === "number"
				? Number(stored) === Number(rule.value)
				: text === wanted;
		case "isnot":
			return text !== wanted;
		case "gt":
			return kind === "number"
				? Number(stored) > Number(rule.value)
				: text > wanted;
		case "lt":
			return kind === "number"
				? Number(stored) < Number(rule.value)
				: text < wanted;
		default:
			return true;
	}
}

/** Keeps the notes that pass every rule of the database. */
export function applyRules(rows: Artifact[], config: DatabaseConfig) {
	if (config.filters.length === 0) return rows;
	const kinds = new Map(config.properties.map((p) => [p.id, p.kind]));

	return rows.filter((row) =>
		config.filters.every((rule) =>
			passes(row, rule, kinds.get(rule.property) ?? "name"),
		),
	);
}
