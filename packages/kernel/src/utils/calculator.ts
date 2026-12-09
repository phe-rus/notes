/**
 * The calculator behind the "=" helper in note text. It reads the lines above the
 * current one, so a note can hold a small budget: rates ("1 USD = 3,700 UGX"),
 * named amounts ("rent = UGX 900,000"), totals, loans and debts. Plain parsing only:
 * nothing in a note is ever run as code.
 */

type Value = { n: number; cur?: string };
export type Calculation = { text: string } | { hint: string };

const KNOWN = [
	"USD",
	"EUR",
	"GBP",
	"UGX",
	"KES",
	"TZS",
	"RWF",
	"NGN",
	"ZAR",
	"GHS",
	"INR",
	"CNY",
	"JPY",
	"CAD",
	"AUD",
	"CHF",
	"AED",
];
/** Codes people type in any case; the rest must be capitals so words are never read as money. */
const ANY_CASE = new Set(["USD", "UGX", "EUR", "GBP", "KES"]);
const WHOLE = new Set(["UGX", "JPY", "RWF", "TZS"]);
const SYMBOLS: Record<string, string> = { $: "USD", "€": "EUR", "£": "GBP" };

const VAR = 0xe000;
const CUR = 0xe100;
const FUNC = 0xe300;
const FUNCS = ["sqrt", "round", "abs"];

class RateError extends Error {
	constructor(
		readonly from: string,
		readonly to: string,
	) {
		super("rate");
	}
}

type Loan = {
	principal: string;
	rate: string;
	length: string;
	unit: string | undefined;
};

type Context = {
	/** Loan terms written on a line above, for a bare "monthly payment =" line. */
	loan?: Loan;
	/** VAT in percent: "VAT 18%" on a line above, else 18. */
	vat?: number;
	vars: Array<{ name: string; value: Value }>;
	rates: Map<string, number>;
	codes: string[];
};

const ch = (base: number, i: number) => String.fromCharCode(base + i);
const code = (c: string | undefined) => (c ? c.charCodeAt(0) : 0);
const isVar = (c: string | undefined) =>
	code(c) >= VAR && code(c) < VAR + 0x100;
const isCur = (c: string | undefined) =>
	code(c) >= CUR && code(c) < CUR + 0x100;

// ── money ───────────────────────────────────────────────────────────────

function factor(ctx: Context, from: string, to: string): number {
	if (from === to) return 1;
	const direct = ctx.rates.get(`${from}>${to}`);
	if (direct) return direct;
	const a = ctx.rates.get(`${from}>USD`);
	const b = ctx.rates.get(`USD>${to}`);
	if (a && b) return a * b;
	throw new RateError(from, to);
}

function convert(ctx: Context, v: Value, to: string): Value {
	if (!v.cur) return { n: v.n, cur: to };
	return { n: v.n * factor(ctx, v.cur, to), cur: to };
}

function add(ctx: Context, a: Value, b: Value, sign: 1 | -1): Value {
	const cur = a.cur ?? b.cur;
	const right = b.cur && cur && b.cur !== cur ? convert(ctx, b, cur) : b;
	return { n: a.n + sign * right.n, cur };
}

function show(v: Value): string {
	const sign = v.n < 0 ? "-" : "";
	const n = Math.abs(v.n);
	if (v.cur) {
		const digits = WHOLE.has(v.cur) ? 0 : 2;
		return `${sign}${v.cur} ${n.toLocaleString("en-US", {
			minimumFractionDigits: digits,
			maximumFractionDigits: digits,
		})}`;
	}
	const plain = Number.parseFloat(n.toPrecision(12));
	return `${sign}${plain.toLocaleString("en-US", { maximumFractionDigits: 10 })}`;
}

// ── reading the text ────────────────────────────────────────────────────

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function curIndex(ctx: Context, c: string): number {
	let i = ctx.codes.indexOf(c);
	if (i < 0) i = ctx.codes.push(c) - 1;
	return i;
}

