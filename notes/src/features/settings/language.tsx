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
			className="[&>div]:divide-separator/50 [&>div]:border-separator/50 [&>div]:bg-paper [&>div]:[--squircle-radius:0.875rem]"
		>
			<Item className="p-0! [&>div]:h-auto! [&>div]:min-h-11! [&>div]:px-3! [&>div]:py-1.5!">
				<ItemContent>
					<ItemTitle className="font-normal!">App language</ItemTitle>
				</ItemContent>
				<ItemActions>
					<Locales
						size="sm"
						className="[&_button]:h-8! [&_button]:bg-separator/50! [&_button]:ring-1 [&_button]:ring-separator [&_button]:ring-inset [&_button]:py-0! [&_button]:ps-3! [&_button]:pe-2.5! [&_button]:text-footnote!"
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
