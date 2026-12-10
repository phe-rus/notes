import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { TableCellNode } from "@lexical/table";
import { $getNearestNodeOfType, mergeRegister } from "@lexical/utils";
import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
import {
	$createParagraphNode,
	$createTextNode,
	$getNodeByKey,
	$getSelection,
	$isElementNode,
	$isRangeSelection,
	COMMAND_PRIORITY_LOW,
	SELECTION_CHANGE_COMMAND,
	SKIP_DOM_SELECTION_TAG,
} from "lexical";
import { useEffect, useRef, useState } from "react";
import { computeSheet } from "../../../../utils/sheet";
import { ERROR_HELP, FUNCTION_HELP } from "../../../../utils/sheet-help";

type Cell = {
	key: string;
	text: string;
	address: string;
	range: string;
	row: number;
	column: number;
	grid: string[][];
};
/** The function a formula is inside, from its brackets: `=IF(B2>C2, SUM(` is SUM. */
function innermost(text: string) {
	const open: string[] = [];
	for (const piece of text.matchAll(/([A-Za-z]+)\(|\)/g)) {
		if (piece[0] === ")") open.pop();
		else open.push(piece[1].toUpperCase());
	}

	return FUNCTION_HELP.find((item) => item.name === open.at(-1));
}

function letters(column: number) {
	let result = "";
	for (let n = column + 1; n > 0; n = Math.floor((n - 1) / 26))
		result = String.fromCharCode(65 + ((n - 1) % 26)) + result;
	return result;
}