/** Turns names, money words and shorthand into single marker characters the parser reads. */
function normalize(text: string, ctx: Context): string {
	let s = text;
	const names = [...ctx.vars]
		.map((v, i) => ({ ...v, i }))
		.sort((a, b) => b.name.length - a.name.length);
	for (const { name, i } of names) {
		const pattern = escapeRegex(name).replace(/ /g, "\\s+");
		s = s.replace(
			new RegExp(`(?<![A-Za-z])${pattern}(?![A-Za-z])`, "gi"),
			ch(VAR, i),
		);
	}
	const word = [...KNOWN, ...ctx.codes].join("|");
	s = s.replace(new RegExp(`[$€£]|\\b(?:${word})\\b`, "gi"), (m) => {
		const c = SYMBOLS[m] ?? m.toUpperCase();
		if (!SYMBOLS[m] && m !== c && !ANY_CASE.has(c)) return m;
		return ch(CUR, curIndex(ctx, c));
	});
	for (let again = 0; again < 4; again++)
		s = s.replace(/(\d),(?=\d{3}(?!\d))/g, "$1");
	s = s.replace(/(\d+(?:\.\d+)?)\s*(?:k|K)\b/g, "($1*1000)");
	s = s.replace(/(\d+(?:\.\d+)?)\s*(?:million|mn|M)\b/g, "($1*1000000)");
	s = s.replace(/(\d+(?:\.\d+)?)\s*(?:billion|bn|B)\b/g, "($1*1000000000)");
	s = s.replace(/(\d+(?:\.\d+)?)\s*%\s*of\b/gi, "$1%*");
	s = s.replace(
		/([\d\uE000-\uE0FF)])\s*[x×]\s*(?=[\d\uE000-\uE1FF(.])/gi,
		"$1*",
	);
	FUNCS.forEach((f, i) => {
		s = s.replace(new RegExp(`\\b${f}\\s*\\(`, "gi"), `${ch(FUNC, i)}(`);
	});
	return s;
}

/** The last step before parsing: drop time words and read "3x4" as times. */
function tidy(s: string): string {
	return s
		.replace(/(\d)\s*(?:months?|mos?|years?|yrs?|weeks?|days?)\b/gi, "$1")
		.replace(/([\d-)])\s*[x×]\s*(?=[\d-(.])/gi, "$1*")
		.replace(/÷/g, "/");
}

// ── parsing ─────────────────────────────────────────────────────────────

type Parser = { s: string; at: number; pct: boolean; ctx: Context };

const peek = (p: Parser) => {
	while (p.s[p.at] === " " || p.s[p.at] === "\t" || p.s[p.at] === " ") p.at++;
	return p.s[p.at];
};

function atom(p: Parser): Value {
	p.pct = false;
	const c = peek(p);
	if (c === "-" || c === "+") {
		p.at++;
		const v = power(p);
		return c === "-" ? { n: -v.n, cur: v.cur } : v;
	}
	let value: Value;
	if (isCur(c)) {
		p.at++;
		const inner = atom(p);
		value = { n: inner.n, cur: p.ctx.codes[code(c) - CUR] };
	} else if (code(c) >= FUNC && code(c) < FUNC + FUNCS.length) {
		p.at++;
		if (peek(p) !== "(") throw new Error("function");
		p.at++;
		const inner = sum(p);
		if (peek(p) !== ")") throw new Error("bracket");
		p.at++;
		const f = FUNCS[code(c) - FUNC];
		const n =
			f === "sqrt"
				? Math.sqrt(inner.n)
				: f === "round"
					? Math.round(inner.n)
					: Math.abs(inner.n);
		value = { n, cur: inner.cur };
	} else if (c === "(") {
		p.at++;
		value = sum(p);
		if (peek(p) !== ")") throw new Error("bracket");
		p.at++;
	} else if (isVar(c)) {
		p.at++;
		value = { ...p.ctx.vars[code(c) - VAR].value };
	} else {
		const start = p.at;
		while (/[\d.]/.test(p.s[p.at] ?? "")) p.at++;
		const n = Number(p.s.slice(start, p.at));
		if (p.at === start || Number.isNaN(n)) throw new Error("number");
		value = { n };
	}
	if (isCur(peek(p)) && value.cur === undefined) {
		value = { n: value.n, cur: p.ctx.codes[code(p.s[p.at]) - CUR] };
		p.at++;
	}
	let percent = false;
	while (peek(p) === "%") {
		p.at++;
		percent = true;
		value = { n: value.n / 100, cur: value.cur };
	}
	p.pct = percent;
	return value;
}

