import { ItemGroup } from "@passui/react/item";
import { createFileRoute } from "@tanstack/react-router";
import { FlatChoice } from "@/components/flat-choice";
import { GROUP, SettingRow } from "@/components/settings/rows";
import { setReaderLook, useReaderLook } from "@/features/books/reader-look";
import { READING_PAGES } from "@/features/settings/reading";

export const Route = createFileRoute("/_notes/settings/reading")({
	staticData: { title: "Reading" },
	component: RouteComponent,
});

function RouteComponent() {
	const look = useReaderLook();
	const { page, ink } = READING_PAGES[look.theme];

	return (
		<div className="flex flex-col gap-5">
			<div
				aria-hidden
				className="rounded-2xl border border-separator/50 px-7 py-6"
				style={{
					background: page,
					color: ink,
					fontFamily:
						look.font === "serif"
							? "Newsreader, Georgia, serif"
							: "system-ui, sans-serif",
					fontSize: `${look.size}px`,
					lineHeight: look.spacing,
				}}
			>
				It was the quiet hour, when the lamps were lit and the town had stopped
				pretending to be busy. She turned the page and kept reading.
			</div>
			<ItemGroup
				size="sm"
				className={GROUP}
				footer="Saved on this device and used for every book."
			>
				<SettingRow title="Page turning">
					<FlatChoice
						label="Page turning"
						value={look.mode}
						onChange={(mode) => setReaderLook({ mode })}
						options={[
							{ value: "flip", label: "Flip" },
							{ value: "scroll", label: "Scroll" },
						]}
					/>
				</SettingRow>
				<SettingRow title="Page colour">
					<FlatChoice
						label="Page colour"
						value={look.theme}
						onChange={(theme) => setReaderLook({ theme })}
						options={[
							{ value: "paper", label: "Paper" },
							{ value: "white", label: "White" },
							{ value: "night", label: "Night" },
						]}
					/>
				</SettingRow>
				<SettingRow title="Typeface">
					<FlatChoice
						label="Typeface"
						value={look.font}
						onChange={(font) => setReaderLook({ font })}
						options={[
							{ value: "serif", label: "Serif" },
							{ value: "sans", label: "Sans" },
						]}
					/>
				</SettingRow>
				<SettingRow title="Text size">
					<FlatChoice
						label="Text size"
						value={String(look.size)}
						onChange={(size) => setReaderLook({ size: Number(size) })}
						options={[18, 20, 22, 24, 26].map((n) => ({
							value: String(n),
							label: String(n),
						}))}
					/>
				</SettingRow>
				<SettingRow title="Line spacing">
					<FlatChoice
						label="Line spacing"
						value={String(look.spacing)}
						onChange={(spacing) => setReaderLook({ spacing: Number(spacing) })}
						options={[
							{ value: "1.4", label: "Tight" },
							{ value: "1.6", label: "Normal" },
							{ value: "1.9", label: "Loose" },
						]}
					/>
				</SettingRow>
			</ItemGroup>
		</div>
	);
}
