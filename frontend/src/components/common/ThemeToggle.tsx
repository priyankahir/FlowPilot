"use client";

import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { useMounted } from "@/hooks/useMounted";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { flushSync } from "react-dom";

/** Fades from one picture of the page to the other, so that not every element changes by itself. */
const crossFade = (change: () => void) => {
  const update = () => {
    flushSync(change);
    // next-themes stops all transitions for a moment. Measuring applies the colours within it.
    document.body.getBoundingClientRect();
  };

  if ("startViewTransition" in document) {
    document.startViewTransition(update);
  } else {
    update();
  }
};

const ThemeToggle = () => {
  const mounted = useMounted();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = mounted && resolvedTheme === "dark";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <Tooltip label={label}>
      <Button
        variant="ghost"
        size="icon"
        aria-label={label}
        onClick={() => crossFade(() => setTheme(isDark ? "light" : "dark"))}
      >
        {/* The styles choose the icon, because they know the theme before React has started. */}
        <Sun className="hidden size-4.5 dark:block" aria-hidden />
        <Moon className="size-4.5 dark:hidden" aria-hidden />
      </Button>
    </Tooltip>
  );
};

export default ThemeToggle;
