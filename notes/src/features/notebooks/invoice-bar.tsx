import { Button } from "@passui/react/button";
import { Text } from "@passui/react/text";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { invokeCommand } from "@/lib/platform";
import {
	formatAmount,
	invoiceTotal,
	isInvoice,
	isPaid,
} from "./client-balance";
import { type Artifact, refreshNotebook } from "./notebook";
import { PaperDialog } from "./paper-dialog";
import { readPaper } from "./paper-model";

/** Above an invoice: who it is for, what it asks, and whether it has been paid. */
export function InvoiceBar({ note }: { note: Artifact }) {
	const client = useQueryClient();
	const save = useMutation({
		mutationFn: (paid: boolean) =>
			invokeCommand("set_invoice_paid", { args: { id: note.id, paid } }),
		onSuccess: () => refreshNotebook(client),
	});
	const [paper, setPaper] = useState(false);
	const doc = readPaper(note);
	if (!doc) return null;
	const paid = isPaid(note);
	const total = invoiceTotal(note.text);
	const who = note.props["notables:client-name"];

	return (
		<div className="flex items-center justify-between gap-3 rounded-xl bg-fill-quaternary px-3 py-2 font-sans">
			<span className="flex min-w-0 flex-col">
				<Text as="span" size="footnote" weight="medium" truncate>
					{isInvoice(note) ? (paid ? "Paid" : "Not paid yet") : "Receipt"}
					{typeof who === "string" ? ` · ${who}` : ""}
				</Text>
				<Text as="span" size="caption" tone="secondary">
					{isInvoice(note) ? "Total due" : "Total"}{" "}
					{total !== null ? formatAmount(total) : doc.total}
				</Text>
			</span>
			<span className="flex shrink-0 items-center gap-1">
				<Button variant="ghost" size="sm" onClick={() => setPaper(true)}>
					Paper
				</Button>
				{isInvoice(note) && (
					<Button
						variant="ghost"
						size="sm"
						disabled={save.isPending}
						onClick={() => save.mutate(!paid)}
					>
						{paid ? "Mark unpaid" : "Mark paid"}
					</Button>
				)}
			</span>
			{paper && (
				<PaperDialog note={note} doc={doc} onClose={() => setPaper(false)} />
			)}
		</div>
	);
}
