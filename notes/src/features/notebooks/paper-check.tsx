import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import { useState } from "react";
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
	| { kind: "changed"; detail: string }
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

/**
 * Checks a printed document. Type the check code from the page to find the note it belongs to,
 * or paste what a QR scan reads to check the signature and see who issued it.
 */
export function PaperCheck() {
	const notes = useListedArtifacts();
	const [text, setText] = useState("");
	const [busy, setBusy] = useState(false);
	const [outcome, setOutcome] = useState<Outcome | null>(null);

	// The check code of every receipt and invoice here, as each stands today.
	const codes = async () => {
		const found: Array<{ code: string; name: string; detail: string }> = [];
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
			found.push({
				code: plain(sealed.check_code),
				name: note.name || (doc.kind === "invoice" ? "Invoice" : "Receipt"),
				detail: `${doc.kind === "invoice" ? "Invoice" : "Receipt"} ${doc.number}${doc.client.name ? ` for ${doc.client.name}` : ""}, ${doc.total}`,
			});
		}
		return found;
	};

	const run = async () => {
		const value = text.trim();
		if (!value) return;
		setBusy(true);
		try {
			const known = await codes();
			if (value.startsWith("NTSEAL1:")) {
				const checked = await invokeCommand<Checked | null>("check_seal", {
					args: { text: value },
				});
				if (!checked) return setOutcome({ kind: "unreadable" });
				if (!checked.valid) return setOutcome({ kind: "forged" });
				const s = checked.summary;
				const detail = `${s.k === "i" ? "Invoice" : "Receipt"} ${s.no ?? ""}, ${s.total ?? ""}, ${s.on ?? ""}. Issued by ${checked.issuer_id}${checked.mine ? " (this device)" : ""}.`;
				const hit = known.find((k) => k.code === plain(checked.check_code));
				setOutcome(
					hit
						? {
								kind: "genuine",
								detail,
								note: `It matches “${hit.name}” as it stands now.`,
							}
						: {
								kind: "genuine",
								detail,
								note: checked.mine
									? "This device signed it, but no note here matches it now: it was changed or deleted since."
									: "Signed by another device, so there is no note of yours to match it against.",
							},
				);
				return;
			}
			const hit = known.find((k) => k.code === plain(value));
			setOutcome(
				hit
					? { kind: "match", name: hit.name, detail: hit.detail }
					: plain(value).length < 8
						? { kind: "unreadable" }
						: { kind: "none" },
			);
		} catch {
			setOutcome({ kind: "unreadable" });
		} finally {
			setBusy(false);
		}
	};

	return (
		<div className="flex flex-col gap-4 px-4 py-5">
			<Text as="p" size="footnote" tone="secondary">
				Type the check code printed at the bottom of a receipt or invoice, or
				paste what its QR code reads. A match means the paper says exactly what
				the note says.
			</Text>
			<Input
				aria-label="Check code or QR text"
				placeholder="e.g. WXKM-FBRE"
				value={text}
				onChange={(event) => {
					setText(event.target.value);
					setOutcome(null);
				}}
				onKeyDown={(event) => event.key === "Enter" && void run()}
			/>
			<Button
				size="sm"
				disabled={busy || !text.trim()}
				onClick={() => void run()}
			>
				Check
			</Button>
			{outcome && (
				<div
					role="status"
					className="rounded-xl bg-fill-quaternary px-3 py-3 text-footnote"
				>
					{outcome.kind === "match" && (
						<>
							<Text as="p" weight="semibold">
								Matches “{outcome.name}”
							</Text>
							<Text as="p" tone="secondary">
								{outcome.detail}. Nothing has changed since it was printed.
							</Text>
						</>
					)}
					{outcome.kind === "genuine" && (
						<>
							<Text as="p" weight="semibold">
								The signature is genuine
							</Text>
							<Text as="p" tone="secondary">
								{outcome.detail} {outcome.note}
							</Text>
						</>
					)}
					{outcome.kind === "none" && (
						<Text as="p">
							No receipt or invoice here has this code. The paper was changed
							after it was printed, or it did not come from this notebook.
						</Text>
					)}
					{outcome.kind === "forged" && (
						<Text as="p" weight="semibold">
							This seal does not check out. It was altered or made up.
						</Text>
					)}
					{outcome.kind === "unreadable" && (
						<Text as="p">
							That is not a check code or a seal. Copy it again from the paper.
						</Text>
					)}
				</div>
			)}
		</div>
	);
}
