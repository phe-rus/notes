import { useTheme } from "@passui/react/appearance";
import { cn } from "@passui/react/cn";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { SegmentedControl } from "@passui/react/segmented-control";
import { AccentPicker } from "@passui/react/swatch-picker";
import { useState } from "react";
import {
	applyTextSize,
	readTextSize,
	TEXT_SIZES,
	type TextSize,
} from "./appearance-boot";

/**
 * Theme and text size as rows, then the accent, in the order the first Notables
 * had them. The accent also tints the page, as PassUI draws it.
 */
export function Appearance() {
	const { theme, setTheme } = useTheme();
	const [size, setSize] = useState<TextSize>(readTextSize);

	return (
		<div className="flex flex-col gap-5">
			<ItemGroup
				size="sm"
				className="[&>div]:divide-separator/20 [&>div]:border-separator/0 [&>div]:bg-paper [&>div]:[--squircle-radius:0.875rem]"
			>
				<Item>
					<ItemContent>
						<ItemTitle>Theme</ItemTitle>
					</ItemContent>
					<ItemActions>
						<SegmentedControl
							className={cn("bg-separator/50! rounded-2xl!")}
							aria-label="Theme"
							defaultValue="system"
							value={theme ?? "system"}
							onValueChange={setTheme}
							options={[
								{ value: "system", label: "Auto" },
								{ value: "light", label: "Light" },
								{ value: "dark", label: "Dark" },
							]}
						/>
					</ItemActions>
				</Item>
				<Item>
					<ItemContent>
						<ItemTitle>Text size</ItemTitle>
						<ItemDescription>Scales the whole interface</ItemDescription>
					</ItemContent>
					<ItemActions>
						<SegmentedControl
							className={cn("bg-separator/50! rounded-2xl!")}
							aria-label="Text size"
							value={size}
							onValueChange={(next) => {
								setSize(next as TextSize);
								applyTextSize(next as TextSize);
							}}
							options={TEXT_SIZES.map(({ value, label }) => ({ value, label }))}
						/>
					</ItemActions>
				</Item>
			</ItemGroup>

			<ItemGroup
				className="[&>div]:divide-separator/20 [&>div]:border-separator/0 [&>div]:bg-paper [&>div]:[--squircle-radius:0.875rem]"
				size="sm"
				title="Accent"
				footer="Buttons, switches, links, selection and the page tint all follow it."
			>
				<div className="p-3">
					<AccentPicker size="lg" label="Accent colour" />
				</div>
			</ItemGroup>
		</div>
	);
}
