---
name: dummy-data
description: Launch poi filled with dummy game data, without logging in to the game. Use when asked to start poi with dummy data ("ダミーデータ入りで起動"), or to show or screenshot a layout that needs ships, equipment or resources.
---

# Launch poi with dummy data

1. Launch poi in the background (Git Bash, from the repo root). `ELECTRON_RUN_AS_NODE` must be
   unset, or Electron starts as plain Node.

   ```bash
   env -u ELECTRON_RUN_AS_NODE ./node_modules/electron/dist/electron.exe . --remote-debugging-port=9222
   ```

2. Load the data. The screenshot path is optional; use a path outside the repo.

   ```bash
   node skills/dummy-data/load.mjs <screenshot.png>
   ```

`node` may be missing from Git Bash's `PATH`: `export PATH="$PATH:/c/Program Files/nodejs"`.

## Things to know

- **Leave poi running** after showing the screen. The user closes it when done.
- poi is single-instance: close a running one before launching again.
- It uses the real profile (`%APPDATA%\poi`). The script resizes the window and turns on
  `poi.layout.fleetbelow` and `poi.webview.useFixedResolution`.
- Do not run it while the user is logged in to the game. It replaces what poi shows.
- The data does not reach the game view, and ship art stays blank (no game server).
- After a restart the data may be gone; run the script again.
- The first fleet is shaped to show: five slots, a filled and an empty expansion slot, damage
  and short supplies. Edit `load.mjs` to add cases.
