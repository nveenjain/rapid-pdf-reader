/**
 * Rapid PDF Reader - Zustand Stores
 * Central export point for all state management stores
 */

// ============================================================================
// Reader Store
// ============================================================================

export {
  useReaderStore,
  // Selectors
  selectCurrentWord,
  selectProgress,
  selectTimeRemaining,
  selectContextWords,
  selectCurrentSentence,
  selectIsReady,
  selectSessionDuration,
  selectSessionWPM,
  // Constants
  MIN_WPM,
  MAX_WPM,
  WPM_STEP,
} from './readerStore';

export type {
  ReaderState,
  ReaderActions,
  ReaderStore,
} from './readerStore';

// ============================================================================
// Document Store
// ============================================================================

export {
  useDocumentStore,
  // Selectors
  selectActiveDocument,
  selectOpenDocumentIds,
  selectIsLoading,
  selectLoadingProgress,
} from './documentStore';

export type {
  DocumentTab,
  CachedDocument,
  DocumentState,
  DocumentActions,
  DocumentStore,
} from './documentStore';

// ============================================================================
// Settings Store
// ============================================================================

export {
  useSettingsStore,
  // Selectors
  selectTheme,
  selectDefaultWPM,
  selectSmartPause,
  selectWarmup,
  selectFontSettings,
  selectColorScheme,
  selectShortcuts,
  selectIsLoaded,
  // Defaults
  defaultSettings,
  defaultSmartPause,
  defaultWarmup,
} from './settingsStore';

export type {
  SettingsState,
  SettingsActions,
  SettingsStore,
} from './settingsStore';

// ============================================================================
// Progress Store
// ============================================================================

export {
  useProgressStore,
  // Selectors
  selectDocumentProgress,
  selectHasActiveSession,
  selectActiveDocumentHash,
  selectDocumentsWithProgress,
  selectCompletionPercentage,
  selectTotalReadingTime,
  selectCompletedCount,
  selectTotalSessionCount,
} from './progressStore';

export type {
  ProgressStoreState,
  ProgressStoreActions,
  ProgressStore,
} from './progressStore';

// ============================================================================
// Stats Store
// ============================================================================

export {
  useStatsStore,
  // Selectors
  selectGlobalStats,
  selectGoalProgress,
  selectCurrentStreak,
  selectTotalWordsRead,
  selectPersonalBestWPM,
  selectEarnedAchievementsCount,
  selectRecentAchievements,
  // Defaults
  defaultGoals,
  defaultGlobalStats,
} from './statsStore';

export type {
  StatsStoreState,
  StatsStoreActions,
  StatsStore,
} from './statsStore';
