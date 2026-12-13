import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemTitle,
} from "@passui/react/item";
import { Switch } from "@passui/react/switch";

/** Rows sit on paper like Appearance: title and note on the left, the control on the right. */
export const GROUP =
	"[&>div]:divide-separator/20 [&>div]:border-separator/0 [&>div]:bg-paper [&>div]:[--squircle-radius:1rem] [&_[data-slot=item]>div]:h-auto [&_[data-slot=item]>div]:min-h-12 [&_[data-slot=item]>div]:py-2 [&_[data-slot=item]>div]:max-md:px-4";

export function SwitchRow({
	title,
	description,
	checked,
	disabled,
	onChange,
}: {
	title: string;
	description?: string;
	checked: boolean;
	disabled?: boolean;
	onChange: (on: boolean) => void;
}) {
	return (
		<Item>
			<ItemContent>
				<ItemTitle>{title}</ItemTitle>
				{description && (
					<ItemDescription className="line-clamp-none whitespace-normal">
						{description}
					</ItemDescription>
				)}
			</ItemContent>
			<ItemActions>
				<Switch
					aria-label={title}
					checked={checked}
					disabled={disabled}
					onCheckedChange={onChange}
				/>
			</ItemActions>
		</Item>
	);
}

export function SettingRow({
	title,
	children,
}: {
	title: string;
	children: React.ReactNode;
}) {
	return (
		<Item>
			<ItemContent>
				<ItemTitle>{title}</ItemTitle>
			</ItemContent>
			<ItemActions>{children}</ItemActions>
		</Item>
	);
}
