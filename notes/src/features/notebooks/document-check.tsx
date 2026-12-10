import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { invokeCommand } from "@/lib/platform";
import { useListedArtifacts } from "./notebook";
import { readPaper } from "./paper-model";

type Sealed = { check_code: string };
type Checked = {
	valid: boolean;
	issuer_id: string;
	mine: boolean;
	check_code: string;
	summary: { k?: string; no?: string; on?: string; total?: string };
};

type Outcome =
	| { kind: "match"; name: string; detail: string }
	| { kind: "none" }
	| { kind: "genuine"; detail: string; note: string }
	| { kind: "forged" }
	| { kind: "unreadable" };

/** Look-alike letters and dashes do not matter when a code is typed from paper. */
const plain = (text: string) =>
	text
		.toUpperCase()
		.replace(/[\s-]/g, "")
		.replace(/[IL]/g, "1")
		.replace(/O/g, "0");

/** A printed check code (eight letters and digits, a dash allowed) or the text a QR scan reads. */
export function looksLikeDocumentCode(text: string) {
	const value = text.trim();

	return (
		value.startsWith("NTSEAL1:") ||
		/^[0-9A-Za-z]{4}[\s-]?[0-9A-Za-z]{4}$/.test(value)
	);
}

/**
 * Search finds printed receipts and invoices by their check code, so there is no separate screen:
 * type the code from the page, or paste what its QR code reads. A code that matches shows the
 * note it belongs to; a pasted seal has its signature checked and its issuer shown.
 */
export function DocumentCheck({ query }: { query: string }) {
	const notes = useListedArtifacts();
	const value = query.trim();
	const outcome = useQuery({
		queryKey: ["document-check", value, notes.length],
		enabled: looksLikeDocumentCode(value),
		staleTime: 0,
		queryFn: async (): Promise<Outcome> => {
			const known: Array<{ code: string; name: string; detail: string }> = [];
			for (const note of notes) {
				const doc = readPaper(note);
				if (!doc) continue;
				const sealed = await invokeCommand<Sealed>("seal_document", {
					args: {
						summary: JSON.stringify({
							v: 1,
							k: doc.kind[0],
							no: doc.number,
							on: doc.date,
							total: doc.total,
						}),
						contents: JSON.stringify(doc),
					},
				});
				known.push({
					code: plain(sealed.check_code),
					name: note.name || (doc.kind === "invoice" ? "Invoice" : "Receipt"),
					detail: `${doc.kind === "invoice" ? "Invoice" : "Receipt"} ${doc.number}${doc.client.name ? ` for ${doc.client.name}` : ""}, ${doc.total}`,
				});
			}
			if (value.startsWith("NTSEAL1:")) {
				const checked = await invokeCommand<Checked | null>("check_seal", {
					args: { text: value },
				});
				if (!checked) return { kind: "unreadable" };
				if (!checked.valid) return { kind: "forged" };
				const s = checked.summary;
				const detail = `${s.k === "i" ? "Invoice" : "Receipt"} ${s.no ?? ""}, ${s.total ?? ""}, ${s.on ?? ""}. Issued by ${checked.issuer_id}${checked.mine ? " (this device)" : ""}.`;
				const hit = known.find((k) => k.code === plain(checked.check_code));

				return {
					kind: "genuine",
					detail,
					note: hit
						? `It matches “${hit.name}” as it stands now.`
						: checked.mine
							? "This device signed it, but no note here matches it now: it was changed or deleted since."
							: "Signed by another device, so there is no note of yours to match it against.",
				};
			}
			const hit = known.find((k) => k.code === plain(value));

			return hit
				? { kind: "match", name: hit.name, detail: hit.detail }
				: { kind: "none" };
		},
	});

	if (!looksLikeDocumentCode(value) || !outcome.data) return null;
	const result = outcome.data;

	return (
		<div
			role="status"
			className="rounded-xl bg-fill-quaternary px-4 py-3 text-footnote"
		>
			{result.kind === "match" && (
				<>
					<Text as="p" weight="semibold">
						Matches “{result.name}”
					</Text>
					<Text as="p" tone="secondary">
						{result.detail}. Nothing has changed since it was printed.
					</Text>
				</>
			)}
			{result.kind === "genuine" && (
				<>
					<Text as="p" weight="semibold">
						The signature is genuine
					</Text>
					<Text as="p" tone="secondary">
						{result.detail} {result.note}
					</Text>
				</>
			)}
			{result.kind === "none" && (
				<Text as="p" tone="secondary">
					No receipt or invoice here has the check code {value.toUpperCase()}.
					If it is from a printed page, the paper was changed after it was
					printed or did not come from this notebook.
				</Text>
			)}
			{result.kind === "forged" && (
				<Text as="p" weight="semibold">
					This seal does not check out. It was altered or made up.
				</Text>
			)}
			{result.kind === "unreadable" && (
				<Text as="p">
					That seal could not be read. Copy it again from the page.
				</Text>
			)}
		</div>
	);
}
