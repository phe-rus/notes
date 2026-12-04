import { useTheme } from "@passui/react/appearance";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { SegmentedControl } from "@passui/react/segmented-control";
import { AccentPicker } from "@passui/react/swatch-picker";

/** Light or dark, and PassUI's accent colours. PassUI remembers both. */
export function Appearance() {
	const { theme, setTheme } = useTheme();

	return (
		<ItemGroup title="Theme">
			<Item>
				<ItemContent>
					<ItemTitle>Appearance</ItemTitle>
				</ItemContent>
				<ItemActions>
					<SegmentedControl
						aria-label="Appearance"
						value={theme ?? "system"}
						onValueChange={setTheme}
						options={[
							{ value: "system", label: "System" },
							{ value: "light", label: "Light" },
							{ value: "dark", label: "Dark" },
						]}
					/>
				</ItemActions>
			</Item>
			<Item>
				<ItemContent>
					<ItemTitle>Accent</ItemTitle>
				</ItemContent>
				<ItemActions>
					<AccentPicker label="Accent colour" size="sm" />
				</ItemActions>
			</Item>
		</ItemGroup>
	);
}
