import { Button } from "@passui/react/button";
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
import { Text } from "@passui/react/text";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { configureDatabase } from "@/features/notebooks/collection";
import {
	type Artifact,
	type DatabaseConfig,
	refreshNotebook,
} from "@/features/notebooks/notebook";
import {
	hasChoices,
	PROPERTY_KINDS,
	STATUS_CHOICES,
} from "@/features/notebooks/property-kinds";
import { messageOf } from "@/features/security/status";

type Props = {
	folder: Artifact;
	onClose: () => void;
};
export function DatabaseSettings({ folder, onClose }: Props) {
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
		mutationFn: () => configureDatabase({ id: folder.id, config }),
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
