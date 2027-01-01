import SidebarScript from "@/components/layout/SidebarScript";
import { parseServerEnv } from "@/config/env";
import { NONCE_HEADER } from "@/lib/contentSecurityPolicy";
import AppProviders from "@/providers/AppProviders";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({
  // Loaded ahead. Other alphabets, and the rupee sign, are fetched when a page shows them.
  subsets: ["latin"],
  // Headings get the letterforms that were drawn for large sizes.
  axes: ["opsz"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  metadataBase: new URL(parseServerEnv(process.env).SITE_URL),
  title: {
    default: "FlowPilot: website audits on a schedule",
    template: "%s | FlowPilot",
  },
  description:
    "FlowPilot audits your websites on a schedule and reports what to fix in SEO, performance, accessibility and technical health, the most urgent first.",
  // Relative to each page, so every page names its own address.
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    siteName: "FlowPilot",
    locale: "en",
    url: "./",
  },
  twitter: { card: "summary_large_image" },
};

/** The browser's own bars take the colour of the header. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#101a2a" },
  ],
};

const RootLayout = async ({ children }: { children: ReactNode }) => {
  // Reading it also makes every page render on request, which a code for one answer needs.
  const nonce = (await headers()).get(NONCE_HEADER) ?? undefined;

  return (
    // The theme and the state of the sidebar are set on <html> before hydration.
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <SidebarScript nonce={nonce} />
        <AppProviders nonce={nonce}>{children}</AppProviders>
      </body>
    </html>
  );
};

export default RootLayout;
