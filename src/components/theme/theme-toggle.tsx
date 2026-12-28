"use client";

import { DesktopIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";
import { useId, useSyncExternalStore } from "react";
import {
  readThemePreference,
  saveThemePreference,
  subscribeToTheme,
  THEME_PREFERENCES,
  type ThemePreference,
} from "./theme";

const OPTIONS = {
  light: { label: "Light", Icon: SunIcon },
  dark: { label: "Dark", Icon: MoonIcon },
  system: { label: "System", Icon: DesktopIcon },
} satisfies Record<ThemePreference, { label: string; Icon: typeof SunIcon }>;

export function ThemeToggle() {
  const name = useId();
  const preference = useSyncExternalStore(
    subscribeToTheme,
    readThemePreference,
    () => null,
  );

  return (
    <fieldset>
      <legend className="mb-1 text-caption text-muted-foreground">Theme</legend>
      <div className="flex gap-1 rounded-control border border-border p-1">
        {THEME_PREFERENCES.map((value) => {
          const { label, Icon } = OPTIONS[value];
          return (
            <label
              key={value}
              className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-control px-2 text-caption text-muted-foreground hover:bg-hover has-checked:bg-active has-checked:font-medium has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:outline-focus"
            >
              <input
                type="radio"
                name={name}
                value={value}
                checked={preference === value}
                onChange={() => saveThemePreference(value)}
                className="sr-only"
              />
              <Icon aria-hidden className="size-4" />
              {label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
