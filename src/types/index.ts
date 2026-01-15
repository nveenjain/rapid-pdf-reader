/**
 * Rapid PDF Reader - Type Definitions
 * Central export point for all TypeScript types
 */

// Document types
export type {
  BoundingBox,
  ExtractedWord,
  Sentence,
  Paragraph,
  DocumentPage,
  PDFDocument,
  DocumentData,
  DocumentLoadingState,
  ExtractionOptions,
  DocumentSearchResult,
} from './document';

// RSVP types
export type {
  RSVPWord,
  PunctuationType,
  RSVPState,
  SmartPauseSettings,
  WarmupSettings,
  WarmupEasing,
  RSVPAction,
  TimingConfig,
  WordTiming,
  RSVPDisplayMode,
  ChunkingMode,
  RSVPChunk,
  PlaybackState,
  RSVPEngineOptions,
  RSVPProgress,
} from './rsvp';

// Settings types
export type {
  ReadingSettings,
  FontSettings,
  FontWeight,
  ColorScheme,
  ThemeName,
  DisplaySettings,
  KeyboardShortcut,
  KeyboardShortcuts,
  StorageSettings,
  AccessibilitySettings,
  AppSettings,
  PartialAppSettings,
  SettingsAction,
  SettingsValidationResult,
  SettingsValidationError,
} from './settings';

// Progress types
export type {
  ReadingProgress,
  Bookmark,
  ReadingSession,
  SpeedAdjustment,
  SessionSummary,
  ProgressState,
  ProgressAction,
  ProgressExport,
  DocumentPosition,
  NavigationEntry,
  NavigationType,
} from './progress';

// Stats types
export type {
  DocumentStats,
  WPMHistoryEntry,
  GlobalStats,
  DailyReading,
  WeeklyStats,
  MonthlyStats,
  ReadingGoals,
  GoalProgress,
  Achievement,
  AchievementCategory,
  StatsState,
  StatsAction,
  SessionStatsData,
  StatsExport,
  ChartDataPoint,
  StatsTimeRange,
} from './stats';

// Schema version for migrations
export type SchemaVersion = number;
export const CURRENT_SCHEMA_VERSION: SchemaVersion = 1;
