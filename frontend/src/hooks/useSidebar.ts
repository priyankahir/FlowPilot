"use client";

import { useSyncExternalStore } from "react";

/*
 * The state is an attribute on <html>, because the styles need it before React has
 * started. Storage only remembers it for the next visit, and the browser may block it.
 */
const STORAGE_KEY = "flowpilot-sidebar";
const COLLAPSED = "collapsed";

/** For SidebarScript. Storage that is blocked has nothing to restore. */
export const RESTORE_SIDEBAR_SCRIPT = `try{if(localStorage.getItem("${STORAGE_KEY}")==="${COLLAPSED}")document.documentElement.dataset.sidebar="${COLLAPSED}"}catch{}`;

const getIsCollapsed = () =>
  document.documentElement.dataset.sidebar === COLLAPSED;

const setIsCollapsed = (isCollapsed: boolean) => {
  if (isCollapsed) document.documentElement.dataset.sidebar = COLLAPSED;
  else delete document.documentElement.dataset.sidebar;
};

const followOtherTabs = ({ key, newValue }: StorageEvent) => {
  if (key === STORAGE_KEY) setIsCollapsed(newValue === COLLAPSED);
};

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ["data-sidebar"],
  });
  window.addEventListener("storage", followOtherTabs);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", followOtherTabs);
  };
};

const toggleSidebar = () => {
  const isCollapsed = !getIsCollapsed();
  setIsCollapsed(isCollapsed);
  try {
    localStorage.setItem(STORAGE_KEY, isCollapsed ? COLLAPSED : "expanded");
  } catch {
    // Without storage the choice lasts until the page is loaded again.
  }
};

export const useSidebar = () => ({
  isCollapsed: useSyncExternalStore(subscribe, getIsCollapsed, () => false),
  toggleSidebar,
});
