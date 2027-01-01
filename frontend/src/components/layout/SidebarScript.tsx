"use client";

import { RESTORE_SIDEBAR_SCRIPT } from "@/hooks/useSidebar";

/** Runs while the browser is still reading the page, so the first paint has the right width. */
const SidebarScript = ({ nonce }: { nonce?: string }) => (
  <script
    nonce={nonce}
    // Browsers hide the code from scripts, so React would see a difference.
    suppressHydrationWarning
    dangerouslySetInnerHTML={{ __html: RESTORE_SIDEBAR_SCRIPT }}
  />
);

export default SidebarScript;