function power(p: Parser): Value {
	const base = atom(p);
	if (peek(p) === "^") {
		p.at++;
		const exp = power(p);
		if (base.cur || exp.cur) throw new Error("money power");
		return { n: base.n ** exp.n };
	}
	return base;
}

function product(p: Parser): Value {
	let value = power(p);
	for (;;) {
		const op = peek(p);
		if (op !== "*" && op !== "/") return value;
		p.at++;
		let right = power(p);
		if (op === "*") {
			if (value.cur && right.cur) throw new Error("money times money");
			value = { n: value.n * right.n, cur: value.cur ?? right.cur };
		} else if (value.cur && right.cur) {
			if (value.cur !== right.cur) right = convert(p.ctx, right, value.cur);
			value = { n: value.n / right.n };
		} else value = { n: value.n / right.n, cur: value.cur };
	}
}

function sum(p: Parser): Value {
	let value = product(p);
	for (;;) {
		const op = peek(p);
		if (op !== "+" && op !== "-") return value;
		p.at++;
		let right = product(p);
		// "100 - 15%" takes 15% of the 100, as people mean it.
		if (p.pct) right = { n: right.n * value.n, cur: value.cur };
		value = add(p.ctx, value, right, op === "+" ? 1 : -1);
	}
}

function parse(s: string, ctx: Context): Value | null {
	const p: Parser = { s, at: 0, pct: false, ctx };
	try {
		const v = sum(p);
		peek(p);
		return p.at === s.length && Number.isFinite(v.n) ? v : null;
	} catch (e) {
		if (e instanceof RateError) throw e;
		return null;
	}
}

// ── a line ──────────────────────────────────────────────────────────────

const RATE =
	/^\s*(?:rate[:\s]+)?(\d[\d,]*(?:\.\d+)?)\s*([A-Za-z]{3}|[$€£])\s*=\s*(\d[\d,]*(?:\.\d+)?)\s*([A-Za-z]{3}|[$€£])\s*$/;

function readRate(line: string, ctx: Context): boolean {
	const m = line.match(RATE);
	if (!m) return false;
	const a = SYMBOLS[m[2]] ?? m[2].toUpperCase();
	const b = SYMBOLS[m[4]] ?? m[4].toUpperCase();
	const known = (c: string) =>
		KNOWN.includes(c) || /^[A-Z]{3}$/.test(m[2] + m[4]);
	if (a === b || !known(a) || !known(b)) return false;
	const x = Number(m[1].replace(/,/g, ""));
	const y = Number(m[3].replace(/,/g, ""));
	if (!x || !y) return false;
	ctx.rates.set(`${a}>${b}`, y / x);
	ctx.rates.set(`${b}>${a}`, x / y);
	for (const c of [a, b]) curIndex(ctx, c);
	return true;
}

const A = "([\\uE000-\\uE1FF\\d.\\s+\\-*/()]+?)";
const PER_YEAR = "(?:a year|per year|yearly|annual|apr|pa)?";
const UNIT = "(months?|years?|yrs?|mos?)?";
const PAYMENT = new RegExp(
	`(?:payments?|repayments?|installments?)\\s+(?:of|on|for)\\s+${A}\\s+at\\s+${A}\\s*%\\s*${PER_YEAR}\\s*(?:for|over)\\s+${A}\\s*${UNIT}\\s*$`,
	"i",
);
const INTEREST = new RegExp(
	`interest\\s+(?:on|of)\\s+${A}\\s+at\\s+${A}\\s*%\\s*${PER_YEAR}\\s*(?:for|over)\\s+${A}\\s*${UNIT}\\s*$`,
	"i",
);
/** "Principal 80,000,000 at 18% a year for 24 months": terms a later line can ask about. */
const TERMS = new RegExp(
	`(?:principal|loan|borrow(?:ed|ing)?|mortgage|amount|debt)\\s*(?:of|is|:)?\\s*${A}\\s+at\\s+${A}\\s*%\\s*${PER_YEAR}\\s*(?:for|over)\\s+${A}\\s*${UNIT}\\s*\\.?\\s*$`,
	"i",
);
const ASK_PAYMENT =
	/^(?:monthly\s+|my\s+)?(?:payments?|repayments?|installments?)(?:\s+per\s+month|\s+a\s+month)?$/i;
