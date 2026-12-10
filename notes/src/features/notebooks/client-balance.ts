import { gridOf } from "./note-text";
import type { Artifact } from "./notebook";

/** The amount an invoice asks for: the last number on its "Total due" row. Null when it has none. */
export function invoiceTotal(text: string): number | null {
	const row = gridOf(text)?.find(
		(cells) => cells[0]?.trim().toLowerCase() === "total due",
	);
	const cell = row
		?.slice(1)
		.reverse()
		.find((value) => value.trim() !== "");
	const amount = Number((cell ?? "").replace(/[,\s]/g, ""));

	return Number.isFinite(amount) && cell ? amount : null;
}

export const isInvoice = (note: Artifact) =>
	note.props["notables:doc"] === "invoice";

export const isPaid = (note: Artifact) => note.props["notables:paid"] === "yes";

export type Owed = { amount: number; count: number };

/** What each client still owes: the totals of their unpaid invoices, by client id. */
export function owedByClient(notes: Artifact[]): Map<string, Owed> {
	const owed = new Map<string, Owed>();
	for (const note of notes) {
		const client = note.props["notables:client"];
		if (note.kind !== "file" || !isInvoice(note) || isPaid(note)) continue;
		if (typeof client !== "string") continue;
		const total = invoiceTotal(note.text) ?? 0;
		const so_far = owed.get(client) ?? { amount: 0, count: 0 };
		owed.set(client, {
			amount: so_far.amount + total,
			count: so_far.count + 1,
		});
	}

	return owed;
}

export const formatAmount = (amount: number) =>
	amount.toLocaleString("en-US", { maximumFractionDigits: 2 });

/** "Owes 120,000 · 2 unpaid invoices", or what to say when nothing is owed. */
export function owedLine(owed: Owed | undefined) {
	if (!owed) return "Nothing owed";

	return `Owes ${formatAmount(owed.amount)} · ${owed.count} unpaid ${owed.count === 1 ? "invoice" : "invoices"}`;
}
