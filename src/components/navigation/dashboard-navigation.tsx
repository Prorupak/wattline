"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
  createContext,
  useContext,
  useMemo,
  useOptimistic,
  useTransition,
  type ReactNode,
} from "react";

/** A navigation that was asked for and has not arrived. */
export type PendingNavigation = {
  /** The query string being loaded. Later choices build on it. */
  query: string;
  /** Names the incoming selection, for the status message. */
  label: string;
};

type DashboardNavigation = {
  pending: PendingNavigation | null;
  navigate: (href: string, label: string) => void;
  /** Asks the server for the current address again. */
  retry: () => void;
  isRetrying: boolean;
};

const Context = createContext<DashboardNavigation | null>(null);

/**
 * One transition for every control that changes what is shown, so the results
 * know when they no longer match what was asked for.
 */
export function DashboardNavigationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [isRetrying, startRetry] = useTransition();
  const [pending, setPending] = useOptimistic<PendingNavigation | null>(null);

  const value = useMemo<DashboardNavigation>(
    () => ({
      pending,
      navigate: (href, label) => {
        startTransition(() => {
          setPending({ query: href.split("?")[1] ?? "", label });
          router.push(href, { scroll: false });
        });
      },
      retry: () => startRetry(() => router.refresh()),
      isRetrying,
    }),
    [pending, isRetrying, router, setPending],
  );

  return <Context value={value}>{children}</Context>;
}

export function useDashboardNavigation(): DashboardNavigation {
  const value = useContext(Context);
  if (value === null) {
    throw new Error("This needs a DashboardNavigationProvider above it.");
  }
  return value;
}

/** The query string on screen, or the one on its way if a choice is loading. */
export function useSelectedQuery(): string {
  const searchParams = useSearchParams();
  const { pending } = useDashboardNavigation();
  return pending?.query ?? searchParams.toString();
}
