import { Button } from "@passui/react/button";
import { Text } from "@passui/react/text";
import { useState } from "react";
import type { Artifact } from "@/features/notebooks/notebook";
import { NotebookNoteRow } from "@/features/notebooks/notebook-note-row";
import {
	SmartFolderDialog,
	smartMatches,
	smartQuery,
} from "@/features/notebooks/smart-folder";

export function SmartCollection({
	folder,
	artifacts,
}: {
	folder: Artifact;
	artifacts: Artifact[];
}) {
	const [editing, setEditing] = useState(false);
	const query = smartQuery(folder);
	const found = smartMatches(artifacts, query);
	const own = artifacts.filter(
		(note) => note.parentId === folder.id && note.kind === "file",
	);
	const rows = [...own, ...found.filter((note) => note.parentId !== folder.id)];

	return (
		<div className="grid gap-2 px-5 pt-4 pb-10">
			<div className="flex items-center justify-between gap-3 px-3">
				<Text size="footnote" tone="secondary">
					Smart folder: notes matching{" "}
					<span className="font-medium text-label">{query}</span>
				</Text>
				<Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
					Change rule
				</Button>
			</div>
			{rows.length === 0 ? (
				<Text tone="secondary" className="px-3 py-8">
					No notes match yet.
				</Text>
			) : (
				rows.map((note) => (
					<NotebookNoteRow key={note.id} artifact={note} where={undefined} />
				))
			)}
			{editing && (
				<SmartFolderDialog folder={folder} onClose={() => setEditing(false)} />
			)}
		</div>
	);
}
