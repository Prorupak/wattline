import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Logo } from "@/components/branding/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { NavLinks, NavList } from "./nav-links";

function Navigation({ variant }: { variant: "sidebar" | "tabs" }) {
  return (
    <Suspense
      fallback={<NavList variant={variant} pathname={null} search="" />}
    >
      <NavLinks variant={variant} />
    </Suspense>
  );
}

/**
 * Sidebar from `lg`. Below that, a top bar holds the account selector and a
 * bottom tab bar holds the three destinations.
 */
export function AppShell({
  sidebarAccounts,
  topBarAccounts,
  children,
}: {
  sidebarAccounts: ReactNode;
  topBarAccounts: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only z-30 rounded-control bg-primary px-3 py-2 text-body text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-3 focus:py-2"
      >
        Skip to content
      </a>

      <aside className="hidden border-r border-border bg-card lg:block">
        <div className="sticky top-0 flex h-dvh flex-col gap-8 overflow-y-auto p-4">
          <Link href="/" className="px-3 py-2">
            <Logo />
          </Link>
          <Navigation variant="sidebar" />
          <div className="mt-auto grid gap-4">
            {sidebarAccounts}
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-card px-4 py-2 lg:hidden">
        <Link href="/" aria-label="Wattline overview" className="shrink-0">
          <span className="max-sm:[&_span_span]:sr-only">
            <Logo />
          </span>
        </Link>
        <div className="ml-auto w-full max-w-80 min-w-0">{topBarAccounts}</div>
      </header>

      <main
        id="main"
        className="mx-auto w-full max-w-7xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-16"
      >
        {children}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        <Navigation variant="tabs" />
      </div>
    </div>
  );
}
