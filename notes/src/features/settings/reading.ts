import type { ReaderLook } from "@/features/books/reader-look";

export const READING_PAGES: Record<
	ReaderLook["theme"],
	{ page: string; ink: string }
> = {
	paper: { page: "#f6efdf", ink: "#3b3328" },
	white: { page: "#ffffff", ink: "#1c1c1e" },
	night: { page: "#1c1c1e", ink: "#e6e3dc" },
};
