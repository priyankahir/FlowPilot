"use client";

import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import QueryProvider from "./QueryProvider";

type AppProvidersProps = {
  /** For the script that sets the theme before the first paint. */
  nonce?: string;
  children: ReactNode;
};

const AppProviders = ({ nonce, children }: AppProvidersProps) => (
  <QueryProvider>
    <ThemeProvider
      nonce={nonce}
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {/* The theme is known from here on. Painting earlier would flash the light page. */}
      <link rel="expect" href="#theme-ready" blocking="render" />
      <template id="theme-ready" />
      <TooltipProvider>{children}</TooltipProvider>
      {/* Below the header, so that its buttons stay in reach. */}
      <Toaster
        position="top-right"
        expand
        gap={8}
        offset={{ top: "calc(var(--header-height) + 1rem)", right: "1.5rem" }}
        mobileOffset={{
          top: "calc(var(--header-height) + 0.5rem)",
          left: 0,
          right: 0,
        }}
      />
    </ThemeProvider>
  </QueryProvider>
);

export default AppProviders;
