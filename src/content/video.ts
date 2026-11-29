import {
  APPLY_INTERVAL_MS,
  DEFAULT_PLAYBACK_RATE,
  DEFAULT_SPEED_KEY,
  PROMPT_LABEL,
  isValidSpeed,
  tabSpeedKey,
} from "../shared/constants";

let playbackRate = DEFAULT_PLAYBACK_RATE;
let tabId: number | undefined;
let hasTabOverride = false;

type ResolveSpeedResponse = {
  tabId?: number;
  speed?: number;
  hasOverride?: boolean;
};

function applyToAllVideos(): void {
  if (playbackRate === 0) return; // if playbackRate == 0, disable speed setting
  for (const video of document.querySelectorAll("video")) {
    if (video.playbackRate !== playbackRate) {
      video.playbackRate = playbackRate;
    }
  }
}

async function resolveSpeedFromBackground(): Promise<void> {
  const response = (await chrome.runtime.sendMessage({
    type: "resolveSpeed",
  })) as ResolveSpeedResponse | undefined;

  if (response?.tabId !== undefined) tabId = response.tabId;
  if (isValidSpeed(response?.speed)) playbackRate = response.speed;
  hasTabOverride = Boolean(response?.hasOverride);
}

function promptForSpeed(): void {
  const raw = prompt(PROMPT_LABEL, String(playbackRate));
  if (raw === null) return;

  const next = Number.parseFloat(raw.trim());
  if (!isValidSpeed(next)) return;

  playbackRate = next;
  hasTabOverride = true;
  void chrome.runtime.sendMessage({ type: "setTabSpeed", speed: next });
  applyToAllVideos();
}

void resolveSpeedFromBackground().then(() => {
  applyToAllVideos();
  setInterval(applyToAllVideos, APPLY_INTERVAL_MS);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && DEFAULT_SPEED_KEY in changes && !hasTabOverride) {
    const next = changes[DEFAULT_SPEED_KEY].newValue;
    if (isValidSpeed(next)) {
      playbackRate = next;
      applyToAllVideos();
    }
  }

  if (area === "session" && tabId !== undefined) {
    const key = tabSpeedKey(tabId);
    if (!(key in changes)) return;

    const next = changes[key].newValue;
    if (next === undefined) {
      hasTabOverride = false;
      void resolveSpeedFromBackground().then(applyToAllVideos);
      return;
    }
    if (isValidSpeed(next)) {
      playbackRate = next;
      hasTabOverride = true;
      applyToAllVideos();
    }
  }
});

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "promptSpeed") {
    promptForSpeed();
  }
});