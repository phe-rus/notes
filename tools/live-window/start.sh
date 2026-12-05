#!/bin/bash
# Starts ONE visible Notables window on a scratch notebook, driven by tauri-driver, and keeps it up.
# Use this instead of opening throwaway windows: you and Claude must look at the same data.
#   tools/live-window/start.sh            (needs the debug build: cargo build in notes/src-tauri, and Vite on :1420)
# State lives in $LIVE (default /tmp/notables-live): notebook, config, driver.pid, session.id.
LIVE=${LIVE:-/tmp/notables-live}
mkdir -p "$LIVE"
export NOTABLES_HOME="$LIVE"
setsid nohup tauri-driver > "$LIVE/driver.log" 2>&1 &
echo $! > "$LIVE/driver.pid"
sleep 2
curl -s -X POST http://127.0.0.1:4444/session -H 'content-type: application/json' \
  -d '{"capabilities":{"alwaysMatch":{"tauri:options":{"application":"'"$(cd "$(dirname "$0")/../.." && pwd)"'/notes/src-tauri/target/debug/notes"}}}}' \
  | grep -o '"sessionId":"[^"]*"' | sed 's/.*:"//;s/"//' > "$LIVE/session.id"
cat "$LIVE/session.id"
# To rebuild: kill the window (kill $(pgrep -x notes)), kill $(cat $LIVE/driver.pid), cargo build, run this again.
# To reseed the starter notes: also `secret-tool clear service org.pherus.notables username notebook:<id>` (id is in
# $LIVE/notebook/.notes/notebook.json) and rm -rf $LIVE first. The notebook only seeds when it is empty.
