import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Select } from "@passui/react/select";
import { useState } from "react";
import {
	type FormatRule,
	type ListRule,
	type Range,
	RULE_COLOURS,
	RULE_TESTS,
	type RuleTest,
	rangeLabel,
} from "./sheet-model";

const field =
	"h-7 min-w-0 rounded-md border border-separator bg-paper px-2 text-footnote outline-none focus:border-accent";

const describe = (rule: FormatRule) => {
	const test =
		RULE_TESTS.find((t) => t.value === rule.test)?.label ?? rule.test;
	const what =
		rule.test === "empty"
			? ""
			: rule.test === "between"
				? ` ${rule.a} and ${rule.b ?? ""}`
				: ` ${rule.a}`;

	return `${rangeLabel(rule)} ${test}${what}`;
};

/** Where the highlight rules are made: pick a test and a colour for the selected cells. */
export function RulesPanel({
	range,
	rules,
	onChange,
	onClose,
}: {
	range: Range;
	rules: FormatRule[];
	onChange: (rules: FormatRule[]) => void;
	onClose: () => void;
}) {
	const [test, setTest] = useState<RuleTest>("gt");
	const [a, setA] = useState("");
	const [b, setB] = useState("");
	const [colour, setColour] = useState(0);
	const ready =
		test === "empty" ||
		(a.trim() !== "" && (test !== "between" || b.trim() !== ""));

	return (
		<div
			data-sheet-panel
			className="flex flex-col gap-2 border-t border-separator/60 bg-fill/40 px-3 py-2"
		>
			<div className="flex flex-wrap items-center gap-2 text-footnote">
				<span className="text-label-secondary">
					Highlight {rangeLabel(range)} when it
				</span>
				<div className="w-44 shrink-0 [&_*]:text-footnote!">
					<Select
						aria-label="Test"
						value={test}
						onValueChange={(value) => setTest((value ?? "gt") as RuleTest)}
						items={RULE_TESTS}
					/>
				</div>
				{test !== "empty" && (
					<input
						aria-label="Value"
						value={a}
						onChange={(event) => setA(event.target.value)}
						placeholder={test === "contains" ? "text" : "value"}
						className={cn(field, "w-24")}
					/>
				)}
				{test === "between" && (
					<>
						<span className="text-label-secondary">and</span>
						<input
							aria-label="Second value"
							value={b}
							onChange={(event) => setB(event.target.value)}
							placeholder="value"
							className={cn(field, "w-24")}
						/>
					</>
				)}
				<span className="flex items-center gap-1">
					{RULE_COLOURS.map((swatch, i) => (
						<button
							key={swatch.name}
							type="button"
							aria-label={swatch.name}
							aria-pressed={colour === i}
							onClick={() => setColour(i)}
							className={cn(
								"size-5 rounded-full border",
								colour === i
									? "border-accent ring-2 ring-accent/40"
									: "border-separator",
							)}
							style={{ background: swatch.fill }}
						/>
					))}
				</span>
				<Button
					size="sm"
					disabled={!ready}
					onClick={() => {
						const swatch = RULE_COLOURS[colour];
						onChange([
							...rules,
							{
								...range,
								test,
								a: a.trim(),
								b: test === "between" ? b.trim() : undefined,
								fill: swatch.fill,
								color: swatch.color,
							},
						]);
						setA("");
						setB("");
					}}
				>
					Add rule
				</Button>
				<span className="grow" />
				<Button variant="ghost" size="sm" onClick={onClose}>
					Done
				</Button>
			</div>
			{rules.length > 0 && (
				<ul className="flex flex-wrap gap-1.5">
					{rules.map((rule, i) => (
						<li
							key={`${describe(rule)}-${i}`}
							className="flex items-center gap-1.5 rounded-full border border-separator/70 bg-paper py-0.5 ps-2 pe-1 text-caption"
						>
							<span
								aria-hidden
								className="size-2.5 rounded-full"
								style={{
									background: rule.fill,
									outline: `1px solid ${rule.color}`,
								}}
							/>
							{describe(rule)}
							<button
								type="button"
								aria-label={`Remove rule ${describe(rule)}`}
								onClick={() => onChange(rules.filter((_, k) => k !== i))}
								className="grid size-4 place-items-center rounded-full text-label-tertiary hover:bg-fill"
							>
								×
							</button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}

/** Where a drop-down of fixed choices is put on the selected cells. */
export function ListPanel({
	range,
	current,
	onApply,
	onClose,
}: {
	range: Range;
	current: ListRule | null;
	onApply: (items: string[] | null) => void;
	onClose: () => void;
}) {
	const [text, setText] = useState(current?.items.join(", ") ?? "");
	const items = text
		.split(",")
		.map((item) => item.trim())
		.filter(Boolean);

	return (
		<div
			data-sheet-panel
			className="flex flex-wrap items-center gap-2 border-t border-separator/60 bg-fill/40 px-3 py-2 text-footnote"
		>
			<span className="text-label-secondary">
				Drop-down on {rangeLabel(range)}, choices separated by commas:
			</span>
			<input
				aria-label="Choices"
				value={text}
				onChange={(event) => setText(event.target.value)}
				placeholder="Paid, Late, Waiting"
				className={cn(field, "w-64")}
			/>
			<Button
				size="sm"
				disabled={items.length === 0}
				onClick={() => {
					onApply(items);
					onClose();
				}}
			>
				Apply
			</Button>
			{current && (
				<Button
					variant="ghost"
					size="sm"
					onClick={() => {
						onApply(null);
						onClose();
					}}
				>
					Remove the drop-down
				</Button>
			)}
			<span className="grow" />
			<Button variant="ghost" size="sm" onClick={onClose}>
				Cancel
			</Button>
		</div>
	);
}

/** Picks which values of one column stay visible; the other rows are hidden. */
export function FilterPanel({
	column,
	values,
	allow,
	onApply,
	onClose,
}: {
	column: string;
	values: { text: string; count: number }[];
	allow: string[] | undefined;
	onApply: (allow: string[] | null) => void;
	onClose: () => void;
}) {
	const [chosen, setChosen] = useState<string[]>(
		allow ?? values.map((v) => v.text),
	);

	return (
		<div
			data-sheet-panel
			className="flex flex-col gap-2 border-t border-separator/60 bg-fill/40 px-3 py-2 text-footnote"
		>
			<div className="flex flex-wrap items-center gap-2">
				<span className="text-label-secondary">
					Show only these values in column {column}:
				</span>
				<Button
					variant="ghost"
					size="sm"
					onClick={() => setChosen(values.map((v) => v.text))}
				>
					All
				</Button>
				<Button variant="ghost" size="sm" onClick={() => setChosen([])}>
					None
				</Button>
				<Button
					size="sm"
					onClick={() => {
						onApply(chosen.length === values.length ? null : chosen);
						onClose();
					}}
				>
					Apply
				</Button>
				{allow && (
					<Button
						variant="ghost"
						size="sm"
						onClick={() => {
							onApply(null);
							onClose();
						}}
					>
						Clear this filter
					</Button>
				)}
				<span className="grow" />
				<Button variant="ghost" size="sm" onClick={onClose}>
					Cancel
				</Button>
			</div>
			<ul className="m-0 flex max-h-24 list-none flex-wrap gap-x-4 gap-y-1 overflow-y-auto p-0">
				{values.map((value) => (
					<li key={value.text}>
						<label className="flex cursor-pointer items-center gap-1.5">
							<input
								type="checkbox"
								checked={chosen.includes(value.text)}
								onChange={(event) =>
									setChosen((now) =>
										event.target.checked
											? [...now, value.text]
											: now.filter((t) => t !== value.text),
									)
								}
							/>
							{value.text || "(blank)"}
							<span className="text-caption2 text-label-tertiary">
								{value.count}
							</span>
						</label>
					</li>
				))}
			</ul>
		</div>
	);
}
