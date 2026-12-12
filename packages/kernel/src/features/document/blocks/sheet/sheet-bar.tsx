import { AlignCenterIcon } from "@passui/icons/align-center";
import { AlignLeftIcon } from "@passui/icons/align-left";
import { BoldIcon } from "@passui/icons/bold";
import { ExpandIcon } from "@passui/icons/expand";
import { ItalicIcon } from "@passui/icons/italic";
import { UndoIcon } from "@passui/icons/undo";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { Select } from "@passui/react/select";
import { IconButton } from "../../../../components/icon-button";
import {
	ERROR_HELP,
	FUNCTION_HELP,
	type FunctionHelp,
} from "../../../../utils/sheet-help";
import type { Align, ChartKind, NumberFormat, SheetCell } from "./sheet-model";

/** The word being typed at the caret, and the functions that start with it. */
export function suggestionsFor(text: string, caret: number) {
	if (!text.startsWith("="))
		return { items: [] as FunctionHelp[], start: 0, word: "" };
	const before = text.slice(0, caret);
	const word = /(?:^=|[(,+\-*/^&<>=;\s])([A-Za-z]+)$/.exec(before)?.[1] ?? "";
	if (!word) return { items: [] as FunctionHelp[], start: 0, word: "" };
	const upper = word.toUpperCase();
	const items = FUNCTION_HELP.filter(
		(item) =>
			item.name.startsWith(upper) && (item.name !== "AVG" || upper === "AVG"),
	).slice(0, 8);

	return { items, start: caret - word.length, word };
}

/** The function the caret is inside and which of its parts is being written. */
export function insideCall(text: string, caret: number) {
	if (!text.startsWith("=")) return null;
	const stack: { name: string; arg: number }[] = [];
	let quoted = false;
	const upto = text.slice(0, caret);
	for (let i = 0; i < upto.length; i++) {
		const ch = upto[i];
		if (ch === '"') quoted = !quoted;
		if (quoted) continue;
		if (ch === "(") {
			const name =
				/([A-Za-z]+)$/.exec(upto.slice(0, i))?.[1]?.toUpperCase() ?? "";
			stack.push({ name, arg: 0 });
		} else if (ch === ")") stack.pop();
		else if ((ch === "," || ch === ";") && stack.length)
			stack[stack.length - 1].arg++;
	}
	const top = [...stack]
		.reverse()
		.find((item) => FUNCTION_HELP.some((f) => f.name === item.name));
	const help = top ? FUNCTION_HELP.find((f) => f.name === top.name) : undefined;

	return help && top ? { help, arg: top.arg } : null;
}

/** The help under the formula bar while a formula is written: the pick list, or what the function wants. */
export function FormulaHelp({
	text,
	caret,
	choice,
	result,
	onPick,
}: {
	text: string;
	caret: number;
	choice: number;
	result: string | null;
	onPick: (item: FunctionHelp) => void;
}) {
	const { items } = suggestionsFor(text, caret);
	const call = insideCall(text, caret);
	const failed = result?.startsWith("#");

	return (
		<div
			data-sheet-help
			className="absolute left-2 top-full z-40 mt-1 w-96 max-w-[calc(100%-1rem)] rounded-xl border border-separator/60 bg-paper p-2 text-caption shadow-lg"
		>
			{items.length > 0 ? (
				<div className="grid gap-0.5" role="listbox" aria-label="Functions">
					{items.map((item, index) => (
						<button
							type="button"
							role="option"
							aria-selected={index === choice}
							key={item.name}
							onMouseDown={(event) => {
								event.preventDefault();
								onPick(item);
							}}
							className={cn(
								"flex items-baseline justify-between gap-4 rounded-md px-2 py-1 text-start",
								index === choice
									? "bg-accent/10 text-accent-text"
									: "text-label-secondary hover:bg-fill/60",
							)}
						>
							<span className="font-mono">{item.signature}</span>
							<span className="truncate text-caption2">{item.description}</span>
						</button>
					))}
					<p className="px-2 pt-1 text-caption2 text-label-tertiary">
						↑ ↓ to choose, Tab to use it.
					</p>
				</div>
			) : (
				<div className="grid gap-1 px-1">
					{call ? (
						<>
							<p className="font-mono">
								{call.help.name}(
								{call.help.signature
									.slice(call.help.name.length + 1, -1)
									.split(", ")
									.map((part, index, all) => (
										<span key={part}>
											{index > 0 && ", "}
											<b
												className={
													Math.min(call.arg, all.length - 1) === index
														? "text-accent-text"
														: "font-normal text-label-secondary"
												}
											>
												{part}
											</b>
										</span>
									))}
								)
							</p>
							<p className="text-label-secondary">
								{call.help.description}. For example{" "}
								<span className="font-mono">{call.help.example}</span>
							</p>
						</>
					) : (
						<p className="text-label-secondary">
							Click cells to put their names in. Try{" "}
							<span className="font-mono">=B2*C2</span> or type a function name.
							A number written with $ or UGX keeps that currency in the answer,
							and 15% means 0.15.
						</p>
					)}
					{result !== null && (
						<p className={failed ? "text-danger" : "text-label"}>
							{failed
								? (ERROR_HELP[result] ?? ERROR_HELP["#ERR"])
								: `= ${result}`}
						</p>
					)}
				</div>
			)}
		</div>
	);
}

const FORMATS: { value: NumberFormat; label: string }[] = [
	{ value: "auto", label: "General" },
	{ value: "number", label: "Number" },
	{ value: "currency", label: "Currency" },
	{ value: "percent", label: "Percent" },
	{ value: "date", label: "Date" },
	{ value: "text", label: "Text" },
];
const CURRENCIES = [
	"$",
	"€",
	"£",
	"¥",
	"UGX",
	"KES",
	"TZS",
	"NGN",
	"ZAR",
	"INR",
];
const COLORS = [
	{ name: "None", value: "" },
	{ name: "Red", value: "#d64545" },
	{ name: "Orange", value: "#e08a2c" },
	{ name: "Yellow", value: "#f1c84b" },
	{ name: "Green", value: "#4f9d69" },
	{ name: "Blue", value: "#4a86d6" },
	{ name: "Purple", value: "#8a63c9" },
	{ name: "Grey", value: "#8b8b8b" },
];

export type SheetActions = {
	style: (patch: Partial<SheetCell>) => void;
	sort: (direction: 1 | -1) => void;
	autosum: () => void;
	insertLine: (axis: "row" | "col", after: boolean) => void;
	removeLine: (axis: "row" | "col") => void;
	freeze: () => void;
	undo: () => void;
	redo: () => void;
	maximize?: () => void;
	panel: (which: "rules" | "list") => void;
	chart: (kind: ChartKind) => void;
	filter: () => void;
	copyCsv: () => void;
	importCsv: () => void;
};

/** Formats, alignment, colour, sort and the row and column menu. */
export function SheetToolbar({
	cell,
	frozen,
	maximized,
	actions,
}: {
	cell: SheetCell | undefined;
	frozen: boolean;
	maximized: boolean;
	actions: SheetActions;
}) {
	const keep = (event: { preventDefault: () => void }) =>
		event.preventDefault();
	const format = cell?.format ?? "auto";
	const tool = "size-7! min-w-7 text-footnote! font-semibold";

	return (
		<div
			role="toolbar"
			aria-label="Spreadsheet tools"
			className="flex flex-wrap items-center gap-0.5 border-b border-separator/60 px-2 py-1"
		>
			<IconButton
				label="Undo"
				onMouseDown={keep}
				onClick={actions.undo}
				className="size-7!"
			>
				<UndoIcon />
			</IconButton>
			<IconButton
				label="Redo"
				onMouseDown={keep}
				onClick={actions.redo}
				className="size-7! -scale-x-100"
			>
				<UndoIcon />
			</IconButton>
			<span aria-hidden className="mx-1 h-4 w-px bg-separator/70" />
			<div className="w-28 shrink-0 [&_*]:text-footnote!">
				<Select
					aria-label="Number format"
					value={format}
					onValueChange={(value) =>
						actions.style({ format: (value ?? "auto") as NumberFormat })
					}
					items={FORMATS}
				/>
			</div>
			{format === "currency" && (
				<div className="w-20 shrink-0 [&_*]:text-footnote!">
					<Select
						aria-label="Currency"
						value={cell?.currency ?? "$"}
						onValueChange={(value) => actions.style({ currency: value ?? "$" })}
						items={CURRENCIES.map((value) => ({ value, label: value }))}
					/>
				</div>
			)}
			<IconButton
				label="Fewer decimals"
				onMouseDown={keep}
				className={tool}
				onClick={() =>
					actions.style({
						decimals: Math.max(0, (cell?.decimals ?? 2) - 1),
						format: format === "auto" ? "number" : format,
					})
				}
			>
				.0
			</IconButton>
			<IconButton
				label="More decimals"
				onMouseDown={keep}
				className={tool}
				onClick={() =>
					actions.style({
						decimals: Math.min(8, (cell?.decimals ?? 0) + 1),
						format: format === "auto" ? "number" : format,
					})
				}
			>
				.00
			</IconButton>
			<span aria-hidden className="mx-1 h-4 w-px bg-separator/70" />
			<IconButton
				label="Bold"
				aria-pressed={!!cell?.bold}
				onMouseDown={keep}
				className="size-7!"
				onClick={() => actions.style({ bold: !cell?.bold })}
			>
				<BoldIcon />
			</IconButton>
			<IconButton
				label="Italic"
				aria-pressed={!!cell?.italic}
				onMouseDown={keep}
				className="size-7!"
				onClick={() => actions.style({ italic: !cell?.italic })}
			>
				<ItalicIcon />
			</IconButton>
			{(["left", "center", "right"] as Align[]).map((align) => (
				<IconButton
					key={align}
					label={`Align ${align}`}
					aria-pressed={cell?.align === align}
					onMouseDown={keep}
					className="size-7!"
					onClick={() =>
						actions.style({ align: cell?.align === align ? undefined : align })
					}
				>
					{align === "left" ? (
						<AlignLeftIcon />
					) : align === "center" ? (
						<AlignCenterIcon />
					) : (
						<AlignLeftIcon className="-scale-x-100" />
					)}
				</IconButton>
			))}
			<ColorMenu
				label="Text colour"
				glyph="A"
				onPick={(color) => actions.style({ color: color || undefined })}
			/>
			<ColorMenu
				label="Fill colour"
				glyph="▦"
				onPick={(fill) => actions.style({ fill: fill || undefined })}
			/>
			<span aria-hidden className="mx-1 h-4 w-px bg-separator/70" />
			<IconButton
				label="AutoSum"
				onMouseDown={keep}
				onClick={actions.autosum}
				className={tool}
			>
				Σ
			</IconButton>
			<IconButton
				label="Sort A to Z by this column"
				onMouseDown={keep}
				onClick={() => actions.sort(1)}
				className={tool}
			>
				A↓
			</IconButton>
			<IconButton
				label="Sort Z to A by this column"
				onMouseDown={keep}
				onClick={() => actions.sort(-1)}
				className={tool}
			>
				Z↓
			</IconButton>
			<DropdownMenu placement="bottom-start">
				<DropdownMenuTrigger
					render={
						<Button
							variant="ghost"
							size="sm"
							className="h-7! px-2! text-footnote!"
							onMouseDown={keep}
						/>
					}
				>
					Rows and columns
				</DropdownMenuTrigger>
				<DropdownMenuContent>
					<DropdownMenuLabel>Rows</DropdownMenuLabel>
					<DropdownMenuItem onSelect={() => actions.insertLine("row", false)}>
						Insert row above
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => actions.insertLine("row", true)}>
						Insert row below
					</DropdownMenuItem>
					<DropdownMenuItem
						className="text-danger! data-[highlighted]:bg-danger/15!"
						onSelect={() => actions.removeLine("row")}
					>
						Delete row
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuLabel>Columns</DropdownMenuLabel>
					<DropdownMenuItem onSelect={() => actions.insertLine("col", false)}>
						Insert column left
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => actions.insertLine("col", true)}>
						Insert column right
					</DropdownMenuItem>
					<DropdownMenuItem
						className="text-danger! data-[highlighted]:bg-danger/15!"
						onSelect={() => actions.removeLine("col")}
					>
						Delete column
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem onSelect={actions.freeze}>
						{frozen ? "Unfreeze the top row" : "Freeze the top row"}
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			<DropdownMenu placement="bottom-start">
				<DropdownMenuTrigger
					render={
						<Button
							variant="ghost"
							size="sm"
							className="h-7! px-2! text-footnote!"
							onMouseDown={keep}
						/>
					}
				>
					Insights
				</DropdownMenuTrigger>
				<DropdownMenuContent>
					<DropdownMenuLabel>Selected cells</DropdownMenuLabel>
					<DropdownMenuItem onSelect={() => actions.panel("rules")}>
						Highlight cells by a rule…
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => actions.panel("list")}>
						Drop-down list…
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => actions.filter()}>
						Filter this column…
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuLabel>Chart the selection</DropdownMenuLabel>
					<DropdownMenuItem onSelect={() => actions.chart("bar")}>
						Bar chart
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => actions.chart("line")}>
						Line chart
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => actions.chart("pie")}>
						Pie chart
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuLabel>Files</DropdownMenuLabel>
					<DropdownMenuItem onSelect={() => actions.copyCsv()}>
						Copy the sheet as CSV
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => actions.importCsv()}>
						Import a CSV file as a new sheet…
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			<span className="grow" />
			{actions.maximize && (
				<IconButton
					label={maximized ? "Close full screen" : "Full screen"}
					onMouseDown={keep}
					onClick={actions.maximize}
					className="size-7!"
				>
					<ExpandIcon />
				</IconButton>
			)}
		</div>
	);
}

function ColorMenu({
	label,
	glyph,
	onPick,
}: {
	label: string;
	glyph: string;
	onPick: (value: string) => void;
}) {
	return (
		<DropdownMenu placement="bottom-start">
			<DropdownMenuTrigger
				render={
					<IconButton
						label={label}
						onMouseDown={(event) => event.preventDefault()}
						className="size-7! text-footnote! font-semibold"
					/>
				}
			>
				{glyph}
			</DropdownMenuTrigger>
			<DropdownMenuContent>
				<DropdownMenuLabel>{label}</DropdownMenuLabel>
				{COLORS.map((color) => (
					<DropdownMenuItem
						key={color.name}
						onSelect={() => onPick(color.value)}
					>
						<span
							aria-hidden
							className="inline-block size-3.5 rounded-full border border-separator"
							style={{ background: color.value || "transparent" }}
						/>
						{color.name}
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
