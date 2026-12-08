import { createAtom, useSelector } from "@tanstack/react-store";

/** What is typed in the header's filter box, shared with the folder page below it. */
export const databaseFilter = createAtom<{ folderId: string; text: string }>({
	folderId: "",
	text: "",
});

export const useDatabaseFilter = () => useSelector(databaseFilter);
