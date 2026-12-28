import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/branding/logo";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center justify-items-start gap-4 px-4">
      <Logo />
      <h1 className="text-title font-semibold">This page could not be found</h1>
      <p className="text-body text-secondary-foreground">
        The address does not match any Wattline page.
      </p>
      <Link href="/" className={buttonClass}>
        Go to the overview
      </Link>
    </main>
  );
}
