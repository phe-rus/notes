import { useTheme } from "@passui/react/appearance";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { SegmentedControl } from "@passui/react/segmented-control";

/** Light, dark or follow the system. PassUI's theme provider remembers the choice. */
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
		</ItemGroup>
	);
}
