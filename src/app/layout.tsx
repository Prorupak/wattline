import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import { THEME_SCRIPT } from "@/components/theme/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Wattline", template: "%s | Wattline" },
  description:
    "Electricity use, estimated cost and data quality for homes and businesses. A portfolio demo built on fictional data.",
  applicationName: "Wattline",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GB"
      className={`${GeistSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
