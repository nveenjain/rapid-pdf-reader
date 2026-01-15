"use client";

import { useCallback, useEffect, useRef } from "react";
import { useReaderStore, MIN_WPM, MAX_WPM } from "@/stores/readerStore";
import { useSettingsStore, selectShortcuts } from "@/stores/settingsStore";
import type { KeyboardShortcuts } from "@/types";

/**
 * Keyboard shortcut action types
 */
export type KeyboardAction =
  | "togglePlay"
  | "stop"
  | "increaseSpeed"
  | "decreaseSpeed"
  | "increaseSpeedLarge"
  | "decreaseSpeedLarge"
  | "nextWord"
  | "prevWord"
  | "nextSentence"
  | "prevSentence"
  | "rewind"
  | "forward"
  | "toggleFocusMode"
  | "exitFocusMode"
  | "openSettings";

/**
 * Key combination definition
 */
interface KeyCombination {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  meta?: boolean;
}

/**
 * Shortcut definition mapping action to key combination
 */
interface ShortcutDefinition {
  action: KeyboardAction;
  keys: KeyCombination;
}

/**
 * Convert store shortcuts to shortcut definitions
 */
function convertShortcuts(shortcuts: KeyboardShortcuts): ShortcutDefinition[] {
  const definitions: ShortcutDefinition[] = [];

  // Playback
  definitions.push({
    action: "togglePlay",
    keys: { key: shortcuts.togglePlay.key === "Space" ? " " : shortcuts.togglePlay.key, ctrl: shortcuts.togglePlay.ctrl, shift: shortcuts.togglePlay.shift, alt: shortcuts.togglePlay.alt },
  });
  definitions.push({
    action: "stop",
    keys: { key: shortcuts.stop.key, ctrl: shortcuts.stop.ctrl, shift: shortcuts.stop.shift, alt: shortcuts.stop.alt },
  });

  // Speed control
  definitions.push({
    action: "increaseSpeed",
    keys: { key: shortcuts.increaseSpeed.key, ctrl: shortcuts.increaseSpeed.ctrl, shift: shortcuts.increaseSpeed.shift, alt: shortcuts.increaseSpeed.alt },
  });
  definitions.push({
    action: "decreaseSpeed",
    keys: { key: shortcuts.decreaseSpeed.key, ctrl: shortcuts.decreaseSpeed.ctrl, shift: shortcuts.decreaseSpeed.shift, alt: shortcuts.decreaseSpeed.alt },
  });

  // Add large speed adjustments (shift variants)
  definitions.push({
    action: "increaseSpeedLarge",
    keys: { key: "ArrowUp", shift: true },
  });
  definitions.push({
    action: "decreaseSpeedLarge",
    keys: { key: "ArrowDown", shift: true },
  });

  // Navigation - single word
  definitions.push({
    action: "prevWord",
    keys: { key: shortcuts.prevWord.key, ctrl: shortcuts.prevWord.ctrl, shift: shortcuts.prevWord.shift, alt: shortcuts.prevWord.alt },
  });
  definitions.push({
    action: "nextWord",
    keys: { key: shortcuts.nextWord.key, ctrl: shortcuts.nextWord.ctrl, shift: shortcuts.nextWord.shift, alt: shortcuts.nextWord.alt },
  });

  // Navigation - sentence
  definitions.push({
    action: "prevSentence",
    keys: { key: shortcuts.prevSentence.key, ctrl: shortcuts.prevSentence.ctrl, shift: shortcuts.prevSentence.shift, alt: shortcuts.prevSentence.alt },
  });
  definitions.push({
    action: "nextSentence",
    keys: { key: shortcuts.nextSentence.key, ctrl: shortcuts.nextSentence.ctrl, shift: shortcuts.nextSentence.shift, alt: shortcuts.nextSentence.alt },
  });

  // Navigation - rewind/forward
  definitions.push({
    action: "rewind",
    keys: { key: shortcuts.rewind.key, ctrl: shortcuts.rewind.ctrl, shift: shortcuts.rewind.shift, alt: shortcuts.rewind.alt },
  });
  definitions.push({
    action: "forward",
    keys: { key: shortcuts.forward.key, ctrl: shortcuts.forward.ctrl, shift: shortcuts.forward.shift, alt: shortcuts.forward.alt },
  });

  // Display
  definitions.push({
    action: "toggleFocusMode",
    keys: { key: shortcuts.toggleFullscreen.key, ctrl: shortcuts.toggleFullscreen.ctrl, shift: shortcuts.toggleFullscreen.shift, alt: shortcuts.toggleFullscreen.alt },
  });
  definitions.push({
    action: "exitFocusMode",
    keys: { key: "Escape" },
  });
  definitions.push({
    action: "openSettings",
    keys: { key: shortcuts.openSettings.key, ctrl: shortcuts.openSettings.ctrl, shift: shortcuts.openSettings.shift, alt: shortcuts.openSettings.alt },
  });

  return definitions;
}

/**
 * Options for the useKeyboardControls hook
 */
export interface UseKeyboardControlsOptions {
  /** Whether keyboard controls are enabled */
  enabled?: boolean;
  /** Callback when settings should be opened */
  onOpenSettings?: () => void;
  /** Amount to change WPM by for small adjustments */
  wpmStepSmall?: number;
  /** Amount to change WPM by for large adjustments */
  wpmStepLarge?: number;
  /** Number of words to rewind/forward */
  rewindForwardWords?: number;
}

/**
 * Return type for useKeyboardControls
 */
