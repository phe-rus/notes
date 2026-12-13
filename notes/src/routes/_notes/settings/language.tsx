import { cn } from "@passui/react/cn";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { Locales } from "@passui/react/locales";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SETTINGS_LOCALES } from "@/features/settings/settings";

export const Route = createFileRoute("/_notes/settings/language")({
	staticData: { title: "Language" },
	component: RouteComponent,
});

function RouteComponent() {
	const [locale, setLocale] = useState<(typeof SETTINGS_LOCALES)[number]>("en");

	return (
		<ItemGroup
			size="sm"
			className="[&>div]:divide-separator/20 [&>div]:border-separator/0 [&>div]:bg-paper [&>div]:[--squircle-radius:0.875rem]"
		>
			<Item>
				<ItemContent>
					<ItemTitle>App language</ItemTitle>
				</ItemContent>
				<ItemActions>
					<Locales
						size="sm"
						className={cn(
							"[&_button]:h-8! [&_button]:bg-separator/50! [&_button]:ring-0!",
							"[&_button]:ring-separator [&_button]:ring-inset [&_button]:py-0!",
							"[&_button]:ps-3! [&_button]:pe-2.5! [&_button]:text-footnote!",
						)}
						label="App language"
						locales={SETTINGS_LOCALES}
						locale={locale}
						onSelect={setLocale}
					/>
				</ItemActions>
			</Item>
		</ItemGroup>
	);
}
