import { Input } from "@passui/react/input";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { Text } from "@passui/react/text";
import { useEffect, useMemo, useState } from "react";
import { AGREEMENT, AGREEMENT_TITLE } from "@/features/onboarding/agreement";
import { GROUP } from "./rows";

type Package = {
	name: string;
	version: string;
	license: string;
	kind: "web" | "native";
	text: number;
};
type Licenses = { texts: string[]; packages: Package[] };

/** Where a package with a choice of licences ("MIT OR Apache-2.0") is filed: the first of these it offers. */
const PREFERRED = [
	"MIT",
	"Apache-2.0",
	"ISC",
	"BSD-3-Clause",
	"BSD-2-Clause",
	"Zlib",
	"0BSD",
	"Unlicense",
	"MPL-2.0",
	"OFL-1.1",
];

function filedUnder(license: string) {
	const options = license
		.replace(/[()]/g, "")
		.split(/\s+(?:OR|AND)\s+|\s*\/\s*/)
		.map((part) => part.trim())
		.filter(Boolean);
	return (
		PREFERRED.find((name) => options.includes(name)) ?? options[0] ?? "Other"
	);
}

/**
 * Notables' own licence, then what it is built from, one row per licence. A row opens to the
 * packages under it and, on request, each one's notice. Loaded only when this page opens.
 */
export function Licenses() {
	const [data, setData] = useState<Licenses | null>(null);
	const [query, setQuery] = useState("");
	const [open, setOpen] = useState<string | null>(null);
	const [notices, setNotices] = useState(false);

	useEffect(() => {
		void import("./licenses.json").then((module) =>
			setData(module.default as Licenses),
		);
	}, []);

	const groups = useMemo(() => {
		const map = new Map<string, Package[]>();
		for (const pkg of data?.packages ?? []) {
			const key = filedUnder(pkg.license);
			map.set(key, [...(map.get(key) ?? []), pkg]);
		}
		return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
	}, [data]);

	const needle = query.trim().toLowerCase();
	const found = needle
		? (data?.packages ?? []).filter((p) =>
				`${p.name} ${p.license}`.toLowerCase().includes(needle),
			)
		: [];

	return (
		<div className="flex flex-col gap-4">
			<ItemGroup size="sm" className={GROUP}>
				<Item
					open={open === "own"}
					onOpenChange={(next) => setOpen(next ? "own" : null)}
					panel={
						open === "own" ? (
							<div className="flex flex-col gap-3">
								{AGREEMENT.map((part) => (
									<div key={part.heading} className="flex flex-col gap-0.5">
										<Text size="footnote" weight="semibold">
											{part.heading}
										</Text>
										<Text
											size="footnote"
											tone="secondary"
											className="whitespace-normal"
										>
											{part.body}
										</Text>
									</div>
								))}
							</div>
						) : null
					}
				>
					<ItemContent>
						<ItemTitle className="font-normal!">{AGREEMENT_TITLE}</ItemTitle>
						<ItemDescription>For the Notables app</ItemDescription>
					</ItemContent>
				</Item>
			</ItemGroup>

			<Input
				aria-label="Search packages"
				placeholder="Search"
				value={query}
				onChange={(event) => setQuery(event.target.value)}
			/>

			{needle ? (
				<ul className="m-0 flex list-none flex-col gap-1.5 rounded-2xl bg-paper p-4">
					{found.slice(0, 80).map((p) => (
						<li
							key={`${p.kind}:${p.name}@${p.version}`}
							className="flex items-baseline justify-between gap-3 text-footnote"
						>
							<span className="truncate">{p.name}</span>
							<span className="shrink-0 text-label-secondary">
								{p.version} · {p.license}
							</span>
						</li>
					))}
					{found.length === 0 && (
						<Text tone="secondary" size="footnote">
							Nothing matches.
						</Text>
					)}
				</ul>
			) : (
				<ItemGroup
					size="sm"
					title="Made with"
					className={GROUP}
					footer="Their licenses ask that each notice stays with the software, so every notice is here."
				>
					{!data && (
						<Item>
							<ItemContent>
								<Text tone="secondary">Loading…</Text>
							</ItemContent>
						</Item>
					)}
					{groups.map(([name, packages]) => (
						<Item
							key={name}
							open={open === name}
							onOpenChange={(next) => {
								setOpen(next ? name : null);
								setNotices(false);
							}}
							panel={
								open === name ? (
									<div className="flex flex-col gap-3">
										<Text
											tone="secondary"
											size="footnote"
											className="whitespace-normal"
										>
											{packages.map((p) => p.name).join(", ")}
										</Text>
										<button
											type="button"
											onClick={() => setNotices(!notices)}
											className="self-start text-footnote text-accent"
										>
											{notices ? "Hide notices" : "Show notices"}
										</button>
										{notices && (
											<pre className="m-0 max-h-80 overflow-auto whitespace-pre-wrap font-sans text-caption text-label-secondary">
												{[
													...new Set(
														packages.map((p) =>
															p.text >= 0 ? data?.texts[p.text] : null,
														),
													),
												]
													.filter(Boolean)
													.join("\n\n———\n\n")}
											</pre>
										)}
									</div>
								) : undefined
							}
						>
							<ItemContent>
								<ItemTitle className="font-normal!">{name}</ItemTitle>
								<ItemDescription>
									{packages.length}{" "}
									{packages.length === 1 ? "package" : "packages"}
								</ItemDescription>
							</ItemContent>
						</Item>
					))}
				</ItemGroup>
			)}
		</div>
	);
}