const ASK_INTEREST =
	/^(?:total\s+)?interest(?:\s+(?:over|for)\s+(?:the\s+)?(?:term|loan|life))?$/i;
const ASK_TOTAL = /^total\s+(?:repaid|repayment|paid|cost|to\s+repay)$/i;

const PAYOFF = new RegExp(
	`(?:(?:payoff|pay off|clear|time to pay|months to pay)\\s+(?:of\\s+)?)?${A}\\s+(?:paying|with)\\s+${A}\\s*(?:monthly|a month|per month|/month|/mo)?\\s+(?:at|with)\\s+${A}\\s*%\\s*${PER_YEAR}\\s*$`,
	"i",
);

function sub(s: string, ctx: Context): Value {
	const v = parse(tidy(s).trim(), ctx);
	if (!v) throw new Error("sub");
	return v;
}

function months(count: Value, unit: string | undefined): number {
	return /^y/i.test(unit ?? "") ? count.n * 12 : count.n;
}

/** Money to the cent. */
const cents = (n: number) => Math.round(n * 100) / 100;

function finance(body: string, ctx: Context): Calculation | null {
	const loan = ctx.loan;
	if (loan) {
		const ask = body.trim();
		const wantsPay = ASK_PAYMENT.test(ask);
		const wantsInterest = ASK_INTEREST.test(ask);
		const wantsTotal = ASK_TOTAL.test(ask);
		if (wantsPay || wantsInterest || wantsTotal) {
			const principal = sub(loan.principal, ctx);
			const rate = sub(loan.rate, ctx).n / 1200;
			const n = months(sub(loan.length, ctx), loan.unit);
			if (!(n > 0) || principal.n <= 0) return null;
			const pay = rate
				? (principal.n * rate) / (1 - (1 + rate) ** -n)
				: principal.n / n;
			const out = wantsPay ? pay : wantsTotal ? pay * n : pay * n - principal.n;
			return { text: show({ n: cents(out), cur: principal.cur }) };
		}
	}
	let m = body.match(PAYMENT);
	if (m) {
		const principal = sub(m[1], ctx);
		const rate = sub(m[2], ctx).n / 1200;
		const n = months(sub(m[3], ctx), m[4]);
		if (!(n > 0) || principal.n <= 0) return null;
		const pay = rate
			? (principal.n * rate) / (1 - (1 + rate) ** -n)
			: principal.n / n;
		return { text: show({ n: cents(pay), cur: principal.cur }) };
	}
	m = body.match(INTEREST);
	if (m) {
		const principal = sub(m[1], ctx);
		const rate = sub(m[2], ctx).n / 100;
		const years =
			months(sub(m[3], ctx), m[4]) / (/^y/i.test(m[4] ?? "") ? 12 : 1);
		const span = /^y/i.test(m[4] ?? "") ? years : years / 12;
		return {
			text: show({ n: cents(principal.n * rate * span), cur: principal.cur }),
		};
	}
	m = body.match(PAYOFF);
	if (m) {
		const debt = sub(m[1], ctx);
		let pay = sub(m[2], ctx);
		if (debt.cur && pay.cur && debt.cur !== pay.cur)
			pay = convert(ctx, pay, debt.cur);
		const rate = sub(m[3], ctx).n / 1200;
		if (!(pay.n > 0)) return null;
		if (pay.n <= debt.n * rate) return { hint: "That payment never clears it" };
		const n = rate
			? -Math.log(1 - (debt.n * rate) / pay.n) / Math.log(1 + rate)
			: debt.n / pay.n;
		const whole = Math.ceil(n - 1e-9);
		return { text: `${whole} ${whole === 1 ? "month" : "months"}` };
	}
	return null;
}

