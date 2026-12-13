import { Checkbox } from "@passui/react/checkbox";
import { cn } from "@passui/react/cn";
import { Input } from "@passui/react/input";
import { Select } from "@passui/react/select";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { setDatabaseProperty } from "@/features/notebooks/collection";
import {
	type Artifact,
	type PropertyDefinition,
	refreshNotebook,
} from "@/features/notebooks/notebook";
import { StatusDot } from "@/features/notebooks/property-kinds";
import { messageOf } from "@/features/security/status";
import { formatWhen } from "@/lib/format-age";

type Props = {
	row: Artifact;
	property: PropertyDefinition;
	presentation?: "table" | "note";
};
export function PropertyCell({ row, property, presentation = "table" }: Props) {
	const inNote = presentation === "note";
	const client = useQueryClient();
	const stored = row.props[property.id];
	const [value, setValue] = useState(stored == null ? "" : String(stored));
	// Sync a value changed by another view of the same note.
	useEffect(() => setValue(stored == null ? "" : String(stored)), [stored]);
	const save = useMutation({
		mutationFn: (value: string | number | boolean | string[] | null) =>
			setDatabaseProperty({ id: row.id, key: property.id, value }),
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
