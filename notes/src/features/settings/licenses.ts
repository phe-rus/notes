import { queryOptions } from "@tanstack/react-query";
export type Package = {
	name: string;
	version: string;
	license: string;
	kind: "web" | "native";
	text: number;
};
export type LicenseCatalog = { texts: string[]; packages: Package[] };

/** Where a package with a choice of licences ("MIT OR Apache-2.0") is filed: the first of these it offers. */
const PREFERRED = [
	"MIT",
	"Apache-2.0",
	"ISC",
	"BSD-3-Clause",
	"BSD-2-Clause",
	"Zlib",
	"0BSD",
	"Unlicense",
	"MPL-2.0",
	"OFL-1.1",
];

export function filedUnder(license: string) {
	const options = license
		.replace(/[()]/g, "")
		.split(/\s+(?:OR|AND)\s+|\s*\/\s*/)
		.map((part) => part.trim())
		.filter(Boolean);
	return (
		PREFERRED.find((name) => options.includes(name)) ?? options[0] ?? "Other"
	);
}

export const licenseCatalogQuery = queryOptions({
	queryKey: ["license-catalog"],
	queryFn: async () =>
		(await import("./licenses.json")).default as LicenseCatalog,
	staleTime: Infinity,
});
