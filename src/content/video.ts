import {
  APPLY_INTERVAL_MS,
  APPLY_TAB_SETTINGS_MESSAGE,
  SEQUENCE_TIMEOUT_MS,
  type TabSettings,
  isSkipEnabled,
  tabIdFromSettingsKey,
} from "../shared/constants";
import { parseTabOverride } from "../shared/resolve-settings";

let settings: TabSettings = {
  speed: 2.4,
  skipToSeconds: 0,
  sequenceKeys: [],
};
let tabId: number | undefined;
let hasTabOverride = false;
let skipStart = false;

let sequenceIndex = 0;
let sequenceTimeout: ReturnType<typeof setTimeout> | undefined;
let keyListenerAttached = false;

function onDocumentKeyDown(event: KeyboardEvent): void {
  const sequenceKeys = settings.sequenceKeys;
  if (!isSkipEnabled(settings)) return;

  if (event.key === sequenceKeys[sequenceIndex]) {
    sequenceIndex++;
    if (sequenceIndex === 1) {
      sequenceTimeout = setTimeout(() => {
        sequenceIndex = 0;
        sequenceTimeout = undefined;
      }, SEQUENCE_TIMEOUT_MS);
    }
  } else if (sequenceIndex > 0 || sequenceTimeout) {
    sequenceIndex = 0;
    clearTimeout(sequenceTimeout);
    sequenceTimeout = undefined;
  }

  if (sequenceIndex === sequenceKeys.length) {
    skipStart = true;
    sequenceIndex = 0;
    clearTimeout(sequenceTimeout);
    sequenceTimeout = undefined;
  }
}

function ensureKeyListener(): void {
  if (keyListenerAttached) return;
  document.addEventListener("keydown", onDocumentKeyDown);
  keyListenerAttached = true;
}

function resetSequenceProgress(): void {
  sequenceIndex = 0;
  clearTimeout(sequenceTimeout);
  sequenceTimeout = undefined;
}

function applySettings(next: TabSettings): void {
  settings = next;
  resetSequenceProgress();
  if (isSkipEnabled(settings)) {
    ensureKeyListener();
  }
}

function applyToAllVideos(): void {
  const applyRate = settings.speed > 0;
  const applySkip = skipStart && settings.skipToSeconds > 0;
  if (!applyRate && !applySkip) return;

  let rate = settings.speed;
  if (applyRate && document.querySelectorAll(".ytp-skip-ad-button").length > 0) {
    rate = 5;
  }

  for (const video of document.querySelectorAll("video")) {
    if (applyRate && video.playbackRate !== rate) {
      video.playbackRate = rate;
    }
    if (applySkip) {
      video.currentTime = settings.skipToSeconds;
      skipStart = false;
    }
  }
}

type ResolveSettingsResponse = {
  tabId?: number;
  settings?: TabSettings;
  hasTabOverride?: boolean;
};

async function resolveSettingsFromBackground(): Promise<void> {
  const response = (await chrome.runtime.sendMessage({
    type: "resolveSettings",
  })) as ResolveSettingsResponse | undefined;

  if (response?.tabId !== undefined) tabId = response.tabId;
  if (response?.settings) applySettings(response.settings);
  hasTabOverride = Boolean(response?.hasTabOverride);
}

function ingestTabSettings(raw: unknown): void {
  if (raw === null || raw === undefined) {
    hasTabOverride = false;
    void resolveSettingsFromBackground().then(applyToAllVideos);
    return;
  }

  const parsed = parseTabOverride(raw);
  if (!parsed) return;

  hasTabOverride = true;
  applySettings(parsed);
  applyToAllVideos();
}

void resolveSettingsFromBackground().then(() => {
  applyToAllVideos();
  setInterval(applyToAllVideos, APPLY_INTERVAL_MS);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && !hasTabOverride) {
    const touched =
      "defaultPlaybackRate" in changes ||
      "defaultSkipToSeconds" in changes ||
      "defaultSequenceKeys" in changes;
    if (touched) {
      void resolveSettingsFromBackground().then(applyToAllVideos);
    }
  }

  if (area === "session") {
    for (const [changedKey, change] of Object.entries(changes)) {
      const changedTabId = tabIdFromSettingsKey(changedKey);
      if (changedTabId === undefined) continue;
      if (tabId !== undefined && changedTabId !== tabId) continue;
      tabId = changedTabId;
      ingestTabSettings(change.newValue);
    }
  }
});

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === APPLY_TAB_SETTINGS_MESSAGE) {
    ingestTabSettings(message.settings);
  }
});