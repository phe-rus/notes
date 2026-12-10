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
import { Select } from "@passui/react/select";
import { Switch } from "@passui/react/switch";
import { Text } from "@passui/react/text";
import {
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { useState } from "react";
import {
	type HistoryPolicy,
	historyPolicyQuery,
	historyUsageQuery,
} from "@/features/notebooks/history";
import { useArtifacts } from "@/features/notebooks/notebook";
import { allowReminders } from "@/features/notebooks/reminders";
import { BUILTIN_TEMPLATES } from "@/features/notebooks/template-picker";
import { lockStateQuery } from "@/features/security/lock";
import { messageOf } from "@/features/security/status";
import { invokeCommand } from "@/lib/platform";
import { switchKidMode } from "./appearance-boot";
import { useKidMode } from "./kid-mode";
import { preferences, setPreference } from "./preferences";

type StorageUsage = {
	notes: number;
	history: number;
	attachments: number;
	readable: number;
};

const storageUsageQuery = queryOptions({
	staleTime: 0,
	queryKey: ["storage-usage"],
	queryFn: () => invokeCommand<StorageUsage>("storage_usage"),
});

function size(bytes: number) {
	if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
	return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function General() {
	const storage = useQuery(storageUsageQuery);
	const policy = useQuery(historyPolicyQuery);
	const usage = useQuery(historyUsageQuery);
	return (
		<>
			<NotebookDefaults />
			<BusinessSettings />
			<ItemGroup
				size="sm"
				className={GROUP}
				title="Storage"
				footer="What this notebook takes on this device. Readable copies are the plain files kept beside the sealed notebook."
			>
				{(
					[
						["Notes", storage.data?.notes],
						["Version history", storage.data?.history],
						["Attachments", storage.data?.attachments],
						["Readable copies", storage.data?.readable],
					] as const
				).map(([label, bytes]) => (
					<Item key={label}>
						<ItemContent>
							<ItemTitle>{label}</ItemTitle>
							<ItemDescription>
								{bytes !== undefined
									? size(bytes)
									: storage.isError
										? "Couldn't read storage usage"
										: "Measuring…"}
							</ItemDescription>
						</ItemContent>
					</Item>
				))}
			</ItemGroup>
			<ItemGroup
				size="sm"
				className={GROUP}
				title="Version history"
				footer="Automatic versions use compressed, encrypted storage on this device. Versions you keep forever are never removed by cleanup."
			>
				<Item>
					<ItemContent>
						<ItemTitle>History storage</ItemTitle>
						<ItemDescription>
							{usage.data
								? `${(usage.data.bytes / 1024 / 1024).toFixed(2)} MB · ${usage.data.versions} versions · ${usage.data.kept} kept forever`
								: usage.isError
									? "Couldn't read storage usage"
									: "Measuring…"}
						</ItemDescription>
					</ItemContent>
				</Item>
			</ItemGroup>
			{policy.data ? (
				<HistoryForm key={JSON.stringify(policy.data)} initial={policy.data} />
			) : (
				<Text tone={policy.isError ? "danger" : "secondary"}>
					{policy.isError
						? messageOf(policy.error)
						: "Loading history settings…"}
				</Text>
			)}
		</>
	);
}

/** Rows sit on paper like Appearance: title and note on the left, the control on the right. */
const GROUP =
	"[&>div]:divide-separator/20 [&>div]:border-separator/0 [&>div]:bg-paper [&>div]:[--squircle-radius:0.875rem]";

function SwitchRow({
	title,
	description,
	checked,
	disabled,
	onChange,
}: {
	title: string;
	description?: string;
	checked: boolean;
	disabled?: boolean;
	onChange: (on: boolean) => void;
}) {
	return (
		<Item>
			<ItemContent>
				<ItemTitle>{title}</ItemTitle>
				{description && (
					<ItemDescription className="line-clamp-none whitespace-normal">
						{description}
					</ItemDescription>
				)}
			</ItemContent>
			<ItemActions>
				<Switch
					aria-label={title}
					checked={checked}
					disabled={disabled}
					onCheckedChange={onChange}
				/>
			</ItemActions>
		</Item>
	);
}

/** The header and numbering new receipts and invoices start with. */
function BusinessSettings() {
	const value = useSelector(preferences);
	const number = (label: string, key: "receiptNext" | "invoiceNext") => (
		<Item>
			<ItemContent>
				<ItemTitle>{label}</ItemTitle>
			</ItemContent>
			<ItemActions>
				<Input
					aria-label={label}
					inputMode="numeric"
					className="w-24"
					defaultValue={String(value[key])}
					onBlur={(event) => {
						const n = Number.parseInt(event.target.value, 10);
						if (Number.isInteger(n) && n >= 1)
							setPreference(key, Math.min(n, 999_999));
						else event.target.value = String(value[key]);
					}}
				/>
			</ItemActions>
		</Item>
	);

	return (
		<ItemGroup
			size="sm"
			title="Receipts and invoices"
			className={GROUP}
			footer="New receipts and invoices start with this header, the next number and today's date. Each one used moves the number up by one."
		>
			<Item>
				<ItemContent>
					<ItemTitle>Business name</ItemTitle>
				</ItemContent>
				<ItemActions>
					<Input
						aria-label="Business name"
						className="w-64"
						maxLength={80}
						defaultValue={value.businessName}
						onBlur={(event) =>
							setPreference("businessName", event.target.value)
						}
					/>
				</ItemActions>
			</Item>
			<Item>
				<ItemContent>
					<ItemTitle>Phone and address</ItemTitle>
				</ItemContent>
				<ItemActions>
					<Input
						aria-label="Phone and address"
						className="w-64"
						maxLength={160}
						defaultValue={value.businessContact}
						onBlur={(event) =>
							setPreference("businessContact", event.target.value)
						}
					/>
				</ItemActions>
			</Item>
			{number("Next receipt number", "receiptNext")}
			{number("Next invoice number", "invoiceNext")}
		</ItemGroup>
	);
}

function NotebookDefaults() {
	const value = useSelector(preferences);
	const { artifacts } = useArtifacts();

	return (
		<>
			<ItemGroup size="sm" title="Notes" className={GROUP}>
				<Item>
					<ItemContent>
						<ItemTitle>New notes start with</ItemTitle>
					</ItemContent>
					<ItemActions>
						<Select
							aria-label="Default template"
							value={value.defaultTemplate}
							onValueChange={(v) =>
								setPreference("defaultTemplate", v ?? "builtin:blank")
							}
							items={[
								...BUILTIN_TEMPLATES,
								...artifacts
									.filter((a) => a.isTemplate && !a.sensitive)
									.map((a) => ({ value: a.id, label: a.name })),
							]}
						/>
					</ItemActions>
				</Item>
				<SwitchRow
					title="Connected notes"
					description="Show the notes that link here below the editor."
					checked={value.backlinks}
					onChange={(v) => setPreference("backlinks", v)}
				/>
			</ItemGroup>

			<ItemGroup
				size="sm"
				title="Search"
				className={GROUP}
				footer="Filters can still be changed for each search."
			>
				<Item>
					<ItemContent>
						<ItemTitle>Search in</ItemTitle>
					</ItemContent>
					<ItemActions>
						<Select
							aria-label="Default search folder"
							value={value.searchFolder}
							onValueChange={(v) => setPreference("searchFolder", v ?? "all")}
							items={[
								{ value: "all", label: "All folders" },
								...artifacts
									.filter((a) => a.kind === "folder" && a.id !== "all")
									.map((a) => ({ value: a.id, label: a.name })),
							]}
						/>
					</ItemActions>
				</Item>
				<SwitchRow
					title="Recent first"
					description="Show recently edited results at the top."
					checked={value.searchRecent}
					onChange={(v) => setPreference("searchRecent", v)}
				/>
			</ItemGroup>

			<ItemGroup size="sm" title="Privacy" className={GROUP}>
				<SwitchRow
					title="Hide sensitive titles"
					description="Lists show “Sensitive note” until it is opened and revealed."
					checked={value.hideSensitiveTitles}
					onChange={(v) => setPreference("hideSensitiveTitles", v)}
				/>
			</ItemGroup>

			<ItemGroup
				size="sm"
				title="This device"
				className={GROUP}
				footer="These choices are saved on this device only."
			>
				<RemindersSwitch />
				<KidSwitch />
			</ItemGroup>
		</>
	);
}

/** Asks the system for permission when turned on; stays off if it is refused. */
function RemindersSwitch() {
	const value = useSelector(preferences);
	const [refused, setRefused] = useState(false);

	return (
		<SwitchRow
			title="Reminders"
			description={
				refused
					? "The system did not allow notifications. Allow them for Notables in its settings."
					: "A notification ten minutes before a timed event, and a morning summary. They show while Notables is running."
			}
			checked={value.reminders}
			onChange={async (on) => {
				setRefused(false);
				if (on && !(await allowReminders())) {
					setRefused(true);

					return;
				}
				setPreference("reminders", on);
			}}
		/>
	);
}

/** Kid mode needs a passcode or password, since that is what lets a grown-up back out. */
function KidSwitch() {
	const kid = useKidMode();
	const lock = useQuery(lockStateQuery);
	const navigate = useNavigate();
	const locked = Boolean(lock.data?.kind);

	return (
		<SwitchRow
			title="Kid mode"
			description={
				locked
					? "Big type, only notes, drawings, books and the calendar. Leaving needs your code."
					: "Set a passcode or password in Security first, so only a grown-up can leave."
			}
			checked={kid}
			disabled={!locked && !kid}
			onChange={(on) => {
				switchKidMode(on);
				if (on) void navigate({ to: "/" });
			}}
		/>
	);
}

function HistoryForm({ initial }: { initial: HistoryPolicy }) {
	const client = useQueryClient();
	const [value, setValue] = useState(initial);
	const refresh = () =>
		Promise.all([
			client.invalidateQueries(historyPolicyQuery),
			client.invalidateQueries(historyUsageQuery),
		]);
	const save = useMutation({
		mutationFn: () =>
			invokeCommand("set_history_policy", { args: { policy: value } }),
		onSuccess: refresh,
	});
	const cleanup = useMutation({
		mutationFn: () => invokeCommand<number>("clean_history"),
		onSuccess: refresh,
	});
	const fields = [
		{
			key: "intervalMinutes",
			label: "Checkpoint interval (minutes)",
			min: 1,
			max: 60,
		},
		{
			key: "retentionDays",
			label: "Keep automatic versions (days)",
			min: 1,
			max: 3650,
		},
		{
			key: "maxVersions",
			label: "Automatic versions per note",
			min: 1,
			max: 10000,
		},
		{
			key: "budgetMb",
			label: "Automatic history limit (MB)",
			min: 1,
			max: 10240,
		},
	] as const;
	return (
		<form
			className="flex flex-col gap-4"
			onSubmit={(e) => {
				e.preventDefault();
				save.mutate();
			}}
		>
			<ItemGroup size="sm" title="History limits" className={GROUP}>
				{fields.map(({ key, label, min, max }) => (
					<Item key={key}>
						<ItemContent>
							<ItemTitle>
								<label htmlFor={`history-${key}`}>{label}</label>
							</ItemTitle>
						</ItemContent>
						<ItemActions>
							<Input
								id={`history-${key}`}
								className="w-24!"
								type="number"
								min={min}
								max={max}
								required
								value={value[key]}
								onChange={(e) =>
									setValue({ ...value, [key]: e.target.valueAsNumber })
								}
							/>
						</ItemActions>
					</Item>
				))}
			</ItemGroup>
			<Text size="footnote" tone="secondary">
				Cleanup removes the oldest automatic versions beyond these limits. Your
				current notes and kept versions stay.
			</Text>
			<div className="flex flex-wrap gap-2">
				<Button
					size="sm"
					variant="accent"
					type="submit"
					disabled={save.isPending || cleanup.isPending}
				>
					Save limits
				</Button>
				<Button
					size="sm"
					variant="ghost"
					type="button"
					disabled={save.isPending || cleanup.isPending}
					onClick={() =>
						setValue({
							intervalMinutes: 5,
							retentionDays: 30,
							maxVersions: 100,
							budgetMb: 100,
						})
					}
				>
					Use recommended
				</Button>
				<Button
					size="sm"
					variant="ghost"
					type="button"
					disabled={
						save.isPending ||
						cleanup.isPending ||
						JSON.stringify(initial) !== JSON.stringify(value)
					}
					onClick={() => cleanup.mutate()}
				>
					Clean up now
				</Button>
			</div>
			{save.isSuccess && (
				<Text size="footnote" tone="secondary" role="status">
					History limits saved.
				</Text>
			)}
			{cleanup.isSuccess && (
				<Text size="footnote" tone="secondary" role="status">
					Removed {cleanup.data} automatic versions.
				</Text>
			)}
			{(save.isError || cleanup.isError) && (
				<Text role="alert" tone="danger">
					{messageOf(save.error ?? cleanup.error)}
				</Text>
			)}
		</form>
	);
}
