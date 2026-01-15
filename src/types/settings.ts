/**
 * Settings Types
 * Types for application settings, display preferences, and keyboard shortcuts
 */

import {
  SmartPauseSettings,
  WarmupSettings,
  RSVPDisplayMode,
  ChunkingMode,
} from './rsvp';

/**
 * Reading-related settings
 */
export interface ReadingSettings {
  /** Default reading speed in words per minute */
  defaultWPM: number;
  /** Minimum allowed WPM */
  minWPM: number;
  /** Maximum allowed WPM */
  maxWPM: number;
  /** WPM adjustment step size */
  wpmStep: number;
  /** Smart pause configuration */
  smartPause: SmartPauseSettings;
  /** Warmup mode configuration */
  warmup: WarmupSettings;
  /** Number of words to rewind on "back" action */
  rewindWords: number;
  /** Whether to auto-save reading position */
  autoSavePosition: boolean;
  /** Interval for auto-saving position (in seconds) */
  autoSaveInterval: number;
  /** Display mode for RSVP */
  displayMode: RSVPDisplayMode;
  /** Word chunking mode */
  chunkingMode: ChunkingMode;
  /** Number of words per chunk (for phrase mode) */
  chunkSize: number;
}

/**
 * Font configuration
 */
export interface FontSettings {
  /** Font family for RSVP display */
  family: string;
  /** Font size in pixels */
  size: number;
  /** Font weight */
  weight: FontWeight;
  /** Letter spacing in pixels */
  letterSpacing: number;
  /** Line height multiplier */
  lineHeight: number;
}

/**
 * Available font weights
 */
export type FontWeight = 'normal' | 'medium' | 'semibold' | 'bold';

/**
 * Color scheme configuration
 */
export interface ColorScheme {
  /** Background color */
  background: string;
  /** Primary text color */
  text: string;
  /** ORP (focus point) color */
  orp: string;
  /** Secondary/dimmed text color */
  secondary: string;
  /** Accent color for UI elements */
  accent: string;
  /** Progress bar color */
  progress: string;
  /** Error/warning color */
  error: string;
}

/**
 * Predefined theme names
 */
export type ThemeName =
  | 'light'
  | 'dark'
  | 'sepia'
  | 'high-contrast'
  | 'custom';

/**
 * Display and visual settings
 */
export interface DisplaySettings {
  /** Current theme name */
  theme: ThemeName;
  /** Custom color scheme (used when theme is 'custom') */
  customColors: ColorScheme;
  /** Font settings */
  font: FontSettings;
  /** Whether to show the focus line/guides */
  showFocusLine: boolean;
  /** Whether to show progress bar */
  showProgressBar: boolean;
  /** Whether to show current WPM */
  showWPM: boolean;
  /** Whether to show time remaining */
  showTimeRemaining: boolean;
  /** Whether to show word count */
  showWordCount: boolean;
  /** Whether to show page number */
  showPageNumber: boolean;
  /** Whether to use fullscreen mode by default */
  fullscreenByDefault: boolean;
  /** Opacity of context/surrounding text (0-1) */
  contextOpacity: number;
  /** Animation duration for transitions (ms) */
  animationDuration: number;
  /** Whether to show sentence context below RSVP */
  showSentenceContext: boolean;
}

/**
 * Single keyboard shortcut definition
 */
export interface KeyboardShortcut {
  /** Primary key (e.g., 'Space', 'ArrowRight') */
  key: string;
  /** Whether Ctrl/Cmd is required */
  ctrl?: boolean;
  /** Whether Shift is required */
  shift?: boolean;
  /** Whether Alt/Option is required */
  alt?: boolean;
  /** Human-readable description */
  description: string;
}

/**
 * All keyboard shortcuts
 */
