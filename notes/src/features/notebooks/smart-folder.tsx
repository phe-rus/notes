import { Button } from "@passui/react/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@passui/react/dialog";
import { Input } from "@passui/react/input";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { messageOf } from "@/features/security/status";
import { invokeCommand } from "@/lib/platform";
import { type Artifact, refreshNotebook } from "./notebook";

const SMART_KEY = "notables:smart";

/** A folder's saved search, or empty when it is an ordinary folder. */
export const smartQuery = (folder: Artifact) => {
	const stored = folder.props[SMART_KEY];

	return typeof stored === "string" ? stored.trim() : "";
};

const escapeRegex = (text: string) =>
	text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The notes a saved search finds. Words must all appear in the name or text; a word starting with
 * # must be a tag; a word starting with - must not appear. Locked notes and templates are left out.
 */
export function smartMatches(artifacts: Artifact[], query: string) {
	const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
	const wanted = terms.filter((term) => !term.startsWith("-"));
	const unwanted = terms
		.filter((term) => term.startsWith("-") && term.length > 1)
		.map((term) => term.slice(1));
	const has = (text: string, term: string) =>
		term.startsWith("#")
			? new RegExp(`(^|[^\\w])${escapeRegex(term)}(?![\\w-])`, "i").test(text)
			: text.toLowerCase().includes(term);

	return artifacts
		.filter((note) => {
			if (note.kind !== "file" || note.sensitive || note.isTemplate)
				return false;
			const text = `${note.name}\n${note.text}`;

			return (
				wanted.every((term) => has(text, term)) &&
				!unwanted.some((term) => has(text, term))
			);
		})
		.sort((a, b) => b.updatedAt - a.updatedAt);
}

/** A folder made of a search: its matching notes, newest first, with the rule on top. */

/** Set or clear a folder's saved search. */
export function SmartFolderDialog({
	folder,
	onClose,
}: {
	folder: Artifact;
	onClose: () => void;
}) {
	const client = useQueryClient();
	const [query, setQuery] = useState(smartQuery(folder));
	const save = useMutation({
		mutationFn: (text: string) =>
			invokeCommand("set_smart_folder", {
				args: { id: folder.id, query: text },
			}),
		onSuccess: async () => {
			await refreshNotebook(client);
			onClose();
		},
	});

	return (
		<Dialog
			open
			onOpenChange={({ open }) => {
				if (!open && !save.isPending) onClose();
			}}
		>
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle>Smart folder</DialogTitle>
					<DialogDescription>
						Show every note that matches a search, such as #bills or budget
						-draft. A word starting with # is a tag; a word starting with - must
						not appear.
					</DialogDescription>
				</DialogHeader>
				<form
					className="grid gap-3"
					onSubmit={(event) => {
						event.preventDefault();
						save.mutate(query);
					}}
				>
					<Input
						aria-label="Search for this folder"
						autoFocus
						value={query}
						maxLength={200}
						placeholder="#bills -paid"
						onChange={(event) => setQuery(event.target.value)}
					/>
					{save.isError && (
						<p role="alert" className="text-footnote text-danger">
							{messageOf(save.error)}
						</p>
					)}
					<div className="flex justify-between gap-2">
						<Button
							type="button"
							variant="ghost"
							disabled={save.isPending || !smartQuery(folder)}
							onClick={() => save.mutate("")}
						>
							Make it an ordinary folder
						</Button>
						<Button type="submit" variant="accent" disabled={save.isPending}>
							Save
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
