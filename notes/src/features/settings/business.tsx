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
import { shrinkLogo } from "./logo";
import { preferences, setPreference } from "./preferences";
import { GROUP } from "./rows";

/** Your business: the header and numbering new receipts and invoices start with. */
export function Business() {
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
		<Item>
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
