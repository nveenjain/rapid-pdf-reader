"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { BookOpen, Settings, BarChart3, Moon, Sun, Monitor } from "lucide-react";

type Theme = "light" | "dark" | "system";

/**
 * Application header with:
 * - Logo/title
 * - Settings button
 * - Statistics button
 * - Theme toggle
 */
export function Header() {
  const [theme, setTheme] = React.useState<Theme>("system");
  const [mounted, setMounted] = React.useState(false);

  // Load theme from localStorage on mount
  React.useEffect(() => {
    setMounted(true);
    const storedTheme = localStorage.getItem("rpdf:theme") as Theme | null;
    if (storedTheme && ["light", "dark", "system"].includes(storedTheme)) {
      setTheme(storedTheme);
    }
  }, []);

  // Apply theme to document
  React.useEffect(() => {
    if (!mounted) return;

    const root = document.documentElement;

    const applyTheme = (resolvedTheme: "light" | "dark") => {
      root.classList.remove("light", "dark");
      root.classList.add(resolvedTheme);
    };

    if (theme === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      applyTheme(mediaQuery.matches ? "dark" : "light");

      const handleChange = (e: MediaQueryListEvent) => {
        applyTheme(e.matches ? "dark" : "light");
      };

      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    } else {
      applyTheme(theme);
    }
  }, [theme, mounted]);

  const cycleTheme = () => {
    const nextTheme: Theme =
      theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
    setTheme(nextTheme);
    localStorage.setItem("rpdf:theme", nextTheme);
  };

  const ThemeIcon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;

  const handleSettingsClick = () => {
    // Dispatch custom event for settings dialog
    window.dispatchEvent(new CustomEvent("rpdf:open-settings"));
  };

  const handleStatsClick = () => {
    // Dispatch custom event for statistics dialog
    window.dispatchEvent(new CustomEvent("rpdf:open-stats"));
  };

  return (
    <header className="flex items-center justify-between h-14 px-4 border-b border-border bg-background">
      {/* Logo and title */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground">
          <BookOpen className="w-5 h-5" />
        </div>
        <div className="flex flex-col">
          <h1 className="text-lg font-semibold tracking-tight">Rapid PDF Reader</h1>
          <p className="text-xs text-muted-foreground hidden sm:block">
            Speed reading with RSVP
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1">
        <TooltipProvider delayDuration={300}>
          {/* Statistics button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleStatsClick}
                aria-label="View statistics"
              >
                <BarChart3 className="w-5 h-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Statistics</p>
            </TooltipContent>
          </Tooltip>

          {/* Settings button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleSettingsClick}
                aria-label="Open settings"
              >
                <Settings className="w-5 h-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Settings</p>
            </TooltipContent>
          </Tooltip>

          {/* Theme toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={cycleTheme}
                aria-label={`Current theme: ${theme}. Click to change.`}
                className={cn(!mounted && "invisible")}
              >
                <ThemeIcon className="w-5 h-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>
                Theme: {theme.charAt(0).toUpperCase() + theme.slice(1)}
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </header>
  );
}
