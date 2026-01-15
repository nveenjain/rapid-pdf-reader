import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type {
  AppSettings,
  ReadingSettings,
  DisplaySettings,
  SmartPauseSettings,
  WarmupSettings,
  KeyboardShortcuts,
  StorageSettings,
  AccessibilitySettings,
  ThemeName,
  FontSettings,
  ColorScheme,
  RSVPDisplayMode,
  ChunkingMode,
} from '@/types';

// ============================================================================
// Default Values
// ============================================================================

const defaultSmartPause: SmartPauseSettings = {
  enabled: true,
  longWordMultiplier: 1.3,
  sentenceEndMultiplier: 2.0,
  paragraphEndMultiplier: 2.5,
  commaMultiplier: 1.2,
  semicolonMultiplier: 1.4,
  numberMultiplier: 1.2,
  capitalWordMultiplier: 1.1,
  minimumPause: 50,
  maximumPause: 1000,
};

const defaultWarmup: WarmupSettings = {
  enabled: true,
  durationMs: 5000,
  startingWPMRatio: 0.5,
  curve: 'easeOut',
};

const defaultReadingSettings: ReadingSettings = {
  defaultWPM: 300,
  minWPM: 50,
  maxWPM: 1500,
  wpmStep: 25,
  smartPause: defaultSmartPause,
  warmup: defaultWarmup,
  rewindWords: 10,
  autoSavePosition: true,
  autoSaveInterval: 30,
  displayMode: 'spritz',
  chunkingMode: 'word',
  chunkSize: 1,
};

const defaultFontSettings: FontSettings = {
  family: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  size: 48,
  weight: 'medium',
  letterSpacing: 0,
  lineHeight: 1.2,
};

const defaultColorScheme: ColorScheme = {
  background: '#1a1a2e',
  text: '#ffffff',
  orp: '#ef4444',
  secondary: '#6b7280',
  accent: '#3b82f6',
  progress: '#22c55e',
  error: '#ef4444',
};

const defaultDisplaySettings: DisplaySettings = {
  theme: 'dark',
  customColors: defaultColorScheme,
  font: defaultFontSettings,
  showFocusLine: true,
  showProgressBar: true,
  showWPM: true,
  showTimeRemaining: true,
  showWordCount: true,
  showPageNumber: true,
  fullscreenByDefault: false,
  contextOpacity: 0.3,
  animationDuration: 150,
  showSentenceContext: false,
};

const defaultKeyboardShortcuts: KeyboardShortcuts = {
  togglePlay: { key: 'Space', description: 'Play/Pause reading' },
  stop: { key: 'Escape', description: 'Stop and reset' },
  increaseSpeed: { key: 'ArrowUp', description: 'Increase reading speed' },
  decreaseSpeed: { key: 'ArrowDown', description: 'Decrease reading speed' },
  nextWord: { key: 'ArrowRight', description: 'Next word' },
  prevWord: { key: 'ArrowLeft', description: 'Previous word' },
  nextSentence: { key: 'ArrowRight', shift: true, description: 'Next sentence' },
  prevSentence: { key: 'ArrowLeft', shift: true, description: 'Previous sentence' },
  rewind: { key: 'ArrowLeft', ctrl: true, description: 'Rewind 10 words' },
  forward: { key: 'ArrowRight', ctrl: true, description: 'Forward 10 words' },
  toggleFullscreen: { key: 'f', description: 'Toggle fullscreen' },
  openSettings: { key: ',', ctrl: true, description: 'Open settings' },
  jumpToPosition: { key: 'g', ctrl: true, description: 'Jump to position' },
  toggleDarkMode: { key: 'd', ctrl: true, description: 'Toggle dark mode' },
};

const defaultStorageSettings: StorageSettings = {
  persistProgress: true,
  persistStats: true,
  maxHistoryItems: 50,
  cacheDocuments: true,
  maxCacheSize: 100,
};

const defaultAccessibilitySettings: AccessibilitySettings = {
  reduceMotion: false,
  highContrast: false,
  screenReaderAnnouncements: false,
  announceInterval: 0,
  showKeyboardHints: true,
};

const defaultSettings: AppSettings = {
  version: 1,
  reading: defaultReadingSettings,
  display: defaultDisplaySettings,
  shortcuts: defaultKeyboardShortcuts,
  storage: defaultStorageSettings,
  accessibility: defaultAccessibilitySettings,
  lastUpdated: new Date(),
};

