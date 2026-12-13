import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { Text } from "@passui/react/text";
import { useSelector } from "@tanstack/react-store";
import { useRef, useState } from "react";
import { GROUP } from "@/components/settings/rows";
import { shrinkLogo } from "@/features/settings/logo";
import {
	type Client,
	preferences,
	setPreference,
} from "@/features/settings/preferences";
import { owedByClient, owedLine } from "./client-balance";
import { useArtifacts } from "./notebook";

/** Your business: the header and numbering new receipts and invoices start with. */
export function BusinessForm() {
	const value = useSelector(preferences);

	return (
		<>
			<ItemGroup
				size="sm"
				title="Your business"
				className={GROUP}
				footer="Printed at the top of every new receipt and invoice. Notes you already made are not changed."
			>
				<LogoRow />
				<TextRow
					label="Business name"
					value={value.businessName}
					max={80}
					onSave={(text) => setPreference("businessName", text)}
				/>
				<TextRow
					label="Phone and address"
					value={value.businessContact}
					max={160}
					onSave={(text) => setPreference("businessContact", text)}
				/>
			</ItemGroup>
			<Clients />
			<ItemGroup
				size="sm"
				title="Numbering"
				className={GROUP}
				footer="Each new receipt or invoice takes the next number, then the number moves up by one."
			>
				<NumberRow
					label="Next receipt number"
					value={value.receiptNext}
					onSave={(n) => setPreference("receiptNext", n)}
				/>
				<NumberRow
					label="Next invoice number"
					value={value.invoiceNext}
					onSave={(n) => setPreference("invoiceNext", n)}
				/>
			</ItemGroup>
		</>
	);
}

function TextRow({
	label,
	value,
	max,
	onSave,
}: {
	label: string;
	value: string;
	max: number;
	onSave: (text: string) => void;
}) {
	return (
		<Item>
			<ItemContent>
				<ItemTitle>{label}</ItemTitle>
			</ItemContent>
			<ItemActions>
				<Input
					aria-label={label}
					className="w-64"
					maxLength={max}
					defaultValue={value}
					onBlur={(event) => onSave(event.target.value)}
				/>
			</ItemActions>
		</Item>
	);
}

function NumberRow({
	label,
	value,
	onSave,
}: {
	label: string;
	value: number;
	onSave: (n: number) => void;
}) {
	return (
		<Item>
			<ItemContent>
				<ItemTitle>{label}</ItemTitle>
			</ItemContent>
			<ItemActions>
				<Input
					aria-label={label}
					inputMode="numeric"
					className="w-24"
					defaultValue={String(value)}
					onBlur={(event) => {
						const n = Number.parseInt(event.target.value, 10);
						if (Number.isInteger(n) && n >= 1) onSave(Math.min(n, 999_999));
						else event.target.value = String(value);
					}}
				/>
			</ItemActions>
		</Item>
	);
}

/** The logo: a small picture, chosen from a file and kept on this device. */
function LogoRow() {
	const { businessLogo } = useSelector(preferences);
	const input = useRef<HTMLInputElement>(null);
	const [problem, setProblem] = useState<string | null>(null);

	return (
		<Item className="h-auto min-h-14 py-2.5">
			<ItemContent>
				<ItemTitle>Logo</ItemTitle>
				<ItemDescription className="line-clamp-none whitespace-normal">
					{problem ??
						"Shown small, under the title. A square or wide picture works best."}
				</ItemDescription>
			</ItemContent>
			<ItemActions className="gap-3">
				{businessLogo ? (
					<img
						src={businessLogo}
						alt="Your logo"
						className="size-10 rounded-md border border-separator/50 bg-white object-contain"
					/>
				) : (
					<Text tone="tertiary" size="caption">
						None
					</Text>
				)}
				<input
					ref={input}
					type="file"
					accept="image/png,image/jpeg,image/webp"
					className="sr-only"
					tabIndex={-1}
					aria-label="Logo file"
					onChange={async (event) => {
						const file = event.target.files?.[0];
						event.target.value = "";
						if (!file) return;
						try {
							setPreference("businessLogo", await shrinkLogo(file));
							setProblem(null);
						} catch (error) {
							setProblem(
								error instanceof Error
									? error.message
									: "That picture didn't open.",
							);
						}
					}}
				/>
				<Button
					variant="ghost"
					size="sm"
					onClick={() => input.current?.click()}
				>
					{businessLogo ? "Change" : "Choose…"}
				</Button>
				{businessLogo && (
					<Button
						variant="ghost"
						size="sm"
						onClick={() => {
							setPreference("businessLogo", "");
							setProblem(null);
						}}
					>
						Remove
					</Button>
				)}
			</ItemActions>
		</Item>
	);
}

/** People you bill: asked for when a new invoice or receipt is made, so their name lands on it. */
function Clients() {
	const { clients } = useSelector(preferences);
	const { artifacts } = useArtifacts();
	const owed = owedByClient(artifacts);
	const name = useRef<HTMLInputElement>(null);
	const details = useRef<HTMLInputElement>(null);
	const save = (next: Client[]) => setPreference("clients", next);
	const add = () => {
		const who = name.current?.value.trim() ?? "";
		if (!who || clients.length >= 200) return;
		save([
			...clients,
			{
				id: crypto.randomUUID().slice(0, 12),
				name: who,
				details: details.current?.value.trim() ?? "",
			},
		]);
		if (name.current) name.current.value = "";
		if (details.current) details.current.value = "";
		name.current?.focus();
	};

	return (
		<ItemGroup
			size="sm"
			title="Clients"
			className={GROUP}
			footer="When you make an invoice or receipt, you pick who it is for and their name is filled in."
		>
			{clients.map((client) => (
				<Item key={client.id} className="h-auto min-h-14 py-2.5">
					<ItemContent>
						<ItemTitle>{client.name}</ItemTitle>
						<ItemDescription>
							{[client.details, owedLine(owed.get(client.id))]
								.filter(Boolean)
								.join(" · ")}
						</ItemDescription>
					</ItemContent>
					<ItemActions>
						<Button
							variant="ghost"
							size="sm"
							aria-label={`Remove ${client.name}`}
							onClick={() => save(clients.filter((c) => c.id !== client.id))}
						>
							Remove
						</Button>
					</ItemActions>
				</Item>
			))}
			<Item className="h-auto py-2.5">
				<ItemContent className="gap-2">
					<Input
						ref={name}
						aria-label="Client name"
						placeholder="Name"
						maxLength={80}
					/>
					<Input
						ref={details}
						aria-label="Client phone and address"
						placeholder="Phone and address"
						maxLength={160}
						onKeyDown={(event) => event.key === "Enter" && add()}
					/>
				</ItemContent>
				<ItemActions>
					<Button size="sm" onClick={add}>
						Add
					</Button>
				</ItemActions>
			</Item>
		</ItemGroup>
	);
}
