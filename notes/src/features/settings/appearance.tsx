import { useTheme } from "@passui/react/appearance";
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
				className="[&>div]:divide-separator/50 [&>div]:border-separator/50 [&>div]:bg-paper [&>div]:[--squircle-radius:0.875rem]"
			>
				<Item className="p-0! [&>div]:h-auto! [&>div]:min-h-11! [&>div]:px-3! [&>div]:py-1.5!">
					<ItemContent>
						<ItemTitle className="font-normal!">Theme</ItemTitle>
					</ItemContent>
					<ItemActions>
						<SegmentedControl
							className="bg-separator/50! ring-1 ring-separator ring-inset p-1! [&_button]:h-6! [&_button]:px-3.5! [&_button]:py-0! [&_button]:text-footnote!"
							aria-label="Theme"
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
				<Item className="p-0! [&>div]:h-auto! [&>div]:min-h-11! [&>div]:px-3! [&>div]:py-1.5!">
					<ItemContent>
						<ItemTitle className="font-normal!">Text size</ItemTitle>
						<ItemDescription>Scales the whole interface</ItemDescription>
					</ItemContent>
					<ItemActions>
						<SegmentedControl
							className="bg-separator/50! ring-1 ring-separator ring-inset p-1! [&_button]:h-6! [&_button]:px-3.5! [&_button]:py-0! [&_button]:text-footnote!"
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
				className="[&>div]:divide-separator/50 [&>div]:border-separator/50 [&>div]:bg-paper [&>div]:[--squircle-radius:0.875rem]"
				size="sm"
				title="Accent"
				footer="Buttons, switches, links, selection and the page tint all follow it."
			>
				<div className="p-3">
					<AccentPicker label="Accent colour" />
				</div>
			</ItemGroup>
		</div>
	);
}
