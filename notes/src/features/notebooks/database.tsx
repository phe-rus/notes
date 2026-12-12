import { Button } from "@passui/react/button";
import { Checkbox } from "@passui/react/checkbox";
import { cn } from "@passui/react/cn";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@passui/react/dialog";
import { Input } from "@passui/react/input";
import { Select } from "@passui/react/select";
import { Switch } from "@passui/react/switch";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@passui/react/table";
import { Text } from "@passui/react/text";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookPage } from "@/features/books/book-page";
import { messageOf } from "@/features/security/status";
import { formatWhen } from "@/lib/format-age";
import { invokeCommand } from "@/lib/platform";
import { Board } from "./database-board";
import { useDatabaseFilter } from "./database-filter";
import { applyRules } from "./database-rules";
import {
	type Artifact,
	type DatabaseConfig,
	type PropertyDefinition,
	refreshNotebook,
	useArtifacts,
} from "./notebook";
import { NotebookNoteCard } from "./notebook-note-card";
import { NotebookNoteList } from "./notebook-note-list";
import { NotebookNoteRow } from "./notebook-note-row";
import {
	hasChoices,
	kindIcon,
	PROPERTY_KINDS,
	STATUS_CHOICES,
	StatusDot,
} from "./property-kinds";
import { SmartFolderPage, smartQuery } from "./smart-folder";
export function FolderPage({
	folder,
	artifacts,
	showBook = false,
}: {
	folder: Artifact;
	artifacts: Artifact[];
	showBook?: boolean;
}) {
	const client = useQueryClient();
	const { create } = useArtifacts();
	const typed = useDatabaseFilter();
	const filter =
		typed.folderId === folder.id ? typed.text : (folder.database?.filter ?? "");
	const configure = useMutation({
		mutationFn: (config: DatabaseConfig) =>
			invokeCommand("configure_database", { args: { id: folder.id, config } }),
		onSuccess: () => refreshNotebook(client),
	});
	const config = folder.database;
	const enabled = config?.enabled === true;
	const matched = artifacts.filter(
		(a) =>
			a.parentId === folder.id &&
			a.kind === "file" &&
			`${a.name} ${a.text} ${Object.values(a.props).join(" ")}`
				.toLowerCase()
				.includes(filter.toLowerCase()),
	);
	const rows = enabled ? applyRules(matched, config) : matched;
	if (enabled)
		rows.sort((a, b) => {
			const key = config.sortBy ?? "name";
			const av = key === "name" ? a.name : a.props[key];
			const bv = key === "name" ? b.name : b.props[key];
			if (av === undefined || av === null || av === "")
				return bv === undefined || bv === null || bv === "" ? 0 : 1;
			if (bv === undefined || bv === null || bv === "") return -1;
			const order =
				typeof av === "number" && typeof bv === "number"
					? av - bv
					: String(av).localeCompare(String(bv), undefined, { numeric: true });
			return (config.descending ? -order : order) || a.id.localeCompare(b.id);
		});
	if (smartQuery(folder))
		return <SmartFolderPage folder={folder} artifacts={artifacts} />;
	if (folder.book && showBook)
		return <BookPage folder={folder} artifacts={artifacts} />;
	return (
		<>
			{(configure.isError || create.isError) && (
				<p role="alert" className="px-5 text-footnote text-danger">
					{messageOf(configure.error ?? create.error)}
				</p>
			)}
			{!enabled ? (
				<NotebookNoteList artifacts={artifacts} folderId={folder.id} />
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
													to="/note/$id"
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

export function PropertyCell({
	row,
	property,
	presentation = "table",
}: {
	row: Artifact;
	property: PropertyDefinition;
	presentation?: "table" | "note";
}) {
	const inNote = presentation === "note";
	const client = useQueryClient();
	const stored = row.props[property.id];
	const [value, setValue] = useState(stored == null ? "" : String(stored));
	useEffect(() => setValue(stored == null ? "" : String(stored)), [stored]);
	const save = useMutation({
		mutationFn: (value: string | number | boolean | string[] | null) =>
			invokeCommand("set_property", {
				args: { id: row.id, key: property.id, value },
			}),
		onSuccess: () => refreshNotebook(client),
	});
	const commit = () => {
		const next =
			value === "" ? null : property.kind === "number" ? Number(value) : value;
		if (
			next !== (stored ?? null) &&
			!(typeof next === "number" && !Number.isFinite(next))
		)
			save.mutate(next);
	};
	if (property.kind === "edited")
		return (
			<span className="text-caption text-label-secondary tabular-nums">
				{formatWhen(row.updatedAt, Date.now())}
			</span>
		);
	if (property.kind === "select" || property.kind === "status") {
		const current = typeof stored === "string" ? stored : null;

		return (
			<div className={inNote ? "min-w-0" : "min-w-32"}>
				<Select
					aria-label={`${property.name} for ${row.name}`}
					className="h-6! [&_button]:h-6! [&_button]:min-h-0! [&_button]:rounded-md! [&_button]:border-transparent! [&_button]:bg-transparent! [&_button]:px-1.5! [&_button]:text-caption! [&_button]:shadow-none! [&_button:hover]:bg-fill/60!"
					value={current}
					placeholder="Empty"
					icon={
						property.kind === "status" ? (
							<StatusDot options={property.options} value={current} />
						) : undefined
					}
					items={[
						{ value: "", label: "Empty" },
						...property.options.map((option) => ({
							value: option,
							label: option,
						})),
					]}
					onValueChange={(next) => save.mutate(next ? next : null)}
				/>
				{save.isError && (
					<p role="alert" className="text-caption text-danger">
						{messageOf(save.error)}
					</p>
				)}
			</div>
		);
	}
	if (property.kind === "multiselect") {
		const chosen = Array.isArray(stored) ? stored : [];

		return (
			<div className="flex min-w-32 flex-wrap gap-1">
				{property.options.length === 0 && (
					<span className="text-caption text-label-tertiary">No choices</span>
				)}
				{property.options.map((option) => {
					const on = chosen.includes(option);

					return (
						<button
							key={option}
							type="button"
							aria-pressed={on}
							disabled={save.isPending}
							onClick={() => {
								const next = on
									? chosen.filter((item) => item !== option)
									: [...chosen, option];
								save.mutate(next.length ? next : null);
							}}
							className={cn(
								"rounded-full px-2 py-0.5 text-caption transition-colors",
								on
									? "bg-accent/15 text-accent-text"
									: "bg-fill text-label-tertiary hover:text-label-secondary",
							)}
						>
							{option}
						</button>
					);
				})}
			</div>
		);
	}
	return (
		<div className={inNote ? "min-w-0" : "min-w-28"}>
			{property.kind === "checkbox" ? (
				<Checkbox
					aria-label={`${property.name} for ${row.name}`}
					className={
						inNote
							? "h-6 gap-1.5! text-caption! **:data-[slot=checkbox-control]:size-4! **:data-[slot=checkbox-control]:rounded-md! [&_svg]:size-2.5!"
							: undefined
					}
					checked={stored === true}
					disabled={save.isPending}
					onCheckedChange={(checked) => save.mutate(checked === true)}
				>
					{inNote ? (stored === true ? "Complete" : "Not done") : null}
				</Checkbox>
			) : (
				<Input
					aria-label={`${property.name} for ${row.name}`}
					className={cn(
						"h-6! rounded-md! border-transparent! bg-transparent! px-1.5! text-caption! shadow-none! hover:bg-fill/60! focus:bg-fill!",
						inNote &&
							"h-6! min-w-0! border-0! px-0! text-caption! shadow-none! hover:bg-fill/40! focus:bg-fill/50! focus:px-1.5!",
					)}
					placeholder={inNote ? "Empty" : undefined}
					type={
						property.kind === "number"
							? "number"
							: property.kind === "date"
								? "date"
								: property.kind === "url"
									? "url"
									: "text"
					}
					step={property.kind === "number" ? "any" : undefined}
					value={value}
					disabled={save.isPending}
					onChange={(e) => setValue(e.target.value)}
					onBlur={commit}
					onKeyDown={(e) => {
						if (e.key === "Enter") e.currentTarget.blur();
						if (e.key === "Escape") {
							setValue(stored == null ? "" : String(stored));
						}
					}}
				/>
			)}
			{save.isError && (
				<p role="alert" className="text-caption text-danger">
					{messageOf(save.error)}
				</p>
			)}
		</div>
	);
}

export function NoteProperties({
	note,
	folder,
}: {
	note: Artifact;
	folder: Artifact | undefined;
}) {
	const schema = folder?.database;
	if (!schema?.properties.length) return null;
	return (
		<section
			aria-label="Note properties"
			className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-separator/40 pb-3 font-sans sm:grid-cols-4"
		>
			{schema.properties.map((p) => {
				const Icon = kindIcon(p.kind);
				return (
					<div key={p.id} className="flex min-w-0 flex-col gap-0.5">
						<Text
							size="caption2"
							tone="secondary"
							className="flex min-w-0 items-center gap-1"
						>
							<Icon aria-hidden className="size-3 shrink-0 opacity-70" />
							<span className="truncate">{p.name}</span>
						</Text>
						<PropertyCell row={note} property={p} presentation="note" />
					</div>
				);
			})}
		</section>
	);
}

export function DatabaseSettings({
	folder,
	onClose,
}: {
	folder: Artifact;
	onClose: () => void;
}) {
	const client = useQueryClient();
	const [config, setConfig] = useState<DatabaseConfig>(
		folder.database ?? {
			properties: [],
			view: "table",
			sortBy: "name",
			descending: false,
			filter: "",
			groupBy: null,
			filters: [],
			enabled: true,
		},
	);
	const save = useMutation({
		mutationFn: () =>
			invokeCommand("configure_database", { args: { id: folder.id, config } }),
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
			<DialogContent className="max-h-[80vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>{folder.name}</DialogTitle>
					<DialogDescription>
						A database is a view of this folder. Its notes stay ordinary notes.
					</DialogDescription>
				</DialogHeader>
				<Switch
					aria-label="Use database views"
					checked={config.enabled}
					onCheckedChange={(enabled) => setConfig({ ...config, enabled })}
				>
					Use database views
				</Switch>
				<form
					className="grid gap-3"
					onSubmit={(e) => {
						e.preventDefault();
						save.mutate();
					}}
				>
					{config.properties.map((p, index) => (
						<div key={p.id} className="flex items-center gap-2">
							<Input
								aria-label={`Property ${index + 1} name`}
								value={p.name}
								required
								maxLength={120}
								placeholder="Property name"
								onChange={(e) =>
									setConfig({
										...config,
										properties: config.properties.map((row) =>
											row.id === p.id ? { ...row, name: e.target.value } : row,
										),
									})
								}
							/>
							<Select
								aria-label={`Type of ${p.name || "property"}`}
								value={p.kind}
								onValueChange={(kind) => {
									const next = PROPERTY_KINDS.find(
										(entry) => entry.value === kind,
									);
									if (!next) return;
									setConfig({
										...config,
										properties: config.properties.map((row) =>
											row.id === p.id
												? {
														...row,
														kind: next.value,
														options:
															next.value === "status" &&
															row.options.length === 0
																? STATUS_CHOICES
																: row.options,
													}
												: row,
										),
									});
								}}
								items={PROPERTY_KINDS.map(({ value, label }) => ({
									value,
									label,
								}))}
							/>
							{hasChoices(p.kind) && (
								<Input
									aria-label={`Choices for ${p.name || "property"}`}
									key={`${p.id}:${p.kind}`}
									defaultValue={p.options.join(", ")}
									placeholder="Choices, separated by commas"
									onBlur={(e) => {
										const options = [
											...new Set(
												e.target.value
													.split(",")
													.map((option) => option.trim())
													.filter(Boolean),
											),
										];
										setConfig({
											...config,
											properties: config.properties.map((row) =>
												row.id === p.id ? { ...row, options } : row,
											),
										});
									}}
								/>
							)}
							<Button
								type="button"
								size="sm"
								variant="ghost"
								aria-label={`Remove ${p.name || "property"}`}
								className="text-danger!"
								onClick={() =>
									setConfig({
										...config,
										properties: config.properties.filter(
											(row) => row.id !== p.id,
										),
										sortBy: config.sortBy === p.id ? "name" : config.sortBy,
									})
								}
							>
								Remove
							</Button>
						</div>
					))}
					<Button
						type="button"
						size="sm"
						variant="ghost"
						disabled={config.properties.length >= 100}
						onClick={() =>
							setConfig({
								...config,
								properties: [
									...config.properties,
									{
										id: crypto.randomUUID(),
										name: "",
										kind: "text",
										options: [],
									},
								],
							})
						}
					>
						Add property
					</Button>
					<Text size="footnote" tone="secondary">
						Removing a property hides its values. Changing its type is allowed
						when existing values fit the new type.
					</Text>
					{save.isError && (
						<p role="alert" className="text-footnote text-danger">
							{messageOf(save.error)}
						</p>
					)}
					<Button type="submit" variant="accent" disabled={save.isPending}>
						Save database settings
					</Button>
				</form>
				<Button
					size="sm"
					variant="ghost"
					disabled={save.isPending}
					onClick={onClose}
				>
					Cancel
				</Button>
			</DialogContent>
		</Dialog>
	);
}
