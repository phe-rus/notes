/** Matches the HTML startup mark while the first route is loading. */
export function LaunchScreen() {
	return (
		<div className="boot-mark" role="status" aria-label="Opening Notables">
			<img src="/mark.svg" alt="" />
		</div>
	);
}
