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
		<ItemGroup title="Language">
			<Item>
				<ItemContent>
					<ItemTitle>App language</ItemTitle>
				</ItemContent>
				<ItemActions>
					<Locales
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
