"use client";

import { useEffect } from "react";
import { StateNotice } from "@/components/feedback/state-notice";
import { buttonClass } from "@/components/ui/button";

/** Catches what the typed states do not, and offers Next's real retry. */
export default function DashboardError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      {/* The notice replaces the whole page, and its heading with it. */}
      <h1 className="sr-only">Something went wrong</h1>
      <StateNotice
        tone="error"
        title="This page did not load"
        action={
          <button type="button" onClick={() => retry()} className={buttonClass}>
            Try again
          </button>
        }
      >
        Something went wrong while showing your data.
      </StateNotice>
    </>
  );
}