export interface UseKeyboardControlsReturn {
  /** Whether keyboard controls are currently enabled */
  isEnabled: boolean;
  /** Enable keyboard controls */
  enable: () => void;
  /** Disable keyboard controls */
  disable: () => void;
  /** Manually trigger an action */
  triggerAction: (action: KeyboardAction) => void;
}

/**
 * Hook for handling keyboard shortcuts.
 *
 * Default shortcuts:
 * - Space: Play/Pause
 * - Arrow Up: +50 WPM
 * - Arrow Down: -50 WPM
 * - Arrow Left: Previous word
 * - Arrow Right: Next word
 * - Ctrl+Left: Previous sentence
 * - Ctrl+Right: Next sentence
 * - F11: Focus mode
 * - Escape: Exit focus mode
 *
 * @param options - Configuration options
 * @returns Control functions for keyboard handling
 */
export function useKeyboardControls(
  options: UseKeyboardControlsOptions = {}
): UseKeyboardControlsReturn {
  const {
    enabled = true,
    onOpenSettings,
    wpmStepSmall = 50,
    wpmStepLarge = 100,
    rewindForwardWords = 10,
  } = options;

  const enabledRef = useRef(enabled);

  // Reader store actions
  const {
    togglePlayPause,
    stop,
    nextWord,
    previousWord,
    nextSentence,
    previousSentence,
    rewind,
    forward,
    toggleFocusMode,
    exitFocusMode,
    currentWPM,
    setWPM,
  } = useReaderStore();

  // Settings store - get shortcuts
  const shortcuts = useSettingsStore(selectShortcuts);

  // Update ref when enabled changes
  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  /**
   * Check if a key event matches a key combination
   */
  const matchesKeyCombination = useCallback(
    (event: KeyboardEvent, combination: KeyCombination): boolean => {
      const ctrlMatch = !!combination.ctrl === (event.ctrlKey || event.metaKey);
      const shiftMatch = !!combination.shift === event.shiftKey;
      const altMatch = !!combination.alt === event.altKey;
      const keyMatch = event.key === combination.key;

      return ctrlMatch && shiftMatch && altMatch && keyMatch;
    },
    []
  );

  /**
   * Execute an action
   */
  const executeAction = useCallback(
    (action: KeyboardAction) => {
      switch (action) {
        case "togglePlay":
          togglePlayPause();
          break;

        case "stop":
          stop();
          break;

        case "increaseSpeed": {
          const newWPM = Math.min(currentWPM + wpmStepSmall, MAX_WPM);
          setWPM(newWPM);
          break;
        }

        case "decreaseSpeed": {
          const newWPM = Math.max(currentWPM - wpmStepSmall, MIN_WPM);
          setWPM(newWPM);
          break;
        }

        case "increaseSpeedLarge": {
          const newWPM = Math.min(currentWPM + wpmStepLarge, MAX_WPM);
          setWPM(newWPM);
          break;
        }

        case "decreaseSpeedLarge": {
          const newWPM = Math.max(currentWPM - wpmStepLarge, MIN_WPM);
          setWPM(newWPM);
          break;
        }

        case "nextWord":
          nextWord();
          break;

        case "prevWord":
          previousWord();
          break;

        case "nextSentence":
          nextSentence();
          break;

        case "prevSentence":
          previousSentence();
          break;

        case "rewind":
          rewind(rewindForwardWords);
          break;

        case "forward":
          forward(rewindForwardWords);
          break;

        case "toggleFocusMode":
          toggleFocusMode();
          break;

        case "exitFocusMode":
          exitFocusMode();
          break;

        case "openSettings":
          onOpenSettings?.();
          break;

        default:
          console.warn(`Unknown keyboard action: ${action}`);
      }
    },
    [
      togglePlayPause,
      stop,
      currentWPM,
      setWPM,
      wpmStepSmall,
      wpmStepLarge,
      nextWord,
      previousWord,
      nextSentence,
      previousSentence,
      rewind,
      forward,
      rewindForwardWords,
      toggleFocusMode,
      exitFocusMode,
      onOpenSettings,
    ]
  );

  /**
   * Handle keydown events
   */
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Skip if disabled
      if (!enabledRef.current) return;

      // Skip if user is typing in an input field
      const target = event.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      // Convert store shortcuts to definitions
      const shortcutDefinitions = convertShortcuts(shortcuts);

      // Find matching shortcut
      const matchedShortcut = shortcutDefinitions.find((shortcut) =>
        matchesKeyCombination(event, shortcut.keys)
      );

      if (matchedShortcut) {
        event.preventDefault();
        executeAction(matchedShortcut.action);
      }
    },
    [shortcuts, matchesKeyCombination, executeAction]
  );

  // Set up keyboard event listener
  useEffect(() => {
    if (!enabled) return;

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [enabled, handleKeyDown]);

  // Return control functions
  return {
    isEnabled: enabled,
    enable: () => {
      enabledRef.current = true;
    },
    disable: () => {
      enabledRef.current = false;
    },
    triggerAction: executeAction,
  };
}

/**
 * Format a key combination for display
 */
export function formatKeyCombination(combination: KeyCombination): string {
  const parts: string[] = [];

  if (combination.ctrl) parts.push(isMac() ? "Cmd" : "Ctrl");
  if (combination.alt) parts.push(isMac() ? "Option" : "Alt");
  if (combination.shift) parts.push("Shift");
  if (combination.meta && !combination.ctrl) parts.push(isMac() ? "Cmd" : "Win");

  parts.push(formatKeyName(combination.key));

  return parts.join(" + ");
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
    ArrowUp: "Up",
    ArrowDown: "Down",
    ArrowLeft: "Left",
    ArrowRight: "Right",
    Escape: "Esc",
  };

  return keyMap[key] || key.toUpperCase();
}

export default useKeyboardControls;
