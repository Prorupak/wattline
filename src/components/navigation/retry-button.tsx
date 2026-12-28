"use client";

import { buttonClass } from "@/components/ui/button";
import { useDashboardNavigation } from "./dashboard-navigation";

/** Asks the server again for the account and range in the address. */
export function RetryButton() {
  const { retry, isRetrying } = useDashboardNavigation();
  return (
    <button
      type="button"
      onClick={retry}
      disabled={isRetrying}
      className={`${buttonClass} disabled:opacity-60`}
    >
      {isRetrying ? "Trying again…" : "Try again"}
    </button>
  );
}
