"use client";

import { CircleNotchIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useDashboardNavigation } from "./dashboard-navigation";

/**
 * Results that are about to be replaced stay in place, so nothing jumps, but
 * are dimmed, inert and announced as out of date.
 */
export function PendingRegion({ children }: { children: ReactNode }) {
  const { pending } = useDashboardNavigation();
  return (
    <>
      <div className="sticky top-20 z-10 flex h-0 justify-center lg:top-4">
        <p aria-live="polite">
          {pending === null ? null : (
            <span className="inline-flex items-center gap-2 rounded-control border border-border bg-card-elevated px-3 py-2 text-body">
              <CircleNotchIcon aria-hidden className="size-4 animate-spin" />
              Updating to {pending.label}
            </span>
          )}
        </p>
      </div>
      <div
        aria-busy={pending !== null}
        inert={pending !== null}
        className={pending === null ? undefined : "opacity-40"}
      >
        {children}
      </div>
    </>
  );
}
