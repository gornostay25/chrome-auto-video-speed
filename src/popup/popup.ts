import {
  APPLY_TAB_SETTINGS_MESSAGE,
  parseSequenceCsv,
  tabSettingsKey,
} from "../shared/constants";
import { normalizeTabSettings } from "../shared/resolve-settings";

function requireElement<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

const form = requireElement<HTMLFormElement>("#form");
const unsupported = requireElement<HTMLParagraphElement>("#unsupported");
const speedInput = requireElement<HTMLInputElement>("#speed");
const skipToInput = requireElement<HTMLInputElement>("#skipTo");
const sequenceInput = requireElement<HTMLInputElement>("#sequence");
const openSettings = requireElement<HTMLAnchorElement>("#open-settings");

const tabInputs = [speedInput, skipToInput, sequenceInput] as const;

let tabId: number | undefined;
let persistTimer: ReturnType<typeof setTimeout> | undefined;

function isHttpTabUrl(url: string | undefined): boolean {
  return typeof url === "string" && (url.startsWith("http://") || url.startsWith("https://"));
}

function setTabFormEnabled(enabled: boolean): void {
  unsupported.hidden = enabled;
  form.classList.toggle("form-disabled", !enabled);
  for (const input of tabInputs) {
    input.disabled = !enabled;
  }
}

function readForm(): {
  speed: number;
  skipToSeconds: number;
  sequenceKeys: string;
} | undefined {
  const speed = Number.parseFloat(speedInput.value.trim());
  const skipToSeconds = Number.parseFloat(skipToInput.value.trim());
  if (!Number.isFinite(speed) || speed < 0) return undefined;
  if (!Number.isFinite(skipToSeconds) || skipToSeconds < 0) return undefined;
  return {
    speed,
    skipToSeconds,
    sequenceKeys: sequenceInput.value,
  };
}

async function persist(): Promise<void> {
  if (tabId === undefined) return;
  const values = readForm();
  if (!values) return;

  const normalized = normalizeTabSettings({
    speed: values.speed,
    skipToSeconds: values.skipToSeconds,
    sequenceKeys: parseSequenceCsv(values.sequenceKeys),
  });
  if (!normalized) return;

  await chrome.storage.session.set({
    [tabSettingsKey(tabId)]: normalized,
  });

  try {
    await chrome.tabs.sendMessage(tabId, {
      type: APPLY_TAB_SETTINGS_MESSAGE,
      settings: normalized,
    });
  } catch {
    // Content script not ready on this tab
  }
}

function flushPersist(): void {
  clearTimeout(persistTimer);
  void persist();
}

function schedulePersist(): void {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    void persist();
  }, 200);
}

function bindPersistHandlers(): void {
  for (const el of tabInputs) {
    el.addEventListener("input", schedulePersist);
    el.addEventListener("change", flushPersist);
    el.addEventListener("blur", flushPersist);
  }
}

window.addEventListener("pagehide", flushPersist);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") flushPersist();
});

openSettings.addEventListener("click", (event) => {
  event.preventDefault();
  void chrome.runtime.openOptionsPage();
});

async function init(): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.id || !isHttpTabUrl(tab.url)) {
    setTabFormEnabled(false);
    return;
  }

  setTabFormEnabled(true);
  tabId = tab.id;

  const response = await chrome.runtime.sendMessage({
    type: "resolveSettings",
    tabId,
  });

  if (response?.settings) {
    speedInput.value = String(response.settings.speed);
    skipToInput.value = String(response.settings.skipToSeconds);
    sequenceInput.value = response.settings.sequenceKeys.join(", ");
  }

  bindPersistHandlers();
}

void init();