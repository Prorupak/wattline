export const THEME_PREFERENCES = ["light", "dark", "system"] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export const THEME_STORAGE_KEY = "wattline-theme";

const CHANGE_EVENT = "wattline-theme-change";

/** Runs before the first paint, so a saved theme never flashes. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

/** The last choice, held only while storage refuses to keep it. */
let unsaved: ThemePreference | null = null;

export function readThemePreference(): ThemePreference {
  if (unsaved !== null) return unsaved;
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

function applyTheme(preference: ThemePreference): void {
  const { dataset } = document.documentElement;
  if (preference === "system") delete dataset.theme;
  else dataset.theme = preference;
}

export function saveThemePreference(preference: ThemePreference): void {
  applyTheme(preference);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    unsaved = null;
  } catch {
    // Storage can be blocked. The theme still applies to this page.
    unsaved = preference;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeToTheme(onChange: () => void): () => void {
  const onStorage = () => {
    unsaved = null;
    applyTheme(readThemePreference());
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
