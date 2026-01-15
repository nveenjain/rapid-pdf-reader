"use client";

import * as React from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils/cn";
import { useSettingsStore, selectShortcuts } from "@/stores/settingsStore";
import type { KeyboardShortcut, KeyboardShortcuts } from "@/types";

/**
 * Keyboard shortcut display info
 */
interface ShortcutDisplayInfo {
  id: keyof KeyboardShortcuts;
  action: string;
  category: ShortcutCategory;
}

/**
 * Shortcut categories for grouping
 */
type ShortcutCategory = "playback" | "navigation" | "speed" | "display";

/**
 * Shortcuts organized by category
 */
const SHORTCUT_DISPLAY_INFO: ShortcutDisplayInfo[] = [
  // Playback controls
  { id: "togglePlay", action: "Play/Pause", category: "playback" },
  { id: "stop", action: "Stop", category: "playback" },

  // Navigation controls
  { id: "prevWord", action: "Previous Word", category: "navigation" },
  { id: "nextWord", action: "Next Word", category: "navigation" },
  { id: "prevSentence", action: "Previous Sentence", category: "navigation" },
  { id: "nextSentence", action: "Next Sentence", category: "navigation" },
  { id: "rewind", action: "Rewind 10 Words", category: "navigation" },
  { id: "forward", action: "Forward 10 Words", category: "navigation" },
  { id: "jumpToPosition", action: "Jump to Position", category: "navigation" },

  // Speed controls
  { id: "increaseSpeed", action: "Increase Speed", category: "speed" },
  { id: "decreaseSpeed", action: "Decrease Speed", category: "speed" },

  // Display controls
  { id: "toggleFullscreen", action: "Focus Mode", category: "display" },
  { id: "openSettings", action: "Open Settings", category: "display" },
  { id: "toggleDarkMode", action: "Toggle Dark Mode", category: "display" },
];

/**
 * Category display configuration
 */
const CATEGORY_CONFIG: Record<ShortcutCategory, { label: string; description: string }> = {
  playback: {
    label: "Playback",
    description: "Control reading playback",
  },
  navigation: {
    label: "Navigation",
    description: "Navigate through the document",
  },
  speed: {
    label: "Speed",
    description: "Adjust reading speed",
  },
  display: {
    label: "Display",
    description: "Control display and appearance",
  },
};

/**
 * Keyboard shortcuts panel:
 * - Display all shortcuts
 * - Allow rebinding (future)
 */
export function KeyboardSettings() {
  const shortcuts = useSettingsStore(selectShortcuts);

  // Group shortcuts by category
  const groupedShortcuts = React.useMemo(() => {
    const groups: Record<ShortcutCategory, Array<ShortcutDisplayInfo & { shortcut: KeyboardShortcut }>> = {
      playback: [],
      navigation: [],
      speed: [],
      display: [],
    };

    SHORTCUT_DISPLAY_INFO.forEach((info) => {
      const shortcut = shortcuts[info.id];
      if (shortcut) {
        groups[info.category].push({ ...info, shortcut });
      }
    });

    return groups;
  }, [shortcuts]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          Keyboard shortcuts for controlling the reader. Custom keybindings coming soon.
        </p>
      </div>

      {(Object.keys(groupedShortcuts) as ShortcutCategory[]).map((category) => (
        <ShortcutGroup
          key={category}
          category={category}
          shortcuts={groupedShortcuts[category]}
        />
      ))}
    </div>
  );
}

/**
 * Shortcut group component
 */
interface ShortcutGroupProps {
  category: ShortcutCategory;
  shortcuts: Array<ShortcutDisplayInfo & { shortcut: KeyboardShortcut }>;
}

function ShortcutGroup({ category, shortcuts }: ShortcutGroupProps) {
  const config = CATEGORY_CONFIG[category];

  if (shortcuts.length === 0) return null;

  return (
    <div className="space-y-3">
      <div>
        <Label className="text-sm font-semibold">{config.label}</Label>
        <p className="text-xs text-muted-foreground">{config.description}</p>
      </div>

      <div className="space-y-1">
        {shortcuts.map((item) => (
          <ShortcutRow
            key={item.id}
            action={item.action}
            shortcut={item.shortcut}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Individual shortcut row component
 */
interface ShortcutRowProps {
  action: string;
  shortcut: KeyboardShortcut;
}

function ShortcutRow({ action, shortcut }: ShortcutRowProps) {
  return (
    <div className="flex items-center justify-between py-2 px-3 rounded-md hover:bg-muted/50 transition-colors">
      <div className="flex-1">
        <span className="text-sm font-medium">{action}</span>
        <p className="text-xs text-muted-foreground">{shortcut.description}</p>
      </div>
      <KeyboardShortcutDisplay shortcut={shortcut} />
    </div>
  );
}

/**
 * Keyboard shortcut display component
 */
interface KeyboardShortcutDisplayProps {
  shortcut: KeyboardShortcut;
  className?: string;
}

function KeyboardShortcutDisplay({ shortcut, className }: KeyboardShortcutDisplayProps) {
  const keyParts: string[] = [];

  // Add modifier keys in standard order
  if (shortcut.ctrl) keyParts.push(isMac() ? "Cmd" : "Ctrl");
  if (shortcut.alt) keyParts.push(isMac() ? "Option" : "Alt");
  if (shortcut.shift) keyParts.push("Shift");

  // Add the main key
  keyParts.push(formatKeyName(shortcut.key));

  return (
    <div className={cn("flex items-center gap-1", className)}>
      {keyParts.map((key, index) => (
        <React.Fragment key={index}>
          <kbd className="px-2 py-1 text-xs font-mono bg-muted border rounded shadow-sm min-w-[28px] text-center">
            {key}
          </kbd>
          {index < keyParts.length - 1 && (
            <span className="text-xs text-muted-foreground">+</span>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

/**
 * Check if running on Mac
 */
function isMac(): boolean {
  if (typeof window === "undefined") return false;
  return navigator.platform.toUpperCase().indexOf("MAC") >= 0;
}

/**
 * Format key name for display
 */
function formatKeyName(key: string): string {
  const keyMap: Record<string, string> = {
    " ": "Space",
    Space: "Space",
    ArrowUp: String.fromCharCode(0x2191), // Up arrow
    ArrowDown: String.fromCharCode(0x2193), // Down arrow
    ArrowLeft: String.fromCharCode(0x2190), // Left arrow
    ArrowRight: String.fromCharCode(0x2192), // Right arrow
    Escape: "Esc",
    Enter: String.fromCharCode(0x23ce), // Return symbol
    Backspace: String.fromCharCode(0x232b), // Delete symbol
    Tab: String.fromCharCode(0x21e5), // Tab symbol
  };

  return keyMap[key] || key.toUpperCase();
}

export default KeyboardSettings;
