/** What each formula function does, for the helper under a table cell. */
export type FunctionHelp = {
	name: string;
	/** How it is written, with its parts named. */
	signature: string;
	description: string;
	example: string;
};

export const FUNCTION_HELP: FunctionHelp[] = [
	{
		name: "SUM",
		signature: "SUM(range, …)",
		description: "Add the numbers",
		example: "=SUM(B2:B9)",
	},
	{
		name: "AVERAGE",
		signature: "AVERAGE(range, …)",
		description: "The average of the numbers",
		example: "=AVERAGE(C2:C9)",
	},
	{
		name: "AVG",
		signature: "AVG(range, …)",
		description: "The average of the numbers",
		example: "=AVG(C2:C9)",
	},
	{
		name: "MIN",
		signature: "MIN(range, …)",
		description: "The smallest number",
		example: "=MIN(B2:B9)",
	},
	{
		name: "MAX",
		signature: "MAX(range, …)",
		description: "The largest number",
		example: "=MAX(B2:B9)",
	},
	{
		name: "MEDIAN",
		signature: "MEDIAN(range, …)",
		description: "The middle number",
		example: "=MEDIAN(B2:B9)",
	},
	{
		name: "PRODUCT",
		signature: "PRODUCT(range, …)",
		description: "Multiply the numbers together",
		example: "=PRODUCT(B2:B4)",
	},
	{
		name: "COUNT",
		signature: "COUNT(range, …)",
		description: "How many cells hold a number",
		example: "=COUNT(B2:B9)",
	},
	{
		name: "COUNTA",
		signature: "COUNTA(range, …)",
		description: "How many cells are not empty",
		example: "=COUNTA(A2:A9)",
	},
	{
		name: "ROUND",
		signature: "ROUND(number, places)",
		description: "Round to some decimal places",
		example: "=ROUND(B2*15%, 2)",
	},
	{
		name: "ROUNDUP",
		signature: "ROUNDUP(number, places)",
		description: "Round away from zero",
		example: "=ROUNDUP(B2, 0)",
	},
	{
		name: "ROUNDDOWN",
		signature: "ROUNDDOWN(number, places)",
		description: "Round towards zero",
		example: "=ROUNDDOWN(B2, 0)",
	},
	{
		name: "ABS",
		signature: "ABS(number)",
		description: "Drop the minus sign",
		example: "=ABS(B2-C2)",
	},
	{
		name: "INT",
		signature: "INT(number)",
		description: "The whole part, rounded down",
		example: "=INT(B2/C2)",
	},
	{
		name: "SQRT",
		signature: "SQRT(number)",
		description: "The square root",
		example: "=SQRT(B2)",
	},
	{
		name: "POWER",
		signature: "POWER(number, power)",
		description: "Raise to a power",
		example: "=POWER(B2, 2)",
	},
	{
		name: "MOD",
		signature: "MOD(number, divisor)",
		description: "The remainder after dividing",
		example: "=MOD(B2, 7)",
	},
	{
		name: "IF",
		signature: "IF(test, then, otherwise)",
		description: "One thing when the test is true, another when not",
		example: '=IF(B2>C2, "Low", "OK")',
	},
	{
		name: "IFERROR",
		signature: "IFERROR(value, instead)",
		description: "Show something else when a formula fails",
		example: "=IFERROR(B2/C2, 0)",
	},
	{
		name: "AND",
		signature: "AND(test, …)",
		description: "True when every test is true",
		example: "=AND(B2>0, C2>0)",
	},
	{
		name: "OR",
		signature: "OR(test, …)",
		description: "True when any test is true",
		example: "=OR(B2>0, C2>0)",
	},
	{
		name: "NOT",
		signature: "NOT(test)",
		description: "Turn true into false and back",
		example: "=NOT(D2)",
	},
	{
		name: "SUMIF",
		signature: "SUMIF(range, test, sum range)",
		description: "Add the cells that pass a test",
		example: '=SUMIF(C2:C9, "Paid", B2:B9)',
	},
	{
		name: "COUNTIF",
		signature: "COUNTIF(range, test)",
		description: "Count the cells that pass a test",
		example: '=COUNTIF(C2:C9, ">100")',
	},
	{
		name: "AVERAGEIF",
		signature: "AVERAGEIF(range, test, average range)",
		description: "Average the cells that pass a test",
		example: '=AVERAGEIF(C2:C9, "Yes", B2:B9)',
	},
	{
		name: "SUMPRODUCT",
		signature: "SUMPRODUCT(range, range, …)",
		description: "Multiply row by row, then add up",
		example: "=SUMPRODUCT(B2:B9, C2:C9)",
	},
	{
		name: "VLOOKUP",
		signature: "VLOOKUP(key, table, column, exact)",
		description: "Find a row by its first cell and read another column",
		example: "=VLOOKUP(A2, F2:G9, 2, 0)",
	},
	{
		name: "INDEX",
		signature: "INDEX(range, row, column)",
		description: "The cell at a place in a range",
		example: "=INDEX(B2:B9, 3)",
	},
	{
		name: "MATCH",
		signature: "MATCH(key, range)",
		description: "Where a value sits in a range",
		example: "=MATCH(A2, F2:F9)",
	},
	{
		name: "CONCAT",
		signature: "CONCAT(text, …)",
		description: "Join text together (also A2 & B2)",
		example: '=CONCAT(A2, " ", B2)',
	},
	{
		name: "LEN",
		signature: "LEN(text)",
		description: "How many characters",
		example: "=LEN(A2)",
	},
	{
		name: "UPPER",
		signature: "UPPER(text)",
		description: "Capital letters",
		example: "=UPPER(A2)",
	},
	{
		name: "LOWER",
		signature: "LOWER(text)",
		description: "Small letters",
		example: "=LOWER(A2)",
	},
	{
		name: "TRIM",
		signature: "TRIM(text)",
		description: "Remove extra spaces",
		example: "=TRIM(A2)",
	},
	{
		name: "PMT",
		signature: "PMT(rate, periods, amount borrowed)",
		description:
			"The payment each period on money you borrow (use the rate for one period: 12%/12 for a month)",
		example: "=PMT(12%/12, 24, B2)",
	},
	{
		name: "FV",
		signature: "FV(rate, periods, saved each period)",
		description: "What regular saving of one amount each period grows to",
		example: "=FV(5%/12, 36, 200)",
	},
];

/** What an error value means and what to try. */
export const ERROR_HELP: Record<string, string> = {
	"#ERR": "This formula is not complete. Check the brackets and commas.",
	"#DIV/0!": "Something is divided by zero or by an empty cell.",
	"#NAME?": "A function name is not known. Pick one from the list.",
	"#VALUE!": "A cell holds text where a number is needed.",
	"#REF!": "A cell or lookup could not be found.",
	"#CYCLE": "The formula depends on its own result.",
};
