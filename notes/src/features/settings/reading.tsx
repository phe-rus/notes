import { Item, ItemContent, ItemGroup, ItemTitle } from "@passui/react/item";
import { Select } from "@passui/react/select";
import { setReaderLook, useReaderLook } from "@/features/books/reader-look";

/** How books look when you read them. The same choices the reader offers, kept in one place with the other settings. */
export function Reading() {
	const look = useReaderLook();
	return (
		<ItemGroup
			size="sm"
			title="Reader"
			footer="These choices are saved on this device and apply to every book."
		>
			<Item>
				<ItemContent>
					<ItemTitle>Page turning</ItemTitle>
					<Select
						aria-label="Page turning"
						value={look.mode}
						onValueChange={(v) =>
							setReaderLook({ mode: v === "scroll" ? "scroll" : "flip" })
						}
						items={[
							{ value: "flip", label: "Flip pages" },
							{ value: "scroll", label: "Scroll" },
						]}
					/>
				</ItemContent>
			</Item>
			<Item>
				<ItemContent>
					<ItemTitle>Page color</ItemTitle>
					<Select
						aria-label="Page color"
						value={look.theme}
						onValueChange={(v) =>
							setReaderLook({
								theme: v === "white" || v === "night" ? v : "paper",
							})
						}
						items={[
							{ value: "paper", label: "Paper" },
							{ value: "white", label: "White" },
							{ value: "night", label: "Night" },
						]}
					/>
				</ItemContent>
			</Item>
			<Item>
				<ItemContent>
					<ItemTitle>Font</ItemTitle>
					<Select
						aria-label="Reader font"
						value={look.font}
						onValueChange={(v) =>
							setReaderLook({ font: v === "sans" ? "sans" : "serif" })
						}
						items={[
							{ value: "serif", label: "Serif" },
							{ value: "sans", label: "Sans" },
						]}
					/>
				</ItemContent>
			</Item>
			<Item>
				<ItemContent>
					<ItemTitle>Text size</ItemTitle>
					<Select
						aria-label="Reader text size"
						value={String(look.size)}
						onValueChange={(v) => setReaderLook({ size: Number(v) })}
						items={[16, 17, 18, 19, 20, 22, 24, 26].map((n) => ({
							value: String(n),
							label: `${n} pt`,
						}))}
					/>
				</ItemContent>
			</Item>
			<Item>
				<ItemContent>
					<ItemTitle>Line spacing</ItemTitle>
					<Select
						aria-label="Reader line spacing"
						value={String(look.spacing)}
						onValueChange={(v) => setReaderLook({ spacing: Number(v) })}
						items={[
							{ value: "1.4", label: "Tight" },
							{ value: "1.65", label: "Normal" },
							{ value: "1.9", label: "Loose" },
						]}
					/>
				</ItemContent>
			</Item>
		</ItemGroup>
	);
}
