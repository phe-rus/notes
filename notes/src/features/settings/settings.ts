import { BriefcaseIcon } from "@passui/icons/briefcase";
import { CloudIcon } from "@passui/icons/cloud";
import { HardDriveIcon } from "@passui/icons/hard-drive";
import { InfoIcon } from "@passui/icons/info";
import { LanguageIcon } from "@passui/icons/language";
import { LibraryIcon } from "@passui/icons/library";
import { PaletteIcon } from "@passui/icons/palette";
import { SettingsIcon } from "@passui/icons/settings";
import { ShieldIcon } from "@passui/icons/shield";

/** The settings screens. */
export const SETTINGS_SECTIONS = [
	{ id: "general", label: "General", icon: SettingsIcon },
	{ id: "business", label: "Business", icon: BriefcaseIcon },
	{ id: "storage", label: "Storage & history", icon: HardDriveIcon },
	{ id: "appearance", label: "Appearance", icon: PaletteIcon },
	{ id: "language", label: "Language", icon: LanguageIcon },
	{ id: "reading", label: "Reading", icon: LibraryIcon },
	{ id: "security", label: "Security", icon: ShieldIcon },
	{ id: "sync", label: "Sync", icon: CloudIcon },
	{ id: "about", label: "About", icon: InfoIcon },
] as const;

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]["id"];

/** The headings the list is grouped under, in order. */
export const SETTINGS_GROUPS: ReadonlyArray<{
	title: string;
	ids: readonly SettingsSectionId[];
}> = [
	{ title: "Notebook", ids: ["general", "business", "storage"] },
	{ title: "Devices & Sharing", ids: ["sync"] },
	{ title: "Personalization", ids: ["appearance", "language", "reading"] },
	{ title: "App & Privacy", ids: ["security", "about"] },
];

/** Narrows a URL segment to a real section, so an unknown one is a not-found. */
export function isSettingsSection(value: string): value is SettingsSectionId {
	return SETTINGS_SECTIONS.some((section) => section.id === value);
}
