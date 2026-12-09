# Bug: sync drops last edit

Repro: edit on device A, close within 1s, open on B. Last keystroke missing.
## Notes
- Debounce is 800ms, flush on blur not on window close
- Suspect `onBeforeUnload` never fires in the webview
## Fix plan
- [ ] Flush in the close handler
- [ ] Add a regression note to the changelog
- [x] Reproduce with a 300ms close
Ticket NTB-214. #bug
