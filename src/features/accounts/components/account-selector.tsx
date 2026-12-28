"use client";

import { CaretUpDownIcon, CircleNotchIcon } from "@phosphor-icons/react";
import { usePathname, useSearchParams } from "next/navigation";
import { useId } from "react";
import { useDashboardNavigation } from "@/components/navigation/dashboard-navigation";
import { dashboardHref } from "../dashboard-params";

export type AccountOption = {
  id: string;
  name: string;
  type: "residential" | "commercial";
};

const TYPE_LABELS = { residential: "Home", commercial: "Business" } as const;
const TYPES = ["residential", "commercial"] as const;

export function AccountSelector({
  accounts,
  showLabel = false,
}: {
  accounts: readonly AccountOption[];
  showLabel?: boolean;
}) {
  const id = useId();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { pending, navigate } = useDashboardNavigation();
  const current = new URLSearchParams(pending?.query ?? searchParams);
  const requested = current.get("account") ?? accounts[0]?.id ?? "";
  const isKnown = accounts.some((account) => account.id === requested);

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className={
          showLabel
            ? "mb-1 block text-caption text-muted-foreground"
            : "sr-only"
        }
      >
        Account
      </label>
      <div className="relative">
        <select
          id={id}
          value={isKnown ? requested : ""}
          aria-busy={pending !== null}
          onChange={(event) => {
            const account = event.target.value;
            const name = accounts.find(({ id }) => id === account)?.name;
            navigate(
              dashboardHref(pathname, current, { account }),
              name ?? account,
            );
          }}
          className="h-11 w-full appearance-none truncate rounded-control border border-border bg-card pr-8 pl-3 text-body font-medium hover:bg-hover"
        >
          {isKnown ? null : (
            <option value="" disabled>
              Choose an account
            </option>
          )}
          {TYPES.map((type) => (
            <optgroup key={type} label={TYPE_LABELS[type]}>
              {accounts
                .filter((account) => account.type === type)
                .map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground">
          {pending === null ? (
            <CaretUpDownIcon aria-hidden className="size-4" />
          ) : (
            <CircleNotchIcon aria-hidden className="size-4 animate-spin" />
          )}
        </span>
      </div>
    </div>
  );
}