function rateHint(e: RateError): string {
	const [a, b] =
		WHOLE.has(e.from) && !WHOLE.has(e.to) ? [e.to, e.from] : [e.from, e.to];
	return `Add a rate, like 1 ${a} = 3,700 ${b}`;
}

// ── shop and ledger helpers ─────────────────────────────────────────────

const VAT_LINE = /^\s*vat(?:\s+rate)?\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%/i;
const MOVES =
	/^\s*(.+?)\s+(owes|owe|borrowed|took|paid back|repaid|paid|pays)\s+(.+?)\s*$/i;
const PAYS = /^(?:paid back|repaid|paid|pays)$/i;

const pct = (n: number) => `${Number(n.toFixed(1))}%`;

/** An amount typed as people write it ("UGX 45,000", "5k"), or null. */
function amountOf(text: string, ctx: Context): Value | null {
	try {
		return (
			plainAmount(text.replace(/,(?=\d{3})/g, ""), ctx) ??
			plainAmount(text, ctx)
		);
	} catch {
		return null;
	}
}

/** What each person owes from lines such as "Mama Sarah owes 45,000" and "Mama Sarah paid 20,000". */
function ledger(above: string[], ctx: Context) {
	const owed = new Map<string, { name: string; value: Value }>();
	for (const line of above) {
		const m = line.match(MOVES);
		if (!m || /[=:\d]/.test(m[1])) continue;
		const amount = amountOf(m[3], ctx);
		if (!amount) continue;
		const key = m[1].trim().toLowerCase();
		const before = owed.get(key);
		const value = before
			? add(ctx, before.value, amount, PAYS.test(m[2]) ? -1 : 1)
			: { n: PAYS.test(m[2]) ? -amount.n : amount.n, cur: amount.cur };
		owed.set(key, { name: m[1].trim(), value });
	}

	return owed;
}

/** VAT, margin and per-person balances; null when the line is none of them. */
function helpers(
	body: string,
	ctx: Context,
	above: string[],
): Calculation | null {
	const vat = (ctx.vat ?? 18) / 100;

	// "vat on 500,000" is the tax alone.
	let m = body.match(/^vat\s+(?:on|of)\s+(.+)$/i);
	if (m) {
		const base = amountOf(m[1], ctx);
		return base ? { text: show({ n: base.n * vat, cur: base.cur }) } : null;
	}
	// "500,000 + vat" is the price with the tax added.
	m = body.match(/^(.+?)\s*(?:\+|plus|with)\s*vat$/i);
	if (m) {
		const base = amountOf(m[1], ctx);
		return base
			? { text: show({ n: base.n * (1 + vat), cur: base.cur }) }
			: null;
	}
	// "590,000 incl vat" splits a price that already has the tax in it.
	m = body.match(/^(.+?)\s+(?:incl\.?|including|inc)\s+vat$/i);
	if (m) {
		const gross = amountOf(m[1], ctx);
		if (!gross) return null;
		const net = gross.n / (1 + vat);
		return {
			text: `${show({ n: net, cur: gross.cur })} + ${show({ n: gross.n - net, cur: gross.cur })} VAT`,
		};
	}
	// "margin cost 800 price 1000" (or "price 1000 cost 800").
	m =
		body.match(
			/^(?:margin|profit)\s+(?:on\s+)?cost\s+(.+?)\s+(?:price|sell(?:ing)?)\s+(.+)$/i,
		) ??
		body.match(
			/^(?:margin|profit)\s+(?:on\s+)?(?:price|sell(?:ing)?)\s+(.+?)\s+cost\s+(.+)$/i,
		);
	if (m) {
		const [one, two] = [amountOf(m[1], ctx), amountOf(m[2], ctx)];
		if (!one || !two) return null;
		const reversed = /^(?:margin|profit)\s+(?:on\s+)?(?:price|sell)/i.test(
			body,
		);
		const cost = reversed ? two : one;
		const price = reversed ? one : two;
		if (cost.n <= 0 || price.n <= 0) return null;
		const profit = price.n - cost.n;

		return {
			text: `${pct((profit / price.n) * 100)} margin, ${pct((profit / cost.n) * 100)} markup, profit ${show({ n: profit, cur: price.cur ?? cost.cur })}`,
		};
	}
	// "price at 25% margin on 800" finds the selling price.
	m = body.match(
		/^(?:price|sell)\s+(?:at\s+)?(\d+(?:\.\d+)?)\s*%\s*(margin|markup)\s+(?:on\s+)?(.+)$/i,
	);
	if (m) {
		const cost = amountOf(m[3], ctx);
		const rate = Number(m[1]) / 100;
		if (!cost || (m[2].toLowerCase() === "margin" && rate >= 1)) return null;
		const price =
			m[2].toLowerCase() === "margin"
				? cost.n / (1 - rate)
				: cost.n * (1 + rate);

		return { text: show({ n: Math.round(price * 100) / 100, cur: cost.cur }) };
	}
	// "Mama Sarah owes =", "balance Mama Sarah =", "who owes =".
	if (/^(?:who owes|debts|debtors)$/i.test(body)) {
		const all = [...ledger(above, ctx).values()].filter((p) => p.value.n !== 0);
		return all.length
			? { text: all.map((p) => `${p.name} ${show(p.value)}`).join(", ") }
			: { hint: "Nobody owes anything above" };
	}
	m =
		body.match(/^(?:balance|owing)\s+(?:of\s+|for\s+|from\s+)?(.+)$/i) ??
		body.match(/^(?:owed by|owing from)\s+(.+)$/i) ??
		body.match(/^(.+?)\s+(?:balance|owes|still owes|owing)$/i);
	if (m && !/\d/.test(m[1])) {
		const person = ledger(above, ctx).get(m[1].trim().toLowerCase());
		if (!person) return { hint: `No debts for ${m[1].trim()} above` };

		return { text: show(person.value) };
	}

	return null;
}

