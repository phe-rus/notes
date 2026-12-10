import { formatAmount } from "./client-balance";
import { gridOf } from "./note-text";
import type { Artifact } from "./notebook";

export type PaperStyle = {
	layout: "modern" | "classic" | "minimal";
	accent: string;
	font: "serif" | "sans";
};

export const PAPER_ACCENTS = [
	{ value: "#B4405A", label: "Rose" },
	{ value: "#E39A2E", label: "Honey" },
	{ value: "#2C6193", label: "Ocean" },
	{ value: "#46653B", label: "Sage" },
	{ value: "#6B4FA8", label: "Plum" },
	{ value: "#1F1D1A", label: "Ink" },
] as const;

export const DEFAULT_PAPER: PaperStyle = {
	layout: "modern",
	accent: "#B4405A",
	font: "serif",
};

/** The look saved on the note ("layout|#accent|font"), with anything odd put back to the default. */
export function paperStyleOf(note: Artifact): PaperStyle {
	const [layout, accent, font] = String(
		note.props["notables:paper"] ?? "",
	).split("|");

	return {
		layout:
			layout === "classic" || layout === "minimal"
				? layout
				: DEFAULT_PAPER.layout,
		accent: /^#[0-9a-fA-F]{6}$/.test(accent ?? "")
			? (accent as string)
			: DEFAULT_PAPER.accent,
		font: font === "sans" ? "sans" : DEFAULT_PAPER.font,
	};
}

export const paperStyleText = (style: PaperStyle) =>
	`${style.layout}|${style.accent}|${style.font}`;

export type PaperParty = { name: string; lines: string[] };

export type PaperDoc = {
	kind: "invoice" | "receipt";
	number: string;
	date: string;
	due: string;
	issuer: PaperParty;
	client: PaperParty;
	items: Array<{
		description: string;
		qty: string;
		price: string;
		amount: string;
	}>;
	/** Subtotal, tax and so on, then the last row is what the page asks or says was paid. */
	totals: Array<{ label: string; value: string }>;
	total: string;
	paymentTitle: string;
	payment: string;
};

const PLACEHOLDERS = new Set([
	"Business name, phone and address",
	"Client name, phone and address",
	"Bank or mobile money details",
	"cash, mobile money or card",
]);

function party(line: string): PaperParty {
	const parts = line
		.split(" · ")
		.map((part) => part.trim())
		.filter((part) => part && !PLACEHOLDERS.has(part));

	return { name: parts[0] ?? "", lines: parts.slice(1) };
}

const isMoney = (value: string) => /^-?[\d,]+(\.\d+)?$/.test(value.trim());

/** Reads a receipt or invoice note (made from the templates) into the parts the paper lays out. */
export function readPaper(note: Artifact): PaperDoc | null {
	const kind = note.props["notables:doc"];
	if (kind !== "invoice" && kind !== "receipt") return null;
	const lines = note.text.split("\n").map((line) => line.trim());
	const at = lines.findIndex((line) => /^(Invoice|Receipt) no\. /.test(line));
	if (at < 0) return null;
	const meta =
		lines[at]?.replace(/^(Invoice|Receipt) no\. /, "").split(" · ") ?? [];
	const tail = meta.slice(2).join(" · ");
	const issuerLine = lines
		.slice(1, at)
		.find((line) => line && line !== "Business name, phone and address");
	const billAt = lines.findIndex((l) => l === "Bill to" || l === "## Bill to");
	const billLine = billAt >= 0 ? (lines[billAt + 1] ?? "") : "";
	const receivedFrom = tail.replace(/^Received from\s*/, "");
	const rows = gridOf(note.text) ?? [];
	const stop = rows.findIndex(
		(row, i) => i > 0 && /^(subtotal|total)/i.test((row[0] ?? "").trim()),
	);
	const body = rows.slice(1, stop < 0 ? rows.length : stop);
	const closing = stop < 0 ? [] : rows.slice(stop);
	const lastValue = (row: string[]) =>
		[...row.slice(1)].reverse().find((cell) => cell.trim() !== "") ?? "";
	const totals = closing
		.map((row) => ({ label: (row[0] ?? "").trim(), value: lastValue(row) }))
		.filter(
			(row) =>
				row.label &&
				row.value &&
				!(/^tax/i.test(row.label) && Number(row.value.replace(/,/g, "")) === 0),
		)
		.map((row) => ({
			label: row.label,
			value: isMoney(row.value)
				? formatAmount(Number(row.value.replace(/,/g, "")))
				: row.value,
		}));
	const payAt = lines.findIndex(
		(l) => l === "How to pay" || l === "## How to pay",
	);
	const payment =
		kind === "invoice"
			? payAt >= 0
				? (lines[payAt + 1] ?? "")
				: ""
			: (lines
					.find((line) => line.startsWith("Paid by:"))
					?.replace("Paid by:", "")
					.trim() ?? "");

	return {
		kind,
		number: meta[0] ?? "",
		date: meta[1] ?? "",
		due: kind === "invoice" && tail && tail !== "Due date" ? tail : "",
		issuer: party(issuerLine ?? ""),
		client: party(kind === "invoice" ? billLine : receivedFrom),
		items: body
			.map((row) => ({
				description: (row[0] ?? "").trim(),
				qty: (row[1] ?? "").trim(),
				price: isMoney(row[2] ?? "")
					? formatAmount(Number(row[2]?.replace(/,/g, "")))
					: (row[2] ?? "").trim(),
				amount: isMoney(row[3] ?? "")
					? formatAmount(Number(row[3]?.replace(/,/g, "")))
					: (row[3] ?? "").trim(),
			}))
			.filter(
				(item) => item.description || (item.amount && item.amount !== "0"),
			),
		totals: totals.slice(0, -1),
		total: totals.at(-1)?.value ?? "0",
		paymentTitle: kind === "invoice" ? "How to pay" : "Paid with",
		payment: PLACEHOLDERS.has(payment) ? "" : payment,
	};
}
