import { createAtom } from "@tanstack/react-store";

export type Client = { id: string; name: string; details: string };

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
	/** One mobile view for collections, Search and Trash; desktop always uses gallery. */
	collectionView: "list" | "gallery";
	pageWidth: "narrow" | "standard" | "wide";
	pageSmallText: boolean;
	/** Printed at the top of new receipts and invoices. */
	/** What the sidebar and Account call you. Stays on this device. */
	displayName: string;
	businessName: string;
	businessContact: string;
	/** A small picture (PNG data URL) placed under the title of new receipts and invoices. */
	businessLogo: string;
	/** People you bill or give receipts to, picked when a new invoice or receipt is made. */
	clients: Client[];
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
	collectionView: "list",
	pageWidth: "narrow",
	pageSmallText: false,
	displayName: "",
	businessName: "",
	businessContact: "",
	businessLogo: "",
	clients: [],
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
			displayName:
				typeof saved.displayName === "string"
					? saved.displayName.slice(0, 40)
					: "",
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
			clients: Array.isArray(saved.clients)
				? saved.clients
						.filter(
							(c: unknown): c is Client =>
								typeof c === "object" &&
								c !== null &&
								typeof (c as Client).id === "string" &&
								typeof (c as Client).name === "string" &&
								typeof (c as Client).details === "string",
						)
						.slice(0, 200)
						.map((c: Client) => ({
							id: c.id.slice(0, 40),
							name: c.name.slice(0, 80),
							details: c.details.slice(0, 160),
						}))
				: [],
			receiptNext: count(saved.receiptNext),
			invoiceNext: count(saved.invoiceNext),
			galleryOrder: saved.galleryOrder === "newest" ? "newest" : "manual",
			pageWidth:
				saved.pageWidth === "standard" || saved.pageWidth === "wide"
					? saved.pageWidth
					: "narrow",
			pageSmallText: saved.pageSmallText === true,
			collectionView:
				(saved.collectionView ?? saved.folderView) === "gallery"
					? "gallery"
					: "list",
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
