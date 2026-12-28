import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import { THEME_SCRIPT } from "@/components/theme/theme";
import "./globals.css";

const TITLE = "Wattline: energy analytics demonstration";
const DESCRIPTION =
  "Electricity use, estimated cost and data quality for homes and businesses. An independent demonstration built on fictional data.";

export const metadata: Metadata = {
  title: { default: "Wattline", template: "%s | Wattline" },
  description: DESCRIPTION,
  applicationName: "Wattline",
  openGraph: {
    type: "website",
    siteName: "Wattline",
    locale: "en_GB",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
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
