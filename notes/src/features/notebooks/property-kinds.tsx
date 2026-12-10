import { CalendarIcon } from "@passui/icons/calendar";
import { CheckmarkCircleIcon } from "@passui/icons/checkmark-circle";
import { ClockIcon } from "@passui/icons/clock";
import { HashIcon } from "@passui/icons/hash";
import { LinkIcon } from "@passui/icons/link";
import { ListIcon } from "@passui/icons/list";
import { TextFontIcon } from "@passui/icons/text-font";
import { cn } from "@passui/react/cn";
import type { ComponentType } from "react";
import type { PropertyDefinition } from "./notebook";

type Kind = PropertyDefinition["kind"];

/** Every kind of column a database can have, in the order the type menu shows them. */
export const PROPERTY_KINDS: {
	value: Kind;
	label: string;
	Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}[] = [
	{ value: "text", label: "Text", Icon: TextFontIcon },
	{ value: "number", label: "Number", Icon: HashIcon },
	{ value: "select", label: "Select", Icon: ListIcon },
	{ value: "multiselect", label: "Multi-select", Icon: ListIcon },
	{ value: "status", label: "Status", Icon: CheckmarkCircleIcon },
	{ value: "date", label: "Date", Icon: CalendarIcon },
	{ value: "checkbox", label: "Checkbox", Icon: CheckmarkCircleIcon },
	{ value: "url", label: "Link", Icon: LinkIcon },
	{ value: "edited", label: "Last edited", Icon: ClockIcon },
];

export const kindIcon = (kind: Kind) =>
	PROPERTY_KINDS.find((entry) => entry.value === kind)?.Icon ?? TextFontIcon;

export const hasChoices = (kind: Kind) =>
	kind === "select" || kind === "multiselect" || kind === "status";

/** What a status starts with, so a new status column is useful at once. */
export const STATUS_CHOICES = ["To do", "In progress", "Done"];

/** The dot before a status: quiet at the start, amber on the way, green at the end. */
export function StatusDot({
	options,
	value,
}: {
	options: string[];
	value: string | null;
}) {
	const at = value === null ? -1 : options.indexOf(value);
	const last = options.length - 1;

	return (
		<span
			aria-hidden
			className={cn(
				"size-2 shrink-0 rounded-full",
				at <= 0 || last === 0
					? "bg-label-tertiary"
					: at === last
						? "bg-emerald-500"
						: "bg-amber-500",
			)}
		/>
	);
}
