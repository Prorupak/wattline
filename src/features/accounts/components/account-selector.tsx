"use client";

import { CaretUpDownIcon, CircleNotchIcon } from "@phosphor-icons/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useId, useTransition } from "react";
import { dashboardHref } from "../dashboard-params";

export type AccountOption = {
  id: string;
  name: string;
  type: "residential" | "commercial";
};

const TYPE_LABELS = { residential: "Home", commercial: "Business" } as const;

export function AccountSelector({
  accounts,
  showLabel = false,
}: {
  accounts: readonly AccountOption[];
  showLabel?: boolean;
}) {
  const id = useId();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const requested = searchParams.get("account") ?? accounts[0]?.id ?? "";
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
          aria-busy={isPending}
          onChange={(event) => {
            const href = dashboardHref(pathname, searchParams, {
              account: event.target.value,
            });
            startTransition(() => router.push(href));
          }}
          className="h-11 w-full appearance-none truncate rounded-control border border-border bg-card pr-9 pl-3 text-body font-medium hover:bg-hover"
        >
          {isKnown ? null : (
            <option value="" disabled>
              Choose an account
            </option>
          )}
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}, {TYPE_LABELS[account.type]}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground">
          {isPending ? (
            <CircleNotchIcon aria-hidden className="size-4 animate-spin" />
          ) : (
            <CaretUpDownIcon aria-hidden className="size-4" />
          )}
        </span>
      </div>
    </div>
  );
}
