"use client";

import { RESTORE_SIDEBAR_SCRIPT } from "@/hooks/useSidebar";

/** Runs while the browser is still reading the page, so the first paint has the right width. */
const SidebarScript = () => (
  <script dangerouslySetInnerHTML={{ __html: RESTORE_SIDEBAR_SCRIPT }} />
);

export default SidebarScript;
