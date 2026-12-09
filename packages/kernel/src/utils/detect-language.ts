/**
 * Guesses which language a snippet is written in, from the text alone, as
 * the names Prism knows ("markup" is HTML). Plain scoring: every telltale
 * pattern found adds to its language, and the best one wins when it clearly
 * beats the rest. Returns null when nothing stands out, so the block stays plain.
 */

type Rule = [language: string, pattern: RegExp, weight: number];

const RULES: Rule[] = [
	// Python
	["python", /^\s*def\s+\w+\s*\(.*\)\s*(->\s*[\w[\], .]+)?\s*:\s*$/m, 4],
	["python", /^\s*class\s+\w+(\(.*\))?\s*:\s*$/m, 4],
	["python", /^\s*(elif|except\b.*|else|try|finally)\s*:\s*$/m, 3],
	[
		"python",
		/^\s*(from\s+[\w.]+\s+import\s+|import\s+\w+(\s+as\s+\w+)?\s*$)/m,
		3,
	],
	["python", /\b(print|len|range|enumerate)\(/, 1],
	["python", /\b(self|None|True|False)\b/, 1],
	["python", /^\s*(if|for|while|with)\b[^{;]*:\s*$/m, 2],
	// Rust
	["rust", /^\s*(pub\s+)?(async\s+)?fn\s+\w+/m, 4],
	["rust", /\blet\s+(mut\s+)?\w+(\s*:\s*[\w<>&'[\], ]+)?\s*=/, 2],
	["rust", /\b(println|format|vec|panic|assert_eq)!/, 4],
	[
		"rust",
		/^\s*(use\s+[\w:]+|impl(\s*<.*>)?\s+\w+|struct\s+\w+|enum\s+\w+|mod\s+\w+)/m,
		3,
	],
	["rust", /->\s*(Self|Result|Option|\w+)\s*\{/, 2],
	["rust", /&(mut\s+)?(str|self|\w+)\b|::\w+\(/, 1],
	// TypeScript (adds to JavaScript, which it also scores)
	["typescript", /:\s*(string|number|boolean|void|unknown|any|never)\b/, 3],
	["typescript", /^\s*(interface|type|enum|declare|namespace)\s+\w+/m, 4],
	[
		"typescript",
		/<\s*[A-Z]\w*(\s*,\s*[A-Z]\w*)*\s*>\s*\(|\bas\s+(const|\w+)\b|\w+\?:\s*\w+/,
		2,
	],
	["typescript", /^\s*import\s+type\b|\bReadonly<|\bPromise<|\bRecord</m, 3],
	// JavaScript
	["javascript", /\b(const|let|var)\s+[\w{[]/, 2],
	["javascript", /=>/, 2],
	["javascript", /\bfunction\s*\*?\s*\w*\s*\(/, 3],
	[
		"javascript",
		/\b(console\.\w+|document\.\w+|window\.\w+|require\(|module\.exports)/,
		3,
	],
	[
		"javascript",
		/^\s*(import\s+.*\s+from\s+['"]|export\s+(default|const|function|class))/m,
		3,
	],
	["javascript", /===|!==|\bawait\b|\basync\b/, 1],
	// CSS
	["css", /^\s*[.#]?[\w-]+(\s*[>+~,]\s*[.#]?[\w-]+)*\s*\{\s*$/m, 2],
	["css", /^\s*[a-z-]+\s*:\s*[^;{}]+;\s*$/m, 2],
	["css", /@(media|import|keyframes|font-face)\b/, 4],
	// HTML
	["markup", /<!doctype\s+html|<html[\s>]/i, 6],
	[
		"markup",
		/<\/?(div|span|p|a|ul|li|h[1-6]|body|head|script|style|img|section|button|form|input|table)\b[^>]*>/i,
		3,
	],
	["markup", /<[a-z][\w-]*(\s+[\w:-]+=("[^"]*"|'[^']*'))*\s*\/?>/i, 1],
	// SQL
	["sql", /^\s*select\s+[\s\S]+?\s+from\s+\w+/im, 6],
	[
		"sql",
		/^\s*(insert\s+into|update\s+\w+\s+set|delete\s+from|create\s+(table|index|view)|alter\s+table|drop\s+table)\b/im,
		6,
	],
	["sql", /\b(where|group\s+by|order\s+by|inner\s+join|left\s+join)\b/i, 2],
	// C
	["c", /^\s*#include\s*[<"]/m, 6],
	["c", /\bint\s+main\s*\(/, 5],
	[
		"c",
		/\b(printf|scanf|malloc|free|sizeof)\s*\(|\b(char|int|float|double|void|size_t)\s+\**\w+\s*[;=([]/,
		2,
	],
];

/** Whole-snippet checks that beat scoring: a JSON document parses as one. */
function json(text: string) {
	const trimmed = text.trim();
	if (!/^[{[]/.test(trimmed) || !/[}\]]$/.test(trimmed)) return false;
	try {
		JSON.parse(trimmed);

		return true;
	} catch {
		return false;
	}
}

export function detectLanguage(code: string): string | null {
	const text = code.trim();
	if (text.length < 4) return null;
	if (json(text)) return "json";

	const score = new Map<string, number>();
	for (const [language, pattern, weight] of RULES) {
		if (pattern.test(text)) {
			score.set(language, (score.get(language) ?? 0) + weight);
		}
	}
	// TypeScript is JavaScript plus types: whatever JavaScript earned, it earned too.
	const typed = score.get("typescript") ?? 0;
	if (typed > 0) {
		score.set("typescript", typed + (score.get("javascript") ?? 0));
	}
	const ranked = [...score.entries()].sort((a, b) => b[1] - a[1]);
	const [best, second] = ranked;
	if (!best || best[1] < 3) return null;
	if (second && best[1] - second[1] < 2) return null;

	return best[0];
}
