import { createAtom } from "@tanstack/react-store";
import {
	type Client,
	preferences,
	setPreference,
} from "@/features/settings/preferences";

/** Set while a new invoice or receipt waits to know who it is for; `ClientChooser` answers it. */
export const clientRequest = createAtom<{
	resolve: (client: Client | null) => void;
} | null>(null);

/** Asks who the document is for. Resolves at once with null when no clients are saved. */
export function chooseClient(templateId: string): Promise<Client | null> {
	if (!LINES[templateId as keyof typeof LINES]) return Promise.resolve(null);
	if (preferences.get().clients.length === 0) return Promise.resolve(null);

	return new Promise((resolve) => {
		clientRequest.set({
			resolve: (client) => {
				clientRequest.set(null);
				resolve(client);
			},
		});
	});
}

const LINES = {
	"builtin:receipt": {
		numbered: "Receipt no. 001 · Date · Received from",
		make: (n: string, date: string, client: Client | null) =>
			`Receipt no. ${n} · ${date} · Received from${client ? ` ${client.name}` : ""}`,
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
export function fillFor(
	templateId: string,
	client: Client | null = null,
): {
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
	const fill: [string, string][] = [
		[line.numbered, line.make(number, date, client)],
	];
	if (templateId === "builtin:invoice")
		fill.push(["@prop:notables:doc", "invoice"]);
	if (client && templateId === "builtin:invoice") {
		fill.push(["@prop:notables:client", client.id]);
		fill.push(["@prop:notables:client-name", client.name]);
	}
	if (client && templateId === "builtin:invoice")
		fill.push([
			"Client name, phone and address",
			[client.name, client.details].filter(Boolean).join(" · "),
		]);
	if (header) fill.push([PLACEHOLDER, header]);
	if (settings.businessLogo) fill.push(["@logo", settings.businessLogo]);

	return {
		fill,
		used: () => setPreference(line.counter, settings[line.counter] + 1),
	};
}
