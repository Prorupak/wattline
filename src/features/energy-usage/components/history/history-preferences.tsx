"use client";

import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import type { PageSize, QualityFilter, Sort } from "../../presentation/history";

type HistoryPreferences = {
  filter: QualityFilter;
  sort: Sort;
  pageSize: PageSize;
  /** The page, and the account and range it was chosen in. */
  paging: { scope: string; page: number };
};

const DEFAULTS: HistoryPreferences = {
  filter: "all",
  sort: { key: "date", direction: "descending" },
  pageSize: 15,
  paging: { scope: "", page: 1 },
};

const Context = createContext<
  [HistoryPreferences, Dispatch<SetStateAction<HistoryPreferences>>] | null
>(null);

/**
 * Kept above the pages, so the choices last for the visit, across navigation
 * and ranges that have nothing to list. They are not part of the address.
 */
export function HistoryPreferencesProvider({
  children,
}: {
  children: ReactNode;
}) {
  return <Context value={useState(DEFAULTS)}>{children}</Context>;
}

export function useHistoryPreferences() {
  const value = useContext(Context);
  if (value === null) {
    throw new Error("This needs a HistoryPreferencesProvider above it.");
  }
  return value;
}
