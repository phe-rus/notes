/** Plain arithmetic for the "2 + 2 =" helper in note text: numbers, + - * / ^ %, brackets. No names, no calls. */

type Parser = { text: string; at: number; pct: boolean };

function skip(p: Parser) {
	while (p.text[p.at] === " ") p.at++;
}

function number(p: Parser): number {
	skip(p);
	const start = p.at;
	while (/[\d.]/.test(p.text[p.at] ?? "")) p.at++;
	const value = Number(p.text.slice(start, p.at));
	if (p.at === start || Number.isNaN(value)) throw new Error("number");
	return value;
}

function atom(p: Parser): number {
	p.pct = false;
	skip(p);
	const c = p.text[p.at];
	if (c === "-" || c === "+") {
		p.at++;
		const v = power(p);
		return c === "-" ? -v : v;
	}
	let value: number;
	if (c === "(") {
		p.at++;
		value = sum(p);
		skip(p);
		if (p.text[p.at] !== ")") throw new Error("bracket");
		p.at++;
	} else value = number(p);
	skip(p);
	while (p.text[p.at] === "%") {
		p.at++;
		p.pct = true;
		value /= 100;
		skip(p);
	}
	return value;
}

function power(p: Parser): number {
	const base = atom(p);
	skip(p);
	if (p.text[p.at] === "^") {
		p.at++;
		return base ** power(p);
	}
	return base;
}

function product(p: Parser): number {
	let value = power(p);
	for (;;) {
		skip(p);
		const op = p.text[p.at];
		if (op !== "*" && op !== "/") return value;
		p.at++;
		const right = power(p);
		value = op === "*" ? value * right : value / right;
	}
}

function sum(p: Parser): number {
	let value = product(p);
	for (;;) {
		skip(p);
		const op = p.text[p.at];
		if (op !== "+" && op !== "-") return value;
		p.at++;
		let right = product(p);
		// "100 - 15%" takes 15% of the 100, as people mean it.
		if (p.pct) right *= value;
		value = op === "+" ? value + right : value - right;
	}
}

/** The value of a plain arithmetic expression, or null when it is not one. */
export function evaluate(expression: string): number | null {
	const p: Parser = {
		text: expression.replace(/[×x]/g, "*").replace(/÷/g, "/"),
		at: 0,
		pct: false,
	};
	try {
		const value = sum(p);
		skip(p);
		return p.at === p.text.length && Number.isFinite(value) ? value : null;
	} catch {
		return null;
	}
}

/** The calculation a line ends in when it ends with "=", with its result. */
export function trailingCalculation(
	line: string,
): { expression: string; result: string } | null {
	if (!/=\s*$/.test(line)) return null;
	const body = line
		.replace(/=\s*$/, "")
		.replace(/(\d|\))\s*x\s*(?=[\d(])/g, "$1*");
	const run = body.match(/[\d\s.+\-*/×÷^()%]+$/)?.[0] ?? "";
	// Try the longest tail first, so "Total 12 * 4" calculates 12 * 4.
	for (let from = 0; from < run.length; from++) {
		const candidate = run.slice(from).trim();
		if (!/\d/.test(candidate) || !/[+\-*/×÷^%]/.test(candidate.slice(1)))
			continue;
		const value = evaluate(candidate);
		if (value === null) continue;
		const result = String(Number.parseFloat(value.toPrecision(12)));
		return { expression: candidate, result };
	}
	return null;
}
