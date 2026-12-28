"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useDashboardNavigation } from "./dashboard-navigation";

/** A link to another selection, with the same pending state as the filter. */
export function ContextLink({
  href,
  label,
  className,
  children,
}: {
  href: string;
  /** Names the destination while it loads. */
  label: string;
  className: string;
  children: ReactNode;
}) {
  const { navigate } = useDashboardNavigation();
  return (
    <Link
      href={href}
      className={className}
      onNavigate={(event) => {
        event.preventDefault();
        navigate(href, label);
      }}
    >
      {children}
    </Link>
  );
}