// ============================================================================
// Types
// ============================================================================

export interface SettingsState {
  settings: AppSettings;
  isLoaded: boolean;
}

export interface SettingsActions {
  // Reading settings
  setWPM: (wpm: number) => void;
  setMinWPM: (wpm: number) => void;
  setMaxWPM: (wpm: number) => void;
  setWPMStep: (step: number) => void;
  setRewindWords: (count: number) => void;
  setDisplayMode: (mode: RSVPDisplayMode) => void;
  setChunkingMode: (mode: ChunkingMode) => void;
  setChunkSize: (size: number) => void;
  updateReadingSettings: (settings: Partial<ReadingSettings>) => void;

  // Smart pause settings
  setSmartPauseEnabled: (enabled: boolean) => void;
  updateSmartPauseSettings: (settings: Partial<SmartPauseSettings>) => void;

  // Warmup settings
  setWarmupEnabled: (enabled: boolean) => void;
  setWarmupStartRatio: (ratio: number) => void;
  setWarmupDuration: (durationMs: number) => void;
  updateWarmupSettings: (settings: Partial<WarmupSettings>) => void;

  // Display settings
  setTheme: (theme: ThemeName) => void;
  setFontSize: (size: number) => void;
  setFontFamily: (family: string) => void;
  updateFontSettings: (settings: Partial<FontSettings>) => void;
  updateCustomColors: (colors: Partial<ColorScheme>) => void;
  setContextOpacity: (opacity: number) => void;
  setShowProgressBar: (show: boolean) => void;
  setShowWPM: (show: boolean) => void;
  setShowTimeRemaining: (show: boolean) => void;
  setShowSentenceContext: (show: boolean) => void;
  updateDisplaySettings: (settings: Partial<DisplaySettings>) => void;

  // Keyboard shortcuts
  updateShortcut: (action: keyof KeyboardShortcuts, shortcut: KeyboardShortcuts[keyof KeyboardShortcuts]) => void;
  resetShortcuts: () => void;

  // Storage settings
  setAutoSavePosition: (enabled: boolean) => void;
  setAutoSaveInterval: (seconds: number) => void;
  updateStorageSettings: (settings: Partial<StorageSettings>) => void;

  // Accessibility settings
  setReduceMotion: (enabled: boolean) => void;
  setHighContrast: (enabled: boolean) => void;
  updateAccessibilitySettings: (settings: Partial<AccessibilitySettings>) => void;

  // General
  resetToDefaults: () => void;
  importSettings: (settings: AppSettings) => void;
  exportSettings: () => AppSettings;
}

export type SettingsStore = SettingsState & SettingsActions;

// ============================================================================
// Store
// ============================================================================