export interface KeyboardShortcuts {
  /** Play/Pause toggle */
  togglePlay: KeyboardShortcut;
  /** Stop and reset */
  stop: KeyboardShortcut;
  /** Increase speed */
  increaseSpeed: KeyboardShortcut;
  /** Decrease speed */
  decreaseSpeed: KeyboardShortcut;
  /** Go to next word */
  nextWord: KeyboardShortcut;
  /** Go to previous word */
  prevWord: KeyboardShortcut;
  /** Go to next sentence */
  nextSentence: KeyboardShortcut;
  /** Go to previous sentence */
  prevSentence: KeyboardShortcut;
  /** Rewind by configured amount */
  rewind: KeyboardShortcut;
  /** Fast forward by configured amount */
  forward: KeyboardShortcut;
  /** Toggle fullscreen */
  toggleFullscreen: KeyboardShortcut;
  /** Open settings */
  openSettings: KeyboardShortcut;
  /** Jump to specific position */
  jumpToPosition: KeyboardShortcut;
  /** Toggle dark mode */
  toggleDarkMode: KeyboardShortcut;
}

/**
 * Storage and data settings
 */
export interface StorageSettings {
  /** Whether to persist reading progress */
  persistProgress: boolean;
  /** Whether to persist reading statistics */
  persistStats: boolean;
  /** Maximum number of documents to keep in history */
  maxHistoryItems: number;
  /** Whether to cache extracted document data */
  cacheDocuments: boolean;
  /** Maximum cache size in MB */
  maxCacheSize: number;
}

/**
 * Accessibility settings
 */
export interface AccessibilitySettings {
  /** Whether to reduce motion/animations */
  reduceMotion: boolean;
  /** Whether to use high contrast colors */
  highContrast: boolean;
  /** Whether to enable screen reader announcements */
  screenReaderAnnouncements: boolean;
  /** Announce every N words (0 = disabled) */
  announceInterval: number;
  /** Whether to show keyboard shortcut hints */
  showKeyboardHints: boolean;
}

/**
 * Complete application settings
 */
export interface AppSettings {
  /** Version of settings schema for migrations */
  version: number;
  /** Reading behavior settings */
  reading: ReadingSettings;
  /** Display and visual settings */
  display: DisplaySettings;
  /** Keyboard shortcut mappings */
  shortcuts: KeyboardShortcuts;
  /** Storage and persistence settings */
  storage: StorageSettings;
  /** Accessibility options */
  accessibility: AccessibilitySettings;
  /** Timestamp of last settings update */
  lastUpdated: Date;
}

/**
 * Partial settings for updates
 */
export type PartialAppSettings = {
  [K in keyof AppSettings]?: AppSettings[K] extends object
    ? Partial<AppSettings[K]>
    : AppSettings[K];
};

/**
 * Settings action for state management
 */
export type SettingsAction =
  | { type: 'UPDATE_READING'; settings: Partial<ReadingSettings> }
  | { type: 'UPDATE_DISPLAY'; settings: Partial<DisplaySettings> }
  | { type: 'UPDATE_SHORTCUTS'; shortcuts: Partial<KeyboardShortcuts> }
  | { type: 'UPDATE_STORAGE'; settings: Partial<StorageSettings> }
  | { type: 'UPDATE_ACCESSIBILITY'; settings: Partial<AccessibilitySettings> }
  | { type: 'RESET_TO_DEFAULTS' }
  | { type: 'IMPORT_SETTINGS'; settings: AppSettings }
  | { type: 'SET_THEME'; theme: ThemeName };

/**
 * Settings validation result
 */
export interface SettingsValidationResult {
  /** Whether settings are valid */
  valid: boolean;
  /** Validation errors if any */
  errors: SettingsValidationError[];
  /** Warnings (non-blocking) */
  warnings: string[];
}

/**
 * Settings validation error
 */
export interface SettingsValidationError {
  /** Path to the invalid setting (e.g., 'reading.defaultWPM') */
  path: string;
  /** Error message */
  message: string;
  /** Expected value type or range */
  expected: string;
  /** Actual value received */
  received: unknown;
}
