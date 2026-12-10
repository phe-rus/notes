import { ArrowDownIcon } from "@passui/icons/arrow-down";
import { ArrowUpIcon } from "@passui/icons/arrow-up";
import { Button } from "@passui/react/button";
import { SearchField } from "@passui/react/search-field";
import { Select } from "@passui/react/select";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { invokeCommand } from "@/lib/platform";
import { boardProperty } from "./database-board";
import { databaseFilter, useDatabaseFilter } from "./database-filter";
import { FilterMenu } from "./database-filter-menu";
import {
	type Artifact,
	type DatabaseConfig,
	refreshNotebook,
} from "./notebook";

const slim =
	"h-7! w-auto! [&_button]:h-7! [&_button]:gap-1.5! [&_button]:rounded-full! [&_button]:px-2.5! [&_button]:text-caption!";

/** How a database folder is shown, sorted and filtered: in the page header, not a strip on the page. */
export function DatabaseHeaderTools({ folder }: { folder: Artifact }) {
	const client = useQueryClient();
	const config = folder.database;
	const filter = useDatabaseFilter();
	const configure = useMutation({
		mutationFn: (next: DatabaseConfig) =>
			invokeCommand("configure_database", {
				args: { id: folder.id, config: next },
			}),
		onSuccess: () => refreshNotebook(client),
	});
	if (!config?.enabled) return null;
	const text = filter.folderId === folder.id ? filter.text : config.filter;

	return (
		<>
			<SearchField
				aria-label="Filter database"
				placeholder="Filter"
				className="h-7! w-32! rounded-full! text-caption!"
				value={text}
				onChange={(event) =>
					databaseFilter.set({ folderId: folder.id, text: event.target.value })
				}
				onBlur={() => {
					if (text !== config.filter)
						configure.mutate({ ...config, filter: text });
				}}
			/>
			<Select
				className={`min-w-20 ${slim}`}
				aria-label="Database view"
				value={config.view}
				disabled={configure.isPending}
				onValueChange={(view) => {
					if (
						view === "table" ||
						view === "list" ||
						view === "gallery" ||
						view === "board"
					)
						configure.mutate({
							...config,
							view,
							groupBy:
								view === "board"
									? (boardProperty(config)?.id ?? null)
									: config.groupBy,
						});
				}}
				items={[
					{ value: "table", label: "Table" },
					{ value: "list", label: "List" },
					{ value: "gallery", label: "Gallery" },
					{ value: "board", label: "Board" },
				]}
			/>
			{config.view === "board" && (
				<Select
					className={`min-w-20 ${slim}`}
					aria-label="Group board by"
					value={boardProperty(config)?.id ?? null}
					placeholder="Group by"
					disabled={configure.isPending}
					onValueChange={(groupBy) => configure.mutate({ ...config, groupBy })}
					items={config.properties
						.filter((p) => p.kind === "select" || p.kind === "status")
						.map((p) => ({ value: p.id, label: p.name }))}
				/>
			)}
			<FilterMenu
				config={config}
				busy={configure.isPending}
				onChange={(filters) => configure.mutate({ ...config, filters })}
			/>
			<Select
				className={`min-w-20 ${slim}`}
				aria-label="Sort database"
				value={config.sortBy ?? "name"}
				disabled={configure.isPending}
				onValueChange={(sortBy) => configure.mutate({ ...config, sortBy })}
				items={[
					{ value: "name", label: "Name" },
					...config.properties.map((p) => ({ value: p.id, label: p.name })),
				]}
			/>
			<Button
				size="icon-xs"
				variant="ghost"
				className="size-7! rounded-full"
				aria-label={config.descending ? "Descending" : "Ascending"}
				disabled={configure.isPending}
				onClick={() =>
					configure.mutate({ ...config, descending: !config.descending })
				}
			>
				{config.descending ? (
					<ArrowDownIcon className="size-4" />
				) : (
					<ArrowUpIcon className="size-4" />
				)}
			</Button>
		</>
	);
}
