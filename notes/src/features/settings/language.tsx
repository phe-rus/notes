import { cn } from "@passui/react/cn";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { Locales } from "@passui/react/locales";
import { useState } from "react";

const LOCALES = ["en", "sw", "zh-Hans", "fr", "hi", "de"] as const;

/** The six app languages. Until the notebook settings exist the choice lives here only. */
export function Language() {
	const [locale, setLocale] = useState<(typeof LOCALES)[number]>("en");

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
						locales={LOCALES}
						locale={locale}
						onSelect={setLocale}
					/>
				</ItemActions>
			</Item>
		</ItemGroup>
	);
}
