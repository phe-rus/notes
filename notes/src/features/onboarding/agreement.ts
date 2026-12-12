/**
 * The agreement shown in setup and under Settings > Licenses. It covers the app people install,
 * not the source code, which is published separately under its own terms.
 * DRAFT: this is plain-language placeholder wording for Pherus to review and replace.
 */
export const AGREEMENT_TITLE = "Notables License Agreement";

export const AGREEMENT: ReadonlyArray<{ heading: string; body: string }> = [
	{
		heading: "The app",
		body: "Pherus grants you a personal, non-exclusive, non-transferable license to install and use Notables on devices you own or control. The app is licensed to you, not sold.",
	},
	{
		heading: "Your content",
		body: "Your notes, books and files are yours. They are stored on your device, and Pherus does not receive them unless you turn on sync or publish something.",
	},
	{
		heading: "What you agree not to do",
		body: "Do not copy, resell or redistribute the app, remove its notices, or use it unlawfully. Do not reverse engineer it except where the law allows.",
	},
	{
		heading: "The source code",
		body: "Notables' source code is published separately. You may self-host and manage it under the terms that come with it. Those terms do not change this agreement for the app you install.",
	},
	{
		heading: "Other software",
		body: "Notables is built with open-source software under its own licenses, listed in Settings, Licenses.",
	},
	{
		heading: "No warranty",
		body: 'The app is provided "as is", without warranty of any kind. To the extent the law allows, Pherus is not liable for loss or damage arising from its use, including loss of notes you have not backed up.',
	},
	{
		heading: "Ending",
		body: "You can stop at any time by uninstalling the app. Pherus may end this license if you break these terms.",
	},
];
