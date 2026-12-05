import { PauseIcon } from "@passui/icons/pause";
import { PlayIcon } from "@passui/icons/play";
import { Button } from "@passui/react/button";
import { Card } from "@passui/react/card";
import { cn } from "@passui/react/cn";
import { Progress } from "@passui/react/progress";
import {
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useScale } from "@/lib/scale";

export type AudioPayload = { src: string; durationMs: number };

type SerializedAudioNode = Spread<AudioPayload, SerializedLexicalNode>;

export const INSERT_AUDIO_COMMAND: LexicalCommand<AudioPayload> = createCommand(
	"INSERT_AUDIO_COMMAND",
);

function clock(seconds: number) {
	const whole = Math.max(0, Math.round(seconds));

	return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Play and pause, a waveform to scrub, and the length. */
function AudioClip({ src, durationMs }: AudioPayload) {
	const scale = useScale("inline");
	const audio = useRef<HTMLAudioElement>(null);
	const [playing, setPlaying] = useState(false);
	const [position, setPosition] = useState(0);
	const duration = durationMs / 1000;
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

	const seek = (percent: number) => {
		const el = audio.current;
		if (!el || !duration) return;
		el.currentTime = (percent / 100) * duration;
		setPosition(el.currentTime);
	};

	return (
		<Card
			contentEditable={false}
			className="my-2 flex-row items-center gap-2.5 p-2!"
		>
			{/* biome-ignore lint/a11y/useMediaCaption: a recording of your own voice */}
			<audio ref={audio} src={src} preload="metadata" />
			<Button
				variant="accent"
				size={scale.icon}
				aria-label={playing ? "Pause recording" : "Play recording"}
				onClick={toggle}
				className={cn("rounded-full", scale.glyph)}
			>
				{playing ? <PauseIcon /> : <PlayIcon />}
			</Button>
			<Progress
				variant="wake"
				size="sm"
				label="Seek"
				value={duration ? (position / duration) * 100 : 0}
				onValueChange={seek}
				formatValue={() => `${clock(position)} / ${clock(duration)}`}
				className="min-w-0 flex-1"
			/>
		</Card>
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
