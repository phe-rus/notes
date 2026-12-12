/**
 * While a row or card is lifted by a long press, the page must not scroll under the
 * finger. A touchmove blocker added after the touch began is ignored by the browser,
 * so one permanent non-passive listener is installed up front and switched by a flag.
 */
let lifting = false;

if (typeof window !== "undefined") {
	window.addEventListener(
		"touchmove",
		(event) => {
			if (lifting && event.cancelable) event.preventDefault();
		},
		{ passive: false },
	);
}

export function setLifting(on: boolean) {
	lifting = on;
}
