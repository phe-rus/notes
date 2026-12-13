import { useTheme } from "@passui/react/appearance";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { AccentPicker } from "@passui/react/swatch-picker";
import { Switch } from "@passui/react/switch";
import { createFileRoute } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { useState } from "react";
import { FlatChoice } from "@/components/flat-choice";
import { GROUP } from "@/components/settings/rows";
import {
	applyTextSize,
	readTextSize,
	TEXT_SIZES,
	type TextSize,
} from "@/features/settings/appearance-boot";
import { preferences, setPreference } from "@/features/settings/preferences";

export const Route = createFileRoute("/_notes/settings/appearance")({
	staticData: { title: "Appearance" },
	component: RouteComponent,
});

function RouteComponent() {
	const { theme, setTheme } = useTheme();
	const [size, setSize] = useState<TextSize>(readTextSize);
	const page = useSelector(preferences);

	return (
		<div className="flex flex-col gap-5">
			<ItemGroup size="sm" className={GROUP}>
				<Item>
					<ItemContent>
						<ItemTitle>Theme</ItemTitle>
					</ItemContent>
					<ItemActions>
						<FlatChoice
							label="Theme"
							value={(theme ?? "system") as "system" | "light" | "dark"}
							onChange={setTheme}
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
						<FlatChoice
							label="Text size"
							value={size}
							onChange={(next) => {
								setSize(next);
								applyTextSize(next);
							}}
							options={TEXT_SIZES.map(({ value, label }) => ({ value, label }))}
						/>
					</ItemActions>
				</Item>
				<Item>
					<ItemContent>
						<ItemTitle>Page width</ItemTitle>
					</ItemContent>
					<ItemActions>
						<FlatChoice
							label="Page width"
							value={page.pageWidth}
							onChange={(value) => setPreference("pageWidth", value)}
							options={
								[
									{ value: "narrow", label: "Narrow" },
									{ value: "standard", label: "Standard" },
									{ value: "wide", label: "Wide" },
								] as const
							}
						/>
					</ItemActions>
				</Item>
				<Item>
					<ItemContent>
						<ItemTitle>Small text</ItemTitle>
					</ItemContent>
					<ItemActions>
						<Switch
							aria-label="Small text"
							checked={page.pageSmallText}
							onCheckedChange={(value) => setPreference("pageSmallText", value)}
						/>
					</ItemActions>
				</Item>
			</ItemGroup>

			<ItemGroup
				className={GROUP}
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
