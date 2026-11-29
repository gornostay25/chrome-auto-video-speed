# Auto Video Speed

Chrome extension (MV3): sets `playbackRate` on all `<video>` elements on http(s) pages.

## Behavior

- **Default speed** — `chrome.storage.local`, edited on the extension **Options** page (`0` = disabled, no rate changes).
- **Per tab** — icon click → `prompt()`; value stored in `chrome.storage.session` keyed by tab id (survives reload in the same tab, not shared with other tabs).
- Interval every 500ms applies speed to all videos on the page (skipped when speed is `0`).

## Build

```sh
bun run build
```

Load unpacked: `chrome://extensions` → **Load unpacked** → `dist/extension`.

Or download **`chrome-auto-video-speed.zip`** from the repo’s **Releases** page (unpack the inner folder).

Releases run on **push to `main`** when `extension/manifest.json` **version** changes, or via **Actions → Build and release → Run workflow**.

## Incognito

Details → **Allow in incognito** (manifest `incognito: spanning`).