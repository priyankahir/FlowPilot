import AppProviders from "@/providers/AppProviders";
import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: { default: "FlowPilot", template: "%s | FlowPilot" },
  description:
    "Scheduled website audits with prioritised, AI-assisted recommendations.",
};

const RootLayout = ({ children }: { children: ReactNode }) => (
  // next-themes sets the theme class before hydration.
  <html lang="en" className={poppins.variable} suppressHydrationWarning>
    <body className="font-sans antialiased">
      <AppProviders>{children}</AppProviders>
    </body>
  </html>
);

export default RootLayout;
