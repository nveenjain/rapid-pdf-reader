/**
 * Statistics Types
 * Types for reading statistics, analytics, and daily tracking
 */

/**
 * Statistics for a specific document
 */
export interface DocumentStats {
  /** Document ID */
  documentId: string;
  /** Document filename for display */
  filename: string;
  /** Total words in document */
  totalWords: number;
  /** Total words read (may exceed totalWords if re-read) */
  wordsRead: number;
  /** Number of times document was fully read */
  timesCompleted: number;
  /** Total reading time in seconds */
  totalReadingTime: number;
  /** Average reading speed (WPM) */
  averageWPM: number;
  /** Fastest reading speed achieved */
  fastestWPM: number;
  /** Number of reading sessions */
  sessionCount: number;
  /** First time this document was opened */
  firstOpened: Date;
  /** Most recent reading activity */
  lastRead: Date;
  /** Reading time per session (for charts) */
  sessionTimes: number[];
  /** WPM progression over sessions */
  wpmHistory: WPMHistoryEntry[];
}

/**
 * Entry in WPM history
 */
export interface WPMHistoryEntry {
  /** Date of the reading session */
  date: Date;
  /** Average WPM for that session */
  averageWPM: number;
  /** Words read in that session */
  wordsRead: number;
}

/**
 * Global statistics across all documents
 */
export interface GlobalStats {
  /** Total documents ever opened */
  totalDocuments: number;
  /** Total documents completed */
  documentsCompleted: number;
  /** Total words read across all documents */
  totalWordsRead: number;
  /** Total reading time in seconds */
  totalReadingTime: number;
  /** Overall average WPM */
  overallAverageWPM: number;
  /** Personal best WPM */
  personalBestWPM: number;
  /** Document where personal best was achieved */
  personalBestDocument?: string;
  /** Date of personal best */
  personalBestDate?: Date;
  /** Total number of reading sessions */
  totalSessions: number;
  /** Average session duration in seconds */
  averageSessionDuration: number;
  /** Longest session duration in seconds */
  longestSession: number;
  /** Current reading streak (consecutive days) */
  currentStreak: number;
  /** Longest reading streak ever */
  longestStreak: number;
  /** Date stats tracking began */
  trackingSince: Date;
  /** Last activity date */
  lastActivity: Date;
}

/**
 * Daily reading statistics
 */
export interface DailyReading {
  /** Date (YYYY-MM-DD format) */
  date: string;
  /** Words read on this day */
  wordsRead: number;
  /** Reading time in seconds */
  readingTime: number;
  /** Number of sessions */
  sessions: number;
  /** Average WPM for the day */
  averageWPM: number;
  /** Documents read (IDs) */
  documentsRead: string[];
  /** Whether daily goal was met */
  goalMet: boolean;
  /** Daily goal at the time */
  dailyGoal: number;
}

/**
 * Weekly reading summary
 */
export interface WeeklyStats {
  /** Week start date (Monday) */
  weekStart: Date;
  /** Week end date (Sunday) */
  weekEnd: Date;
  /** Total words read */
  wordsRead: number;
  /** Total reading time in seconds */
  readingTime: number;
  /** Average daily reading time */
  averageDailyTime: number;
  /** Number of days with reading activity */
  activeDays: number;
  /** Average WPM for the week */
  averageWPM: number;
  /** Daily breakdown */
  dailyBreakdown: DailyReading[];
}

/**
 * Monthly reading summary
 */
export interface MonthlyStats {
  /** Month (1-12) */
  month: number;
  /** Year */
  year: number;
  /** Total words read */
  wordsRead: number;
  /** Total reading time in seconds */
  readingTime: number;
  /** Number of active days */
  activeDays: number;
  /** Documents completed */
  documentsCompleted: number;
  /** Average WPM */
  averageWPM: number;
  /** Best WPM achieved */
  bestWPM: number;
  /** Weekly breakdown */
  weeklyBreakdown: WeeklyStats[];
}

/**
 * Reading goals configuration
 */
