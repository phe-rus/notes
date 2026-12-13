import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@passui/react/table";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { ItemCollection } from "@/components/collections/item-collection";
import { PropertyCell } from "@/components/collections/property-cell";
import { SmartCollection } from "@/components/collections/smart-collection";
import { useCollection } from "@/features/notebooks/collection";
import { Board } from "@/features/notebooks/database-board";
import type { Artifact } from "@/features/notebooks/notebook";
import { NotebookNoteCard } from "@/features/notebooks/notebook-note-card";
import { NotebookNoteRow } from "@/features/notebooks/notebook-note-row";
import { smartQuery } from "@/features/notebooks/smart-folder";
import { messageOf } from "@/features/security/status";

type Props = {
	folder: Artifact;
	artifacts: Artifact[];
};
export function FolderCollection({ folder, artifacts }: Props) {
	const { rows, config, enabled, filter, create } = useCollection(
		folder,
		artifacts,
	);
	if (smartQuery(folder))
		return <SmartCollection folder={folder} artifacts={artifacts} />;
	return (
		<>
			{create.isError && (
				<p role="alert" className="px-5 text-footnote text-danger">
					{messageOf(create.error)}
				</p>
			)}
			{!enabled ? (
				<ItemCollection artifacts={artifacts} folderId={folder.id} />
			) : (
				<div className="px-5 pt-4 pb-10">
					{config.view === "board" ? (
						<Board folder={folder} rows={rows} config={config} />
					) : config.view === "table" ? (
						<div className="overflow-x-auto">
							<Table size="sm">
								<TableHeader>
									<TableRow>
										<TableHead>Name</TableHead>
										{config.properties.map((p) => (
											<TableHead key={p.id}>{p.name}</TableHead>
										))}
									</TableRow>
								</TableHeader>
								<TableBody>
									{rows.map((row) => (
										<TableRow key={row.id}>
											<TableCell>
												<Link
													to="/$id"
													params={{ id: row.id }}
													className="font-medium text-label no-underline hover:text-accent-text"
												>
													{row.name}
												</Link>
											</TableCell>
											{config.properties.map((p) => (
												<TableCell key={p.id}>
													<PropertyCell row={row} property={p} />
												</TableCell>
											))}
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					) : config.view === "gallery" ? (
						<div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-5">
							{rows.map((row) => (
								<NotebookNoteCard
									key={row.id}
									artifact={row}
									where={folder.name}
								/>
							))}
						</div>
					) : (
						<div className="grid gap-1">
							{rows.map((row) => (
								<NotebookNoteRow
									key={row.id}
									artifact={row}
									where={undefined}
								/>
							))}
						</div>
					)}
					{rows.length === 0 && (
						<div className="py-8">
							<Text tone="secondary">
								{filter
									? "No notes match this filter."
									: "No rows yet. Add a row to start this database."}
							</Text>
						</div>
					)}
				</div>
			)}
		</>
	);
}
