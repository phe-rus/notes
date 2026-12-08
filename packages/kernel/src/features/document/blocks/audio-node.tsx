import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { PauseIcon } from "@passui/icons/pause";
import { PlayIcon } from "@passui/icons/play";
import { SkipBackIcon } from "@passui/icons/skip-back";
import { SkipForwardIcon } from "@passui/icons/skip-forward";
import { Button } from "@passui/react/button";
import { Card } from "@passui/react/card";
import { Separator } from "@passui/react/separator";
import { Spinner } from "@passui/react/spinner";
import { Text } from "@passui/react/text";
import {
	$getNodeByKey,
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type LexicalNode,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useBlobUrl } from "../../../utils/blobs";
import { useTranscription } from "../transcription";

/** `blobId` names the file in the notebook; `src` is only for clips a note still carries itself. */
export type AudioPayload = {
	src: string;
	durationMs: number;
	blobId?: string;
	mime?: string;
};

type SerializedAudioNode = Spread<
	AudioPayload & { transcript?: string },
	SerializedLexicalNode
>;

export const INSERT_AUDIO_COMMAND: LexicalCommand<AudioPayload> = createCommand(
	"INSERT_AUDIO_COMMAND",
);

function clock(seconds: number) {
	const whole = Math.max(0, Math.round(seconds));

	return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** A voice note, as Apple Notes shows one: a play tile, its length, and its transcript to open. */
function AudioClip({
	nodeKey,
	src: inline,
	blobId = "",
	mime = "",
	durationMs,
	transcript,
}: AudioPayload & { nodeKey: NodeKey; transcript: string }) {
	const src = useBlobUrl(blobId, mime, inline);
	const [editor] = useLexicalComposerContext();
	const service = useTranscription();
	const audio = useRef<HTMLAudioElement>(null);
	const [playing, setPlaying] = useState(false);
	const [position, setPosition] = useState(0);
	const [status, setStatus] = useState<string | null>(null);
	const [open, setOpen] = useState(false);
	const [failed, setFailed] = useState<string | null>(null);
	const duration = durationMs / 1000;

	useEffect(() => {
		const el = audio.current;
		if (!el) return;
		const tick = () => setPosition(el.currentTime);
		const stop = () => setPlaying(false);
		el.addEventListener("timeupdate", tick);
		el.addEventListener("ended", stop);
		el.addEventListener("pause", stop);
		const broke = () => {
			setPlaying(false);
			setFailed("This recording can't be played.");
		};
		el.addEventListener("error", broke);

		return () => {
			el.removeEventListener("error", broke);
			el.removeEventListener("timeupdate", tick);
			el.removeEventListener("ended", stop);
			el.removeEventListener("pause", stop);
		};
	}, []);

	const toggle = () => {
		const el = audio.current;
		if (!el) return;
		if (el.paused) {
			setFailed(null);
			setPlaying(true);
			el.play().catch(() => {
				setPlaying(false);
				setFailed("This recording can't be played.");
			});
		} else el.pause();
	};

	const transcribe = async () => {
		if (!service) return;
		setFailed(null);
		setStatus("Preparing");
		try {
			const text = await service.transcribe(src, setStatus);
			editor.update(() => {
				const node = $getNodeByKey(nodeKey);
				if ($isAudioNode(node)) node.setTranscript(text);
			});
		} catch (cause) {
			setFailed(cause instanceof Error ? cause.message : String(cause));
		} finally {
			setStatus(null);
		}
	};

	const skip = (by: number) => {
		const el = audio.current;
		if (!el) return;
		el.currentTime = Math.min(duration, Math.max(0, el.currentTime + by));
		setPosition(el.currentTime);
	};

	return (
		<Card
			contentEditable={false}
			className="my-1 w-64 max-w-full select-none flex-col items-stretch gap-2 squircle rounded-xl border-0 bg-fill p-3! font-sans"
		>
			{/* biome-ignore lint/a11y/useMediaCaption: the transcript is the caption */}
			<audio ref={audio} src={src} preload="metadata" />
			<div className="flex items-center gap-2">
				<div className="flex min-w-0 flex-1 flex-col">
					<Text as="span" size="footnote" weight="semibold">
						Voice note
					</Text>
					<Text
						as="span"
						size="caption"
						tone="secondary"
						className="tabular-nums"
					>
						{clock(position)} / {clock(duration)}
					</Text>
				</div>
				<Button
					variant="ghost"
					size="icon-xs"
					aria-label="Back 15 seconds"
					onClick={() => skip(-15)}
					className="rounded-full [&_svg:not([class*='size-'])]:size-4 [&_svg]:stroke-2"
				>
					<SkipBackIcon />
				</Button>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label={playing ? "Pause recording" : "Play recording"}
					onClick={toggle}
					className="rounded-full [&_svg:not([class*='size-'])]:size-5 [&_svg]:stroke-2"
				>
					{playing ? <PauseIcon /> : <PlayIcon />}
				</Button>
				<Button
					variant="ghost"
					size="icon-xs"
					aria-label="Forward 15 seconds"
					onClick={() => skip(15)}
					className="rounded-full [&_svg:not([class*='size-'])]:size-4 [&_svg]:stroke-2"
				>
					<SkipForwardIcon />
				</Button>
			</div>
			{failed && (
				<Text as="span" size="caption" tone="danger" role="alert">
					{failed}
				</Text>
			)}
			{(transcript || service) && <Separator />}
			{transcript ? (
				<button
					type="button"
					onClick={() => setOpen((v) => !v)}
					aria-expanded={open}
					className="flex flex-col gap-0.5 text-start"
				>
					<Text as="span" size="caption" weight="semibold" tone="secondary">
						{open ? "Transcript" : "Preview"}
					</Text>
					<Text as="span" size="caption" className={open ? "" : "line-clamp-3"}>
						{transcript}
					</Text>
				</button>
			) : (
				service && (
					<div className="flex flex-col items-start">
						<Button
							variant="ghost"
							size="xs"
							disabled={status !== null}
							onClick={() => void transcribe()}
							className="-ms-1.5 text-label-secondary"
						>
							{status !== null && <Spinner className="size-3.5" />}
							{status ?? "Transcribe on this device"}
						</Button>
					</div>
				)
			)}
		</Card>
	);
}

/** A recording standing in the text on its own line, with its transcript once it has one. */
export class AudioNode extends DecoratorNode<ReactNode> {
	__src: string;
	__durationMs: number;
	__transcript: string;
	__blobId: string;
	__mime: string;

	static getType() {
		return "audio";
	}

	static clone(node: AudioNode) {
		return new AudioNode(
			node.__src,
			node.__durationMs,
			node.__transcript,
			node.__blobId,
			node.__mime,
			node.__key,
		);
	}

	static importJSON(json: SerializedAudioNode) {
		return new AudioNode(
			json.src ?? "",
			json.durationMs,
			json.transcript ?? "",
			json.blobId ?? "",
			json.mime ?? "",
		);
	}

	constructor(
		src: string,
		durationMs: number,
		transcript = "",
		blobId = "",
		mime = "",
		key?: NodeKey,
	) {
		super(key);
		this.__src = src;
		this.__durationMs = durationMs;
		this.__transcript = transcript;
		this.__blobId = blobId;
		this.__mime = mime;
	}

	exportJSON(): SerializedAudioNode {
		return {
			type: "audio",
			version: 1,
			src: this.__src,
			durationMs: this.__durationMs,
			transcript: this.__transcript,
			blobId: this.__blobId,
			mime: this.__mime,
		};
	}

	createDOM() {
		return document.createElement("div");
	}

	updateDOM() {
		return false;
	}

	isInline() {
		return false;
	}

	getTextContent() {
		return this.__transcript;
	}

	setTranscript(transcript: string) {
		const writable = this.getWritable();
		writable.__transcript = transcript;

		return writable;
	}

	decorate() {
		return (
			<AudioClip
				nodeKey={this.getKey()}
				src={this.__src}
				blobId={this.__blobId}
				mime={this.__mime}
				durationMs={this.__durationMs}
				transcript={this.__transcript}
			/>
		);
	}
}

export function $isAudioNode(
	node: LexicalNode | null | undefined,
): node is AudioNode {
	return node instanceof AudioNode;
}
