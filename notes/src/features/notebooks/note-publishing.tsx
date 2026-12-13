import { CopyIcon } from "@passui/icons/copy";
import { LockIcon } from "@passui/icons/lock";
import { Button } from "@passui/react/button";
import { Switch } from "@passui/react/switch";
import { Text } from "@passui/react/text";

/** The unpublished state of the publishing board, awaiting a connected host. */
export function NotePublishing({ sensitive }: { sensitive: boolean }) {
	return (
		<div className="note-publishing flex flex-col gap-2">
			<div className="publishing-card flex flex-col gap-2 rounded-md bg-surface p-2 glass-rim">
				<div className="flex items-center gap-1.5">
					<span
						aria-hidden
						className="size-1.5 rounded-full bg-label-tertiary"
					/>
					<Text size="caption" weight="semibold">
						Not published
					</Text>
					<Text size="caption2" tone="secondary">
						· Private draft
					</Text>
				</div>
				<div className="flex h-7 items-center justify-between gap-2 rounded bg-fill/60 px-2">
					<Text size="caption" tone="secondary">
						No public link
					</Text>
					<CopyIcon aria-hidden className="size-3 text-label-tertiary" />
				</div>
				<div className="flex gap-1.5">
					<Button
						size="xs"
						variant="secondary"
						className="details-compact-action h-6! flex-1 rounded-md!"
						disabled
					>
						Publish
					</Button>
					<Button
						size="xs"
						variant="secondary"
						className="details-compact-action h-6! flex-1 rounded-md!"
						disabled
					>
						Copy link
					</Button>
				</div>
			</div>
			<Text size="caption2" tone="secondary" weight="medium" className="px-1">
				Who can see it
			</Text>
			<div className="divide-y divide-separator overflow-hidden rounded-md bg-surface glass-rim">
				<div className="publishing-option flex min-h-8 items-center gap-2 px-2">
					<LockIcon aria-hidden className="size-3.5 text-label-secondary" />
					<Text size="caption">Only you</Text>
				</div>
				<div className="publishing-option flex min-h-8 items-center justify-between gap-2 px-2">
					<Text size="caption" tone="secondary">
						Require password
					</Text>
					<Switch
						aria-label="Require password"
						checked={false}
						disabled
						size="sm"
					/>
				</div>
				<div className="publishing-option flex min-h-8 items-center justify-between gap-2 px-2">
					<Text size="caption" tone="secondary">
						Follow latest draft
					</Text>
					<Switch
						aria-label="Follow latest draft"
						checked={false}
						disabled
						size="sm"
					/>
				</div>
			</div>
			<Text size="caption2" tone="secondary" className="px-1">
				{sensitive
					? "Sensitive notes cannot be published."
					: "Publishing is not connected yet. Your note stays private."}
			</Text>
		</div>
	);
}
