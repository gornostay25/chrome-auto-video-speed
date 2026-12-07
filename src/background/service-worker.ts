import { normalizeTabSettings, resolveTabSettings } from "../shared/resolve-settings";
import {
  APPLY_TAB_SETTINGS_MESSAGE,
  tabIdFromSettingsKey,
  tabSettingsKey,
} from "../shared/constants";

chrome.tabs.onRemoved.addListener((tabId) => {
  void chrome.storage.session.remove(tabSettingsKey(tabId));
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "session") return;

  for (const [key, { newValue }] of Object.entries(changes)) {
    const tabId = tabIdFromSettingsKey(key);
    if (tabId === undefined) continue;

    void chrome.tabs
      .sendMessage(tabId, {
        type: APPLY_TAB_SETTINGS_MESSAGE,
        settings: newValue ?? null,
      })
      .catch(() => {
        // Tab has no content script or frame not ready
      });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    const tabId =
      typeof message?.tabId === "number" ? message.tabId : sender.tab?.id;

    if (tabId === undefined) {
      sendResponse({});
      return;
    }

    if (message?.type === "resolveSettings") {
      sendResponse(await resolveTabSettings(tabId));
      return;
    }

    if (message?.type === "setTabSettings") {
      const normalized = normalizeTabSettings({
        speed: message.speed,
        skipToSeconds: message.skipToSeconds,
        sequenceKeys: message.sequenceKeys,
      });
      if (!normalized) {
        sendResponse({ ok: false });
        return;
      }

      await chrome.storage.session.set({
        [tabSettingsKey(tabId)]: normalized,
      });
      sendResponse({ ok: true });
      return;
    }
  })();

  return true;
});