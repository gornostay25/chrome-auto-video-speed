import {
  DEFAULT_PLAYBACK_RATE,
  DEFAULT_SPEED_KEY,
  isValidSpeed,
  tabSpeedKey,
} from "../shared/constants";

chrome.action.onClicked.addListener(async (tab) => {
  if (tab.id === undefined) return;

  try {
    await chrome.tabs.sendMessage(tab.id, { type: "promptSpeed" });
  } catch {
    // Tab has no content script or frame not ready
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void chrome.storage.session.remove(tabSpeedKey(tabId));
});

chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  const tabId = sender.tab?.id;
  if (tabId === undefined) {
    sendResponse({});
    return;
  }

  if (message?.type === "resolveSpeed") {
    const key = tabSpeedKey(tabId);
    const session = await chrome.storage.session.get(key);
    const local = await chrome.storage.local.get(DEFAULT_SPEED_KEY);

    const override = session[key];
    const hasOverride = isValidSpeed(override);
    const defaultSpeed = local[DEFAULT_SPEED_KEY];
    const speed = hasOverride
      ? override
      : isValidSpeed(defaultSpeed)
        ? defaultSpeed
        : DEFAULT_PLAYBACK_RATE;

    sendResponse({ tabId, speed, hasOverride });
    return;
  }

  if (message?.type === "setTabSpeed" && isValidSpeed(message.speed)) {
    await chrome.storage.session.set({
      [tabSpeedKey(tabId)]: message.speed,
    });
    sendResponse({ ok: true });
  }

  return true;
});