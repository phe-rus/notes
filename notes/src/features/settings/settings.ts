import { CloudIcon } from "@passui/icons/cloud";
import { LanguageIcon } from "@passui/icons/language";
import { LibraryIcon } from "@passui/icons/library";
import { PaletteIcon } from "@passui/icons/palette";
import { SettingsIcon } from "@passui/icons/settings";
import { ShieldIcon } from "@passui/icons/shield";

/** The settings screens, in the order they are listed. */
export const SETTINGS_SECTIONS = [
	{ id: "general", label: "General", icon: SettingsIcon },
	{ id: "appearance", label: "Appearance", icon: PaletteIcon },
	{ id: "language", label: "Language", icon: LanguageIcon },
	{ id: "reading", label: "Reading", icon: LibraryIcon },
	{ id: "security", label: "Security", icon: ShieldIcon },
	{ id: "sync", label: "Sync", icon: CloudIcon },
] as const;

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]["id"];

/** Narrows a URL segment to a real section, so an unknown one is a not-found. */
export function isSettingsSection(value: string): value is SettingsSectionId {
	return SETTINGS_SECTIONS.some((section) => section.id === value);
}
