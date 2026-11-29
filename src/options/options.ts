import { DEFAULT_PLAYBACK_RATE, DEFAULT_SPEED_KEY, isValidSpeed } from "../shared/constants";

function requireElement<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

const speedInput = requireElement<HTMLInputElement>("#speed");
const saveButton = requireElement<HTMLButtonElement>("#save");
const status = requireElement<HTMLDivElement>("#status");

async function load(): Promise<void> {
  const stored = await chrome.storage.local.get(DEFAULT_SPEED_KEY);
  const value = stored[DEFAULT_SPEED_KEY];
  speedInput.value = String(
    isValidSpeed(value) ? value : DEFAULT_PLAYBACK_RATE,
  );
}

saveButton.addEventListener("click", async () => {
  const next = Number.parseFloat(speedInput.value.trim());
  if (!isValidSpeed(next)) {
    status.textContent = "Enter a number ≥ 0.";
    return;
  }

  await chrome.storage.local.set({ [DEFAULT_SPEED_KEY]: next });
  status.textContent = "Saved.";
});

void load();