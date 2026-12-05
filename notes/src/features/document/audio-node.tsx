import { PauseIcon } from "@passui/icons/pause";
import { PlayIcon } from "@passui/icons/play";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import {
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import { type ReactNode, useEffect, useRef, useState } from "react";

export type AudioPayload = { src: string; durationMs: number };

type SerializedAudioNode = Spread<AudioPayload, SerializedLexicalNode>;

export const INSERT_AUDIO_COMMAND: LexicalCommand<AudioPayload> = createCommand(
	"INSERT_AUDIO_COMMAND",
);

const BARS = 40;

/** The same bars for the same recording on every device, so nothing is analysed or stored. */
function waveform(seed: string) {
	let h = 2166136261;
	for (let i = 0; i < Math.min(seed.length, 256); i++) {
		h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
	}

	return Array.from({ length: BARS }, (_, i) => {
		h = Math.imul(h ^ (h >>> 13), 1274126177) + i;

		return 0.25 + ((h >>> 0) % 1000) / 1333;
	});
}

function clock(seconds: number) {
	const whole = Math.max(0, Math.round(seconds));

	return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Play and pause, a waveform to scrub, and the length. */
function AudioClip({ src, durationMs }: AudioPayload) {
	const audio = useRef<HTMLAudioElement>(null);
	const [playing, setPlaying] = useState(false);
	const [position, setPosition] = useState(0);
	const duration = durationMs / 1000;
	const progress = duration ? position / duration : 0;
	const bars = waveform(src);

	useEffect(() => {
		const el = audio.current;
		if (!el) return;
		const tick = () => setPosition(el.currentTime);
		const stop = () => setPlaying(false);
		el.addEventListener("timeupdate", tick);
		el.addEventListener("ended", stop);
		el.addEventListener("pause", stop);

		return () => {
			el.removeEventListener("timeupdate", tick);
			el.removeEventListener("ended", stop);
			el.removeEventListener("pause", stop);
		};
	}, []);

	const toggle = () => {
		const el = audio.current;
		if (!el) return;
		if (el.paused) {
			void el.play();
			setPlaying(true);
		} else el.pause();
	};

	const seek = (event: React.MouseEvent<HTMLButtonElement>) => {
		const el = audio.current;
		if (!el || !duration) return;
		const box = event.currentTarget.getBoundingClientRect();
		el.currentTime = ((event.clientX - box.left) / box.width) * duration;
	};

	return (
		<div
			contentEditable={false}
			className="my-2 flex items-center font-sans gap-2.5 rounded-xl bg-fill px-2.5 py-2"
		>
			{/* biome-ignore lint/a11y/useMediaCaption: a recording of your own voice */}
			<audio ref={audio} src={src} preload="metadata" />
			<button
				type="button"
				aria-label={playing ? "Pause recording" : "Play recording"}
				onClick={toggle}
				className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-on-accent"
			>
				{playing ? (
					<PauseIcon className="size-4" />
				) : (
					<PlayIcon className="size-4" />
				)}
			</button>
			<button
				type="button"
				aria-label="Seek"
				onClick={seek}
				className="flex h-6 min-w-0 flex-1 items-center gap-0.5"
			>
				{bars.map((height, index) => (
					<span
						// biome-ignore lint/suspicious/noArrayIndexKey: fixed bars, never reordered
						key={index}
						style={{ height: `${Math.round(height * 100)}%` }}
						className={cn(
							"w-full rounded-full",
							index / BARS < progress ? "bg-accent" : "bg-label-tertiary/40",
						)}
					/>
				))}
			</button>
			<Text as="span" size="caption" tone="secondary" className="tabular-nums">
				{clock(position)} / {clock(duration)}
			</Text>
		</div>
	);
}

/** A recording standing in the text on its own line. */
export class AudioNode extends DecoratorNode<ReactNode> {
	__src: string;
	__durationMs: number;

	static getType() {
		return "audio";
	}

	static clone(node: AudioNode) {
		return new AudioNode(node.__src, node.__durationMs, node.__key);
	}

	static importJSON(json: SerializedAudioNode) {
		return new AudioNode(json.src, json.durationMs);
	}

	constructor(src: string, durationMs: number, key?: NodeKey) {
		super(key);
		this.__src = src;
		this.__durationMs = durationMs;
	}

	exportJSON(): SerializedAudioNode {
		return {
			type: "audio",
			version: 1,
			src: this.__src,
			durationMs: this.__durationMs,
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

	decorate() {
		return <AudioClip src={this.__src} durationMs={this.__durationMs} />;
	}
}
