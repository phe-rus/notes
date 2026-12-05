# live-window

One visible Notables window, driven from the terminal, so what Claude checks is exactly what you see.

- `start.sh` starts a persistent `tauri-driver` and one window on a scratch notebook (`$LIVE`, default `/tmp/notables-live`).
- `bun look.ts <name> ['js']` runs JS in that window (e.g. `location.assign("/")`, or click a link) and saves `<name>.png`.
- Tauri commands can be called from the page: `window.__TAURI_INTERNALS__.invoke("list_artifacts")` (use `execute/sync`, stash the result on `window`, read it in a second call).
- Never write tests and never open a second window. See `docs/progress.md`.