export const useSettingsStore = create<SettingsStore>()(
  devtools(
    persist(
      (set, get) => ({
        settings: defaultSettings,
        isLoaded: false,

        // ========================================
        // Reading Settings
        // ========================================

        setWPM: (wpm: number) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                defaultWPM: Math.max(
                  state.settings.reading.minWPM,
                  Math.min(state.settings.reading.maxWPM, wpm)
                ),
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setMinWPM: (wpm: number) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                minWPM: Math.max(10, Math.min(wpm, state.settings.reading.maxWPM - 10)),
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setMaxWPM: (wpm: number) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                maxWPM: Math.max(state.settings.reading.minWPM + 10, Math.min(wpm, 2000)),
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setWPMStep: (step: number) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                wpmStep: Math.max(5, Math.min(step, 100)),
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setRewindWords: (count: number) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                rewindWords: Math.max(1, Math.min(count, 50)),
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setDisplayMode: (mode: RSVPDisplayMode) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                displayMode: mode,
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setChunkingMode: (mode: ChunkingMode) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                chunkingMode: mode,
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setChunkSize: (size: number) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                chunkSize: Math.max(1, Math.min(size, 5)),
              },
              lastUpdated: new Date(),
            },
          }));
        },

        updateReadingSettings: (updates: Partial<ReadingSettings>) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: { ...state.settings.reading, ...updates },
              lastUpdated: new Date(),
            },
          }));
        },

        // ========================================
        // Smart Pause Settings
        // ========================================

        setSmartPauseEnabled: (enabled: boolean) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                smartPause: {
                  ...state.settings.reading.smartPause,
                  enabled,
                },
              },
              lastUpdated: new Date(),
            },
          }));
        },

        updateSmartPauseSettings: (updates: Partial<SmartPauseSettings>) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                smartPause: { ...state.settings.reading.smartPause, ...updates },
              },
              lastUpdated: new Date(),
            },
          }));
        },

        // ========================================
        // Warmup Settings
        // ========================================

        setWarmupEnabled: (enabled: boolean) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                warmup: {
                  ...state.settings.reading.warmup,
                  enabled,
                },
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setWarmupStartRatio: (ratio: number) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                warmup: {
                  ...state.settings.reading.warmup,
                  startingWPMRatio: Math.max(0.1, Math.min(ratio, 0.9)),
                },
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setWarmupDuration: (durationMs: number) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                warmup: {
                  ...state.settings.reading.warmup,
                  durationMs: Math.max(1000, Math.min(durationMs, 30000)),
                },
              },
              lastUpdated: new Date(),
            },
          }));
        },

        updateWarmupSettings: (updates: Partial<WarmupSettings>) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                warmup: { ...state.settings.reading.warmup, ...updates },
              },
              lastUpdated: new Date(),
            },
          }));
        },

        // ========================================
        // Display Settings
        // ========================================

        setTheme: (theme: ThemeName) => {
          set((state) => ({
            settings: {
              ...state.settings,
              display: {
                ...state.settings.display,
                theme,
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setFontSize: (size: number) => {
          set((state) => ({
            settings: {
              ...state.settings,
              display: {
                ...state.settings.display,
                font: {
                  ...state.settings.display.font,
                  size: Math.max(16, Math.min(size, 128)),
                },
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setFontFamily: (family: string) => {
          set((state) => ({
            settings: {
              ...state.settings,
              display: {
                ...state.settings.display,
                font: {
                  ...state.settings.display.font,
                  family,
                },
              },
              lastUpdated: new Date(),
            },
          }));
        },

        updateFontSettings: (updates: Partial<FontSettings>) => {
          set((state) => ({
            settings: {
              ...state.settings,
              display: {
                ...state.settings.display,
                font: { ...state.settings.display.font, ...updates },
              },
              lastUpdated: new Date(),
            },
          }));
        },

        updateCustomColors: (colors: Partial<ColorScheme>) => {
          set((state) => ({
            settings: {
              ...state.settings,
              display: {
                ...state.settings.display,
                customColors: { ...state.settings.display.customColors, ...colors },
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setContextOpacity: (opacity: number) => {
          set((state) => ({
            settings: {
              ...state.settings,
              display: {
                ...state.settings.display,
                contextOpacity: Math.max(0, Math.min(opacity, 1)),
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setShowProgressBar: (show: boolean) => {
          set((state) => ({
            settings: {
              ...state.settings,
              display: {
                ...state.settings.display,
                showProgressBar: show,
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setShowWPM: (show: boolean) => {
          set((state) => ({
            settings: {
              ...state.settings,
              display: {
                ...state.settings.display,
                showWPM: show,
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setShowTimeRemaining: (show: boolean) => {
          set((state) => ({
            settings: {
              ...state.settings,
              display: {
                ...state.settings.display,
                showTimeRemaining: show,
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setShowSentenceContext: (show: boolean) => {
          set((state) => ({
            settings: {
              ...state.settings,
              display: {
                ...state.settings.display,
                showSentenceContext: show,
              },
              lastUpdated: new Date(),
            },
          }));
        },

        updateDisplaySettings: (updates: Partial<DisplaySettings>) => {
          set((state) => ({
            settings: {
              ...state.settings,
              display: { ...state.settings.display, ...updates },
              lastUpdated: new Date(),
            },
          }));
        },

        // ========================================
        // Keyboard Shortcuts
        // ========================================

        updateShortcut: (action, shortcut) => {
          set((state) => ({
            settings: {
              ...state.settings,
              shortcuts: {
                ...state.settings.shortcuts,
                [action]: shortcut,
              },
              lastUpdated: new Date(),
            },
          }));
        },

        resetShortcuts: () => {
          set((state) => ({
            settings: {
              ...state.settings,
              shortcuts: defaultKeyboardShortcuts,
              lastUpdated: new Date(),
            },
          }));
        },

        // ========================================
        // Storage Settings
        // ========================================

        setAutoSavePosition: (enabled: boolean) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                autoSavePosition: enabled,
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setAutoSaveInterval: (seconds: number) => {
          set((state) => ({
            settings: {
              ...state.settings,
              reading: {
                ...state.settings.reading,
                autoSaveInterval: Math.max(5, Math.min(seconds, 300)),
              },
              lastUpdated: new Date(),
            },
          }));
        },

        updateStorageSettings: (updates: Partial<StorageSettings>) => {
          set((state) => ({
            settings: {
              ...state.settings,
              storage: { ...state.settings.storage, ...updates },
              lastUpdated: new Date(),
            },
          }));
        },

        // ========================================
        // Accessibility Settings
        // ========================================

        setReduceMotion: (enabled: boolean) => {
          set((state) => ({
            settings: {
              ...state.settings,
              accessibility: {
                ...state.settings.accessibility,
                reduceMotion: enabled,
              },
              lastUpdated: new Date(),
            },
          }));
        },

        setHighContrast: (enabled: boolean) => {
          set((state) => ({
            settings: {
              ...state.settings,
              accessibility: {
                ...state.settings.accessibility,
                highContrast: enabled,
              },
              lastUpdated: new Date(),
            },
          }));
        },

        updateAccessibilitySettings: (updates: Partial<AccessibilitySettings>) => {
          set((state) => ({
            settings: {
              ...state.settings,
              accessibility: { ...state.settings.accessibility, ...updates },
              lastUpdated: new Date(),
            },
          }));
        },

        // ========================================
        // General
        // ========================================

        resetToDefaults: () => {
          set({
            settings: { ...defaultSettings, lastUpdated: new Date() },
          });
        },

        importSettings: (settings: AppSettings) => {
          set({
            settings: { ...settings, lastUpdated: new Date() },
          });
        },

        exportSettings: () => {
          return get().settings;
        },
      }),
      {
        name: 'settings-store',
        onRehydrateStorage: () => (state) => {
          if (state) {
            state.isLoaded = true;
          }
        },
      }
    ),
    { name: 'settings-store' }
  )
);

// ============================================================================
// Selectors
// ============================================================================

/**
 * Get the current theme
 */
export const selectTheme = (state: SettingsStore): ThemeName =>
  state.settings.display.theme;

/**
 * Get the current WPM setting
 */
export const selectDefaultWPM = (state: SettingsStore): number =>
  state.settings.reading.defaultWPM;

/**
 * Get smart pause settings
 */
export const selectSmartPause = (state: SettingsStore): SmartPauseSettings =>
  state.settings.reading.smartPause;

/**
 * Get warmup settings
 */
export const selectWarmup = (state: SettingsStore): WarmupSettings =>
  state.settings.reading.warmup;

/**
 * Get font settings
 */
export const selectFontSettings = (state: SettingsStore): FontSettings =>
  state.settings.display.font;

/**
 * Get color scheme based on theme
 */
export const selectColorScheme = (state: SettingsStore): ColorScheme => {
  const theme = state.settings.display.theme;

  // Predefined themes
  const themes: Record<Exclude<ThemeName, 'custom'>, ColorScheme> = {
    dark: {
      background: '#1a1a2e',
      text: '#ffffff',
      orp: '#ef4444',
      secondary: '#6b7280',
      accent: '#3b82f6',
      progress: '#22c55e',
      error: '#ef4444',
    },
    light: {
      background: '#ffffff',
      text: '#1f2937',
      orp: '#dc2626',
      secondary: '#9ca3af',
      accent: '#2563eb',
      progress: '#16a34a',
      error: '#dc2626',
    },
    sepia: {
      background: '#f5f5dc',
      text: '#3d3d3d',
      orp: '#8b4513',
      secondary: '#8b8b7a',
      accent: '#6b4423',
      progress: '#4a7c23',
      error: '#8b0000',
    },
    'high-contrast': {
      background: '#000000',
      text: '#ffffff',
      orp: '#ffff00',
      secondary: '#cccccc',
      accent: '#00ffff',
      progress: '#00ff00',
      error: '#ff0000',
    },
  };

  if (theme === 'custom') {
    return state.settings.display.customColors;
  }

  return themes[theme];
};

/**
 * Get keyboard shortcuts
 */
export const selectShortcuts = (state: SettingsStore): KeyboardShortcuts =>
  state.settings.shortcuts;

/**
 * Check if settings have been loaded from storage
 */
export const selectIsLoaded = (state: SettingsStore): boolean =>
  state.isLoaded;

// ============================================================================
// Exports
// ============================================================================

export { defaultSettings, defaultSmartPause, defaultWarmup };