export interface ReadingGoals {
  /** Daily word goal */
  dailyWordGoal: number;
  /** Daily time goal in minutes */
  dailyTimeGoal: number;
  /** Target WPM to achieve */
  targetWPM: number;
  /** Weekly reading days goal */
  weeklyDaysGoal: number;
  /** Whether to track goals */
  trackGoals: boolean;
}

/**
 * Goal progress tracking
 */
export interface GoalProgress {
  /** Current daily words */
  dailyWords: number;
  /** Daily word goal */
  dailyWordGoal: number;
  /** Percentage of daily word goal */
  dailyWordProgress: number;
  /** Current daily time in minutes */
  dailyTime: number;
  /** Daily time goal in minutes */
  dailyTimeGoal: number;
  /** Percentage of daily time goal */
  dailyTimeProgress: number;
  /** Current WPM */
  currentWPM: number;
  /** Target WPM */
  targetWPM: number;
  /** Percentage toward WPM goal */
  wpmProgress: number;
  /** Days read this week */
  weeklyDays: number;
  /** Weekly days goal */
  weeklyDaysGoal: number;
  /** Percentage of weekly days goal */
  weeklyDaysProgress: number;
}

/**
 * Achievement definition
 */
export interface Achievement {
  /** Unique achievement ID */
  id: string;
  /** Achievement name */
  name: string;
  /** Achievement description */
  description: string;
  /** Icon identifier */
  icon: string;
  /** Achievement category */
  category: AchievementCategory;
  /** Whether achievement has been earned */
  earned: boolean;
  /** Date earned (if applicable) */
  earnedAt?: Date;
  /** Progress toward achievement (0-100) */
  progress: number;
  /** Threshold to earn achievement */
  threshold: number;
}

/**
 * Achievement categories
 */
export type AchievementCategory =
  | 'words'
  | 'speed'
  | 'time'
  | 'streak'
  | 'documents'
  | 'milestone';

/**
 * Statistics state for state management
 */
export interface StatsState {
  /** Global statistics */
  global: GlobalStats;
  /** Per-document statistics */
  documents: Record<string, DocumentStats>;
  /** Daily reading data (last 90 days) */
  dailyReadings: DailyReading[];
  /** Reading goals configuration */
  goals: ReadingGoals;
  /** Current goal progress */
  goalProgress: GoalProgress;
  /** Earned achievements */
  achievements: Achievement[];
}

/**
 * Statistics actions
 */
export type StatsAction =
  | { type: 'RECORD_READING'; documentId: string; wordsRead: number; duration: number; averageWPM: number }
  | { type: 'RECORD_SESSION_END'; session: SessionStatsData }
  | { type: 'UPDATE_GOALS'; goals: Partial<ReadingGoals> }
  | { type: 'EARN_ACHIEVEMENT'; achievementId: string }
  | { type: 'RESET_DAILY_STATS' }
  | { type: 'IMPORT_STATS'; stats: StatsExport }
  | { type: 'CLEAR_ALL_STATS' };

/**
 * Session data for stats recording
 */
export interface SessionStatsData {
  /** Document ID */
  documentId: string;
  /** Words read in session */
  wordsRead: number;
  /** Session duration in seconds */
  duration: number;
  /** Average WPM */
  averageWPM: number;
  /** Max WPM reached */
  maxWPM: number;
}

/**
 * Statistics export format
 */
export interface StatsExport {
  /** Export format version */
  version: number;
  /** Export timestamp */
  exportedAt: Date;
  /** Global stats */
  global: GlobalStats;
  /** Document stats */
  documents: Record<string, DocumentStats>;
  /** Daily readings history */
  dailyReadings: DailyReading[];
  /** Goals configuration */
  goals: ReadingGoals;
  /** Achievements */
  achievements: Achievement[];
}

/**
 * Chart data point for visualization
 */
export interface ChartDataPoint {
  /** Label (date, document name, etc.) */
  label: string;
  /** Primary value */
  value: number;
  /** Secondary value (optional) */
  secondaryValue?: number;
  /** Metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Time range for statistics queries
 */
export type StatsTimeRange =
  | 'today'
  | 'week'
  | 'month'
  | 'year'
  | 'all-time'
  | { start: Date; end: Date };
