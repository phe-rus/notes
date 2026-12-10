import { PlusSignIcon } from "@passui/icons/plus-sign";
import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from "@passui/react/popover";
import { Select } from "@passui/react/select";
import { NAME_PROPERTY, opsFor, type Rule } from "./database-rules";
import type { DatabaseConfig } from "./notebook";

const slimField =
	"h-6! [&_button]:h-6! [&_button]:min-h-0! [&_button]:rounded-md! [&_button]:px-2! [&_button]:text-caption!";

/** The rules of a database view, one line each: a property, a test and a value. */
export function FilterMenu({
	config,
	onChange,
	busy,
}: {
	config: DatabaseConfig;
	onChange: (filters: Rule[]) => void;
	busy: boolean;
}) {
	const rules = config.filters;
	const properties = [
		{
			id: NAME_PROPERTY,
			name: "Name",
			kind: "name" as const,
			options: [] as string[],
		},
		...config.properties.filter((p) => p.kind !== "edited"),
	];
	const update = (index: number, next: Rule) =>
		onChange(rules.map((rule, at) => (at === index ? next : rule)));

	return (
		<Popover placement="bottom-end">
			<PopoverTrigger
				render={
					<Button
						variant="ghost"
						size="sm"
						className="h-7! rounded-full! bg-fill! px-3! text-caption! font-normal!"
						aria-label="Filter rows"
					/>
				}
			>
				{rules.length ? `Filters ${rules.length}` : "Filters"}
			</PopoverTrigger>
			<PopoverContent className="grid w-[26rem]! max-w-[calc(100vw-2rem)] gap-2 rounded-lg! p-3!">
				<PopoverTitle className="text-footnote! font-medium!">
					Show rows where
				</PopoverTitle>
				<PopoverDescription className="sr-only">
					Rules every shown note must pass
				</PopoverDescription>
				{rules.length === 0 && (
					<p className="text-caption text-label-tertiary">
						No rules: every note is shown.
					</p>
				)}
				{rules.map((rule, index) => {
					const property =
						properties.find((p) => p.id === rule.property) ?? properties[0];
					const ops = opsFor(property.kind);
					const needsValue = rule.op !== "empty" && rule.op !== "filled";
					const choices = property.options;

					return (
						<div
							key={`${rule.property}:${index}`}
							className="grid grid-cols-[1fr_1fr_auto] items-center gap-1.5"
						>
							<Select
								aria-label="Property"
								className={slimField}
								value={property.id}
								disabled={busy}
								items={properties.map((p) => ({ value: p.id, label: p.name }))}
								onValueChange={(id) => {
									const next = properties.find((p) => p.id === id);
									if (!next) return;
									update(index, {
										property: next.id,
										op: opsFor(next.kind)[0].value,
										value: "",
									});
								}}
							/>
							<Select
								aria-label="Test"
								className={slimField}
								value={
									ops.some((o) => o.value === rule.op) ? rule.op : ops[0].value
								}
								disabled={busy}
								items={ops}
								onValueChange={(op) =>
									op &&
									update(index, {
										...rule,
										op,
										value: op === "empty" || op === "filled" ? "" : rule.value,
									})
								}
							/>
							<Button
								variant="ghost"
								size="icon-xs"
								className="size-6! rounded-full font-normal!"
								aria-label="Remove rule"
								disabled={busy}
								onClick={() => onChange(rules.filter((_, at) => at !== index))}
							>
								×
							</Button>
							{needsValue && (
								<div className="col-span-3">
									{property.kind === "checkbox" ? (
										<Select
											aria-label="Value"
											className={slimField}
											value={rule.value === "false" ? "false" : "true"}
											items={[
												{ value: "true", label: "Checked" },
												{ value: "false", label: "Not checked" },
											]}
											onValueChange={(value) =>
												value && update(index, { ...rule, value })
											}
										/>
									) : choices.length > 0 ? (
										<Select
											aria-label="Value"
											className={slimField}
											value={rule.value || null}
											placeholder="Choose"
											items={choices.map((c) => ({ value: c, label: c }))}
											onValueChange={(value) =>
												update(index, { ...rule, value: value ?? "" })
											}
										/>
									) : (
										<Input
											aria-label="Value"
											className="h-6! rounded-md! text-caption! font-normal!"
											type={
												property.kind === "number"
													? "number"
													: property.kind === "date"
														? "date"
														: "text"
											}
											defaultValue={rule.value}
											placeholder="Value"
											onBlur={(e) => {
												if (e.target.value !== rule.value)
													update(index, { ...rule, value: e.target.value });
											}}
											onKeyDown={(e) => {
												if (e.key === "Enter") e.currentTarget.blur();
											}}
										/>
									)}
								</div>
							)}
						</div>
					);
				})}
				<div className="flex items-center justify-between">
					<Button
						variant="ghost"
						size="sm"
						className="h-6! rounded-md! text-caption! font-normal!"
						disabled={busy || rules.length >= 20}
						onClick={() =>
							onChange([
								...rules,
								{ property: NAME_PROPERTY, op: "contains", value: "" },
							])
						}
					>
						<PlusSignIcon className="size-3.5" aria-hidden /> Add a rule
					</Button>
					{rules.length > 0 && (
						<Button
							variant="ghost"
							size="sm"
							className="h-6! rounded-md! text-caption! font-normal!"
							disabled={busy}
							onClick={() => onChange([])}
						>
							Clear all
						</Button>
					)}
				</div>
			</PopoverContent>
		</Popover>
	);
}
