import { CertificateIcon as ScrollIcon } from "@passui/icons/certificate";
import { CloudIcon } from "@passui/icons/cloud";
import { HardDriveIcon } from "@passui/icons/hard-drive";
import { InfoIcon } from "@passui/icons/info";
import { LanguageIcon } from "@passui/icons/language";
import { LibraryIcon } from "@passui/icons/library";
import { PaletteIcon } from "@passui/icons/palette";
import { PersonIcon } from "@passui/icons/person";
import { SettingsIcon } from "@passui/icons/settings";
import { ShieldIcon } from "@passui/icons/shield";

/** The settings screens. */
export const SETTINGS_SECTIONS = [
	{ id: "account", label: "Account", icon: PersonIcon },
	{ id: "general", label: "General", icon: SettingsIcon },
	{ id: "storage", label: "Storage & history", icon: HardDriveIcon },
	{ id: "appearance", label: "Appearance", icon: PaletteIcon },
	{ id: "language", label: "Language", icon: LanguageIcon },
	{ id: "reading", label: "Reading", icon: LibraryIcon },
	{ id: "security", label: "Security", icon: ShieldIcon },
	{ id: "sync", label: "Sync", icon: CloudIcon },
	{ id: "about", label: "About", icon: InfoIcon },
	{ id: "licenses", label: "Licenses", icon: ScrollIcon },
] as const;

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]["id"];

/** The headings the list is grouped under, in order. */
export const SETTINGS_GROUPS: ReadonlyArray<{
	title: string;
	ids: readonly SettingsSectionId[];
}> = [
	{ title: "Notebook", ids: ["general", "storage"] },
	{ title: "Devices & Sharing", ids: ["sync"] },
	{ title: "Personalization", ids: ["appearance", "language", "reading"] },
	{ title: "App & Privacy", ids: ["security", "about", "licenses"] },
];

/** Narrows a URL segment to a real section, so an unknown one is a not-found. */
export function isSettingsSection(value: string): value is SettingsSectionId {
	return SETTINGS_SECTIONS.some((section) => section.id === value);
}
