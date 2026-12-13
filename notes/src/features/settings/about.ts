import { queryOptions } from "@tanstack/react-query";
export const SHORTCUTS: Array<[string, string]> = [
	["New note", "Ctrl N"],
	["Search", "Ctrl K"],
	["Hide or show the library", "Ctrl B"],
	["Find in the open note", "Ctrl F"],
	["Print the open note", "Ctrl P"],
	["Commands inside a note", "/"],
];

async function appVersion() {
	try {
		const { getVersion } = await import("@tauri-apps/api/app");

		return await getVersion();
	} catch {
		return null;
	}
}

export const appVersionQuery = queryOptions({
	queryKey: ["app-version"],
	queryFn: appVersion,
	staleTime: Infinity,
});