/** Everything a line can be asked: finance, a running total, or the tail "12 * 4". */
function evaluateLine(
	text: string,
	ctx: Context,
	above: string[],
): Calculation | null {
	let into: string | null = null;
	let body = text.trim();
	const to = body.match(/\s+(?:in|to|into)\s+([A-Za-z]{3}|[$€£])\s*$/i);
	if (to) {
		const c = SYMBOLS[to[1]] ?? to[1].toUpperCase();
		if (KNOWN.includes(c) || ctx.codes.includes(c)) {
			into = c;
			body = body.slice(0, to.index).trim();
		}
	}
	if (!into) {
		const helped = helpers(body, ctx, above);
		if (helped) return helped;
	}
	const s = normalize(body, ctx);
	let rate: RateError | null = null;
	const result = (v: Value): Calculation => {
		const out = into ? convert(ctx, v, into) : v;
		return { text: show(out) };
	};
	try {
		if (!into) {
			const f = finance(s, ctx);
			if (f) return f;
		}
		if (/(?:^|\s)(?:sum|total)\s*$/i.test(s)) {
			const total = totalAbove(above, ctx);
			if (total) return result(total);
		}
		const run = s.match(/[\d\s.+\-*/×÷^()%--]+$/)?.[0] ?? "";
		for (let from = 0; from < run.length; from++) {
			const candidate = tidy(run.slice(from)).trim();
			const lone = candidate.length === 1 && isVar(candidate);
			const works = /\d/.test(candidate) || candidate.split("").some(isVar);
			const amount = into !== null && candidate.split("").some(isCur);
			if (
				!works ||
				(!lone &&
					!amount &&
					!/[+\-*/^]|%(?=\s*[\d\uE000-\uE1FF(])/.test(candidate.slice(1)))
			)
				continue;
			try {
				const v = parse(candidate, ctx);
				if (v) return result(v);
			} catch (e) {
				if (!(e instanceof RateError)) throw e;
				rate = e;
				break;
			}
		}
	} catch (e) {
		if (e instanceof RateError) rate = e;
		else return null;
	}
	return rate ? { hint: rateHint(rate) } : null;
}

/** What a line holds as a value: its answer after "=", or the amount it ends with. */
function lineValue(line: string, ctx: Context, above: string[]): Value | null {
	if (!line.trim() || RATE.test(line)) return null;
	const parts = line.split("=");
	const last = parts[parts.length - 1].trim();
	const text = parts.length >= 2 && last ? last : line;
	if (parts.length >= 2 && !last) return null;
	// Evaluate to a Value by routing through the same line pipeline.
	const s = normalize(
		text.replace(/\s+(?:in|to|into)\s+[A-Za-z]{3}\s*$/i, ""),
		ctx,
	);
	const run = s.match(/[\d\s.+\-*/×÷^()%--]+$/)?.[0] ?? "";
	for (let from = 0; from < run.length; from++) {
		const candidate = tidy(run.slice(from)).trim();
		if (!/\d/.test(candidate) && !candidate.split("").some(isVar)) continue;
		const v = parse(candidate, ctx);
		if (v) return v;
	}
	const f = evaluateLine(text, ctx, above);
	if (f && "text" in f) return textValue(f.text, ctx);
	return null;
}

function textValue(text: string, ctx: Context): Value | null {
	const s = normalize(text, ctx).replace(/,/g, "");
	return parse(tidy(s).trim(), ctx);
}

function totalAbove(above: string[], ctx: Context): Value | null {
	const found: Value[] = [];
	for (let i = above.length - 1; i >= 0 && found.length < 200; i--) {
		const line = above[i];
		if (!line.trim()) break;
		if (/^\s*(?:sum|total)\b/i.test(line)) break;
		const v = lineValue(line, ctx, above.slice(0, i));
		if (v) found.push(v);
	}
	if (found.length === 0) return null;
	found.reverse();
	return found.reduce((acc, v) => add(ctx, acc, v, 1));
}

// ── the note ────────────────────────────────────────────────────────────

const NAMED = /^([A-Za-z][A-Za-z ]{0,30}?)\s*[:=]\s*(.+)$/;
const KEYWORDS = /^(?:sum|total|rate|payments?|interest)$/i;

function context(lines: string[]): Context {
	const ctx: Context = { vars: [], rates: new Map(), codes: [...KNOWN] };
	for (const line of lines) readRate(line, ctx);
	for (const line of lines) {
		const vat = line.match(VAT_LINE);
		if (vat) ctx.vat = Number(vat[1]);
	}
	lines.forEach((line, i) => {
		if (RATE.test(line)) return;
		const m = line.match(NAMED);
		if (!m || KEYWORDS.test(m[1].trim())) return;
		const parts = m[2].split("=");
		const expr = parts[0].trim();
		if (!expr) return;
		try {
			const found = evaluateLine(expr, ctx, lines.slice(0, i));
			const value =
				found && "text" in found ? textValue(found.text, ctx) : null;
			const direct = value ?? plainAmount(expr, ctx);
			if (direct) {
				const name = m[1].trim().toLowerCase();
				ctx.vars = ctx.vars.filter((v) => v.name !== name);
				ctx.vars.push({ name, value: direct });
			}
		} catch {
			// A line that does not calculate simply defines nothing.
		}
	});
	// The last loan written above is the one a bare "monthly payment =" line asks about.
	for (const line of lines) {
		const found = normalize(line, ctx).match(TERMS);
		if (found) {
			ctx.loan = {
				principal: found[1],
				rate: found[2],
				length: found[3],
				unit: found[4],
			};
		}
	}
	return ctx;
}

/** "UGX 900,000" or "5k" on its own: a value with no operator. */
function plainAmount(expr: string, ctx: Context): Value | null {
	return parse(tidy(normalize(expr, ctx)).trim(), ctx);
}

/**
 * The answer for line `at` of the note if it ends with "=", with every line above it
 * as context.
 */
export function calculate(lines: string[], at: number): Calculation | null {
	const line = lines[at] ?? "";
	if (!/=\s*$/.test(line)) return null;
	const above = lines.slice(0, at);
	const ctx = context(above);
	const parts = line.replace(/=\s*$/, "").split("=");
	// "monthly net = salary - rent =": the name is not part of the sum.
	const expr =
		parts.length > 1 && NAMED.test(parts.join("="))
			? parts.slice(1).join("=")
			: parts.join("=");
	return evaluateLine(expr, ctx, above);
}
