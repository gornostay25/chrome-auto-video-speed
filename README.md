# Auto Video Speed

Chrome extension (MV3): sets `playbackRate` on all `<video>` elements on http(s) pages.

## Behavior

- **Defaults** — Options page: speed, skip-to time (seconds), key sequence (comma-separated). Changes save automatically.
- **Per tab** — toolbar popup: same fields; stored in `chrome.storage.session` for that tab (survives reload).
- **Speed `0`** — do not change playback rate.
- **Skip** — enabled only when skip time **> 0** and sequence is non-empty. After the key sequence, seek once on the next apply (same as before).
- Interval every 500ms applies speed (and ad boost on YouTube when skip-ad button is present).

## Build

```sh
bun run build
```

Load unpacked: `chrome://extensions` → **Load unpacked** → `dist/extension`.

Or download **`chrome-auto-video-speed.zip`** from the repo’s **Releases** page (unpack the inner folder).

Releases run on **push to `main`** when `extension/manifest.json` **version** changes, or via **Actions → Build and release → Run workflow**.

## Incognito

Details → **Allow in incognito** (manifest `incognito: spanning`).