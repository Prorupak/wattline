import {
  CalendarBlankIcon,
  WarningCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

const TONES = {
  empty: { Icon: CalendarBlankIcon, iconClass: "text-muted-foreground" },
  partial: { Icon: WarningIcon, iconClass: "text-warning" },
  error: { Icon: WarningCircleIcon, iconClass: "text-destructive" },
} as const;

/** Explains an empty, partial or failed result and what to do about it. */
export function StateNotice({
  tone,
  title,
  children,
  action,
}: {
  tone: keyof typeof TONES;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const { Icon, iconClass } = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className="flex gap-3 rounded-panel border border-border bg-card p-4"
    >
      <Icon aria-hidden className={`mt-0.5 size-5 shrink-0 ${iconClass}`} />
      <div className="min-w-0 text-body">
        <h2 className="font-semibold">{title}</h2>
        <p className="text-secondary-foreground">{children}</p>
        {action === undefined ? null : <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}
