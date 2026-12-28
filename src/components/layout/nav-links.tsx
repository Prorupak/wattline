"use client";

import {
  ChartBarIcon,
  IdentificationCardIcon,
  ListBulletsIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useDashboardNavigation } from "@/components/navigation/dashboard-navigation";
import { dashboardHref } from "@/features/accounts/dashboard-params";

const DESTINATIONS = [
  { href: "/", label: "Overview", short: "Overview", Icon: ChartBarIcon },
  {
    href: "/usage",
    label: "Usage history",
    short: "History",
    Icon: ListBulletsIcon,
  },
  {
    href: "/account",
    label: "Account information",
    short: "Account",
    Icon: IdentificationCardIcon,
  },
] as const;

const STYLES = {
  sidebar: {
    list: "grid gap-1",
    link: "flex h-10 items-center gap-3 rounded-control px-3 text-body text-secondary-foreground hover:bg-hover aria-[current=page]:bg-active aria-[current=page]:font-medium aria-[current=page]:text-foreground",
  },
  tabs: {
    list: "grid grid-cols-3",
    link: "flex h-16 flex-col items-center justify-center gap-1 border-t-2 border-transparent text-caption text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-foreground",
  },
} as const;

type Variant = keyof typeof STYLES;

export function NavList({
  variant,
  pathname,
  search,
}: {
  variant: Variant;
  pathname: string | null;
  /** The current query string. A string, so the server fallback can pass it. */
  search: string;
}) {
  const styles = STYLES[variant];
  const searchParams = new URLSearchParams(search);
  return (
    <nav aria-label="Main">
      <ul className={styles.list}>
        {DESTINATIONS.map(({ href, label, short, Icon }) => (
          <li key={href}>
            <Link
              href={dashboardHref(href, searchParams)}
              aria-current={pathname === href ? "page" : undefined}
              className={styles.link}
            >
              <Icon aria-hidden className="size-5 shrink-0" />
              {variant === "tabs" ? short : label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function NavLinks({ variant }: { variant: Variant }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { pending } = useDashboardNavigation();
  return (
    <NavList
      variant={variant}
      pathname={pathname}
      // A choice still loading goes with the reader to the next page.
      search={pending?.query ?? searchParams.toString()}
    />
  );
}