/** The selected cell explains its address, supported functions and live result. */
export function FormulaAssist() {
	const [editor] = useLexicalComposerContext();
	const [cell, setCell] = useState<Cell | null>(null);
	const [editing, setEditing] = useState(false);
	const [choice, setChoice] = useState(0);
	const panel = useRef<HTMLDivElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const current = useRef(cell);
	current.current = cell;

	const write = (text: string) => {
		const key = current.current?.key;
		if (!key) return;
		editor.update(
			() => {
				const node = $getNodeByKey(key);
				if (!$isElementNode(node)) return;
				node
					.clear()
					.append($createParagraphNode().append($createTextNode(text)));
			},
			{ tag: SKIP_DOM_SELECTION_TAG },
		);
	};

	useEffect(() => {
		const read = () => {
			const selection = $getSelection();
			const node = $isRangeSelection(selection)
				? $getNearestNodeOfType(selection.anchor.getNode(), TableCellNode)
				: null;
			const dom =
				node &&
				(editor.getElementByKey(node.getKey()) as HTMLTableCellElement | null);
			const table = dom?.closest("table");
			if (!node || !dom || !table) {
				setCell((now) => (now === null ? now : null));
				return false;
			}
			const row = (dom.parentElement as HTMLTableRowElement).rowIndex;
			const column = dom.cellIndex;
			const letter = letters(column);
			const first = [...table.rows[0].cells].every(
				(item) => item.tagName === "TH",
			)
				? 2
				: 1;
			const range =
				row >= first
					? `${letter}${first}:${letter}${row}`
					: column > 0
						? `A${row + 1}:${letters(column - 1)}${row + 1}`
						: "";
			const grid = [...table.rows].map((tr, r) =>
				[...tr.cells].map((td, c) => {
					td.dataset.cellAddress = `${letters(c)}${r + 1}`;
					return td.textContent ?? "";
				}),
			);
			const next = {
				key: node.getKey(),
				text: node.getTextContent(),
				address: `${letter}${row + 1}`,
				range,
				row,
				column,
				grid,
			};
			setCell((now) =>
				JSON.stringify(now) === JSON.stringify(next) ? now : next,
			);
			return false;
		};
		const focus = (event: FocusEvent) => {
			if (
				!panel.current?.contains(event.target as Node) &&
				!editor.getRootElement()?.contains(event.target as Node)
			)
				setCell(null);
		};
		const pick = (event: MouseEvent) => {
			const field = input.current;
			const destination = current.current;
			if (
				!field ||
				document.activeElement !== field ||
				!destination?.text.startsWith("=")
			)
				return;
			const target = (event.target as Element).closest<HTMLTableCellElement>(
				"td, th",
			);
			if (!target || !editor.getRootElement()?.contains(target)) return;
			event.preventDefault();
			event.stopPropagation();
			const address = target.dataset.cellAddress;
			if (!address) return;
			const start = field.selectionStart ?? destination.text.length;
			const end = field.selectionEnd ?? start;
			write(
				destination.text.slice(0, start) +
					address +
					destination.text.slice(end),
			);
			requestAnimationFrame(() =>
				field.setSelectionRange(start + address.length, start + address.length),
			);
		};
		document.addEventListener("focusin", focus);
		document.addEventListener("mousedown", pick, true);
		const stop = mergeRegister(
			editor.registerUpdateListener(({ editorState }) =>
				editorState.read(read),
			),
			editor.registerCommand(
				SELECTION_CHANGE_COMMAND,
				read,
				COMMAND_PRIORITY_LOW,
			),
		);
		return () => {
			stop();
			document.removeEventListener("focusin", focus);
			document.removeEventListener("mousedown", pick, true);
		};
	}, [editor]);

	useEffect(() => {
		const root = editor.getRootElement();
		root?.toggleAttribute(
			"data-formula-pick",
			editing && !!cell?.text.startsWith("="),
		);
		return () => root?.removeAttribute("data-formula-pick");
	}, [editor, editing, cell?.text]);

	if (!cell) return null;
	const formula = cell.text.trim().startsWith("=");
	// The word being typed, wherever it sits in the formula.
	const typing = formula
		? (/(?:^=|[(,+\-*/^&<>=;\s])([A-Za-z]+)$/.exec(cell.text)?.[1] ?? "")
		: "";
	const suggestions = typing
		? FUNCTION_HELP.filter(
				(item) =>
					item.name.startsWith(typing.toUpperCase()) &&
					(item.name !== "AVG" || typing.toUpperCase() === "AVG"),
			).slice(0, 7)
		: [];
	const active = Math.min(choice, Math.max(0, suggestions.length - 1));
	const fn = formula ? innermost(cell.text) : undefined;
	const result = formula
		? computeSheet(cell.grid)[cell.row]?.[cell.column]
		: null;
	const complete = (name: string) => {
		// A bare "=SU" offers the cells above, ready to type over; inside a formula it only finishes the name.
		const bare = /^=\s*[A-Za-z]*$/.test(cell.text.trim());
		const text = bare
			? `=${name}(${cell.range})`
			: `${cell.text.slice(0, cell.text.length - typing.length)}${name}(`;
		write(text);
		input.current?.focus();
		requestAnimationFrame(() =>
			bare
				? input.current?.setSelectionRange(
						name.length + 2,
						name.length + 2 + cell.range.length,
					)
				: input.current?.setSelectionRange(text.length, text.length),
		);
	};

	return (
		<div
			ref={panel}
			data-formula-assist
			className="absolute bottom-18 left-1/2 z-40 w-90 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-xl border border-separator/60 bg-paper/95 p-2 shadow-lg"
		>
			<div className="flex items-center gap-2">
				<span className="min-w-7 text-caption font-medium text-accent-text">
					{cell.address}
				</span>
				<Input
					ref={input}
					aria-label="Cell formula"
					value={cell.text}
					placeholder={
						cell.range ? `=SUM(${cell.range})` : "Type = for functions"
					}
					className="h-7! min-w-0 flex-1 rounded-md! bg-transparent! px-1! font-mono text-caption! shadow-none!"
					onFocus={() => setEditing(true)}
					onBlur={() => setEditing(false)}
					onChange={(event) => {
						setChoice(0);
						write(event.target.value);
					}}
					onKeyDown={(event) => {
						if (event.key === "ArrowDown" && suggestions.length) {
							event.preventDefault();
							setChoice((n) => (n + 1) % suggestions.length);
						} else if (event.key === "ArrowUp" && suggestions.length) {
							event.preventDefault();
							setChoice(
								(n) => (n + suggestions.length - 1) % suggestions.length,
							);
						} else if (
							(event.key === "Enter" || event.key === "Tab") &&
							suggestions.length
						) {
							event.preventDefault();
							complete(suggestions[active].name);
						} else if (event.key === "Enter" || event.key === "Escape") {
							event.preventDefault();
							editor.focus();
						}
					}}
				/>
				{result && !result.startsWith("#") && (
					<output
						aria-label="Calculation result"
						className="shrink-0 text-caption font-medium text-accent-text"
					>
						{result}
					</output>
				)}
			</div>
			{suggestions.length > 0 ? (
				<fieldset
					className="m-0 mt-1 grid gap-0.5 border-0 p-0"
					aria-label="Formula suggestions"
				>
					{suggestions.map((item, index) => (
						<Button
							key={item.name}
							variant="ghost"
							size="xs"
							onMouseDown={(event) => event.preventDefault()}
							onClick={() => complete(item.name)}
							className={`h-7! justify-between! rounded-md! px-2! font-normal! ${index === active ? "bg-accent/10! text-accent-text!" : "text-label-secondary"}`}
						>
							<span className="font-mono text-caption">{item.signature}</span>
							<span className="text-caption2">{item.description}</span>
						</Button>
					))}
				</fieldset>
			) : (
				<p
					className="mt-1 px-1 text-caption2 text-label-secondary"
					aria-live="polite"
				>
					{formula
						? result?.startsWith("#")
							? (ERROR_HELP[result] ?? ERROR_HELP["#ERR"])
							: fn
								? `${fn.signature}: ${fn.description}. For example ${fn.example}`
								: "Click cells to put their names in. Try =B2*C2, or type a function name. A number with $ or UGX keeps its currency in the answer."
						: "Type = to calculate. Column letters and row numbers name each cell (B2). 15% is the same as 0.15."}
				</p>
			)}
		</div>
	);
}
