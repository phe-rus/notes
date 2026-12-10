import { createAtom } from "@tanstack/react-store";

type Preferences = {
	backlinks: boolean;
	/** System notifications for what is coming up, while the app is running. */
	reminders: boolean;
	/** Sensitive notes show as "Sensitive note, 10 Dec" in lists until opened and revealed. */
	hideSensitiveTitles: boolean;
	searchFolder: string;
	searchRecent: boolean;
	defaultTemplate: string;
	galleryOrder: "manual" | "newest";
	/** Printed at the top of new receipts and invoices. */
	businessName: string;
	businessContact: string;
	/** A small picture (PNG data URL) placed under the title of new receipts and invoices. */
	businessLogo: string;
	/** The number the next receipt or invoice gets. */
	receiptNext: number;
	invoiceNext: number;
};
const defaults: Preferences = {
	backlinks: true,
	reminders: false,
	hideSensitiveTitles: false,
	searchFolder: "all",
	searchRecent: false,
	defaultTemplate: "builtin:blank",
	galleryOrder: "manual",
	businessName: "",
	businessContact: "",
	businessLogo: "",
	receiptNext: 1,
	invoiceNext: 1,
};
function read(): Preferences {
	try {
		const saved = JSON.parse(
			localStorage.getItem("notables:preferences") ?? "{}",
		);
		const count = (value: unknown) =>
			typeof value === "number" && Number.isInteger(value) && value >= 1
				? Math.min(value, 999_999)
				: 1;

		return {
			businessName:
				typeof saved.businessName === "string"
					? saved.businessName.slice(0, 80)
					: "",
			businessContact:
				typeof saved.businessContact === "string"
					? saved.businessContact.slice(0, 160)
					: "",
			businessLogo:
				typeof saved.businessLogo === "string" &&
				saved.businessLogo.startsWith("data:image/png;base64,") &&
				saved.businessLogo.length <= 190_000
					? saved.businessLogo
					: "",
			receiptNext: count(saved.receiptNext),
			invoiceNext: count(saved.invoiceNext),
			galleryOrder: saved.galleryOrder === "newest" ? "newest" : "manual",
			hideSensitiveTitles: saved.hideSensitiveTitles === true,
			reminders: saved.reminders === true,
			backlinks:
				typeof saved.backlinks === "boolean"
					? saved.backlinks
					: defaults.backlinks,
			searchFolder:
				typeof saved.searchFolder === "string"
					? saved.searchFolder
					: defaults.searchFolder,
			searchRecent:
				typeof saved.searchRecent === "boolean"
					? saved.searchRecent
					: defaults.searchRecent,
			defaultTemplate:
				typeof saved.defaultTemplate === "string"
					? saved.defaultTemplate
					: defaults.defaultTemplate,
		};
	} catch {
		return defaults;
	}
}
export const preferences = createAtom<Preferences>(read());
export function setPreference<K extends keyof Preferences>(
	key: K,
	value: Preferences[K],
) {
	preferences.set((current) => {
		const next = { ...current, [key]: value };
		try {
			localStorage.setItem("notables:preferences", JSON.stringify(next));
		} catch {
			/* The setting lasts until the window closes when storage is unavailable. */
		}
		return next;
	});
}
