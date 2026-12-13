import { queryOptions } from "@tanstack/react-query";
import { invokeCommand } from "@/lib/platform";

type StorageUsage = {
	notes: number;
	history: number;
	attachments: number;
	readable: number;
};

export const storageUsageQuery = queryOptions({
	staleTime: 0,
	queryKey: ["storage-usage"],
	queryFn: () => invokeCommand<StorageUsage>("storage_usage"),
});

export function formatStorageSize(bytes: number) {
	if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
	if (bytes < 1024 * 1024 * 1024)
		return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
	return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export const STORAGE_PARTS = [
	{ key: "notes", label: "Notes", color: "var(--color-accent, #b4405a)" },
	{ key: "attachments", label: "Pictures and audio", color: "#e39a2e" },
	{ key: "history", label: "Version history", color: "#2c6193" },
	{ key: "readable", label: "Readable copies", color: "#9a948a" },
] as const;
