// bun tools/live-window/keys.ts "text to type" [--keys Tab,Enter,ArrowDown,...]
// Sends real key presses to the ONE live window (W3C actions), so typing behaves like a person's.
// Plain characters are typed as given; named keys come after --keys, comma separated, and are pressed in order.
import { readFileSync } from "node:fs";

const LIVE = process.env.LIVE ?? "/tmp/notables-live";
const id = readFileSync(`${LIVE}/session.id`, "utf8").trim();
const base = `http://127.0.0.1:4444/session/${id}`;
const NAMED: Record<string, string> = {
	Enter: "", Tab: "", Escape: "", Backspace: "", Delete: "",
	ArrowLeft: "", ArrowUp: "", ArrowRight: "", ArrowDown: "",
	Shift: "", Control: "", Home: "",
};
const args = process.argv.slice(2);
const at = args.indexOf("--keys");
const text = at === -1 ? (args[0] ?? "") : (at === 0 ? "" : args[0]);
const named = at === -1 ? [] : (args[at + 1] ?? "").split(",").filter(Boolean);
const chars = [...text, ...named.map((n) => NAMED[n] ?? n)];
const actions = chars.flatMap((ch) => [{ type: "keyDown", value: ch }, { type: "keyUp", value: ch }]);
await fetch(`${base}/actions`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ actions: [{ type: "key", id: "keyboard", actions }] }) });
