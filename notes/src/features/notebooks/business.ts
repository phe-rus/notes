import { preferences, setPreference } from "@/features/settings/preferences";

const LINES = {
	"builtin:receipt": {
		numbered: "Receipt no. 001 · Date · Received from",
		make: (n: string, date: string) =>
			`Receipt no. ${n} · ${date} · Received from`,
		counter: "receiptNext",
	},
	"builtin:invoice": {
		numbered: "Invoice no. 001 · Date · Due date",
		make: (n: string, date: string) => `Invoice no. ${n} · ${date} · Due date`,
		counter: "invoiceNext",
	},
} as const;

const PLACEHOLDER = "Business name, phone and address";

/**
 * What a new receipt or invoice swaps its placeholder lines for: the business header from
 * Settings, the next number (001, 002 ...) and today's date. Other templates get nothing.
 * `used` is called once the note exists, so the number is only spent on a real note.
 */
export function fillFor(templateId: string): {
	fill: [string, string][];
	used: () => void;
} {
	const line = LINES[templateId as keyof typeof LINES];
	if (!line) return { fill: [], used: () => {} };
	const settings = preferences.get();
	const number = String(settings[line.counter]).padStart(3, "0");
	const date = new Date().toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
	const header = [settings.businessName.trim(), settings.businessContact.trim()]
		.filter(Boolean)
		.join(" · ");
	const fill: [string, string][] = [[line.numbered, line.make(number, date)]];
	if (header) fill.push([PLACEHOLDER, header]);
	if (settings.businessLogo) fill.push(["@logo", settings.businessLogo]);

	return {
		fill,
		used: () => setPreference(line.counter, settings[line.counter] + 1),
	};
}
