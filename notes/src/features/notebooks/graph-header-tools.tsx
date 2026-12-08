import { FolderIcon } from "@passui/icons/folder";
import { TagIcon } from "@passui/icons/tag";
import { SearchField } from "@passui/react/search-field";
import { Select } from "@passui/react/select";
import { useEffect } from "react";
import {
	clearGraphFilters,
	setGraphFilters,
	useGraphFilters,
} from "./graph-filters";
import { useArtifacts } from "./notebook";

const slim =
	"h-7! w-auto! [&_button]:h-7! [&_button]:gap-1.5! [&_button]:rounded-full! [&_button]:px-2.5! [&_button]:text-caption!";

/** The graph's filters, in the page header beside the other screens' icons. */
export function GraphHeaderTools() {
	const { artifacts } = useArtifacts();
	const { query, tag, folder } = useGraphFilters();
	useEffect(() => clearGraphFilters, []);
	const tags = [...new Set(artifacts.flatMap((note) => note.tags))].sort();

	return (
		<>
			<SearchField
				aria-label="Find in graph"
				placeholder="Find"
				className="h-7! w-36! rounded-full! text-caption!"
				value={query}
				onChange={(event) => setGraphFilters({ query: event.target.value })}
			/>
			<Select
				aria-label="Filter graph by tag"
				placeholder="Tags"
				icon={<TagIcon className="size-3.5" />}
				className={`max-w-32 ${slim}`}
				value={tag || null}
				onValueChange={(value) => setGraphFilters({ tag: value ?? "" })}
				items={[
					{ value: "", label: "All tags" },
					...tags.map((value) => ({ value, label: value })),
				]}
			/>
			<Select
				aria-label="Filter graph by folder"
				placeholder="Folder"
				icon={<FolderIcon className="size-3.5" />}
				className={`max-w-36 ${slim}`}
				value={folder || null}
				onValueChange={(value) => setGraphFilters({ folder: value ?? "" })}
				items={[
					{ value: "", label: "Every folder" },
					...artifacts
						.filter((note) => note.kind === "folder")
						.map((note) => ({ value: note.id, label: note.name })),
				]}
			/>
		</>
	);
}
