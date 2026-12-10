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
	"[&>div]:divide-separator/20 [&>div]:border-separator/0 [&>div]:bg-paper [&>div]:[--squircle-radius:0.875rem]";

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
