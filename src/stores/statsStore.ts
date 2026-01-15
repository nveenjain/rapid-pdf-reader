'use client';

import { create } from 'zustand';
import { devtools, persist, createJSONStorage } from 'zustand/middleware';
import type {
  DocumentStats,
  GlobalStats,
  DailyReading,
  WeeklyStats,
  MonthlyStats,
  ReadingGoals,
  GoalProgress,
  SessionStatsData,
  Achievement,
  AchievementCategory,
  StatsExport,
  ChartDataPoint,
  StatsTimeRange,
} from '@/types/stats';

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get today's date string (YYYY-MM-DD)
 */
function getTodayString(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Format a date as YYYY-MM-DD
 * Reserved for future use
 */
function _toDateString(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Get or create today's daily reading entry
 */
function getOrCreateTodayReading(
  dailyReadings: DailyReading[],
  goals: ReadingGoals
): DailyReading {
  const today = getTodayString();
  const existing = dailyReadings.find((dr) => dr.date === today);

  if (existing) {
    return existing;
  }

  return {
    date: today,
    wordsRead: 0,
    readingTime: 0,
    sessions: 0,
    averageWPM: 0,
    documentsRead: [],
    goalMet: false,
    dailyGoal: goals.dailyWordGoal,
  };
}

/**
 * Calculate goal progress from daily readings and current session
 */
function calculateGoalProgress(
  todayReading: DailyReading,
  weeklyReadings: DailyReading[],
  goals: ReadingGoals,
  currentWPM: number
): GoalProgress {
  const dailyWordProgress =
    goals.dailyWordGoal > 0
      ? Math.min(100, (todayReading.wordsRead / goals.dailyWordGoal) * 100)
      : 0;

  const dailyTimeMinutes = todayReading.readingTime / 60;
  const dailyTimeProgress =
    goals.dailyTimeGoal > 0
      ? Math.min(100, (dailyTimeMinutes / goals.dailyTimeGoal) * 100)
      : 0;

  const wpmProgress =
    goals.targetWPM > 0
      ? Math.min(100, (currentWPM / goals.targetWPM) * 100)
      : 0;

  const weeklyDays = weeklyReadings.filter((dr) => dr.sessions > 0).length;
  const weeklyDaysProgress =
    goals.weeklyDaysGoal > 0
      ? Math.min(100, (weeklyDays / goals.weeklyDaysGoal) * 100)
      : 0;

  return {
    dailyWords: todayReading.wordsRead,
    dailyWordGoal: goals.dailyWordGoal,
    dailyWordProgress,
    dailyTime: dailyTimeMinutes,
    dailyTimeGoal: goals.dailyTimeGoal,
    dailyTimeProgress,
    currentWPM,
    targetWPM: goals.targetWPM,
    wpmProgress,
    weeklyDays,
    weeklyDaysGoal: goals.weeklyDaysGoal,
    weeklyDaysProgress,
  };
}

/**
 * Get readings from the last N days
 */
function getLastNDaysReadings(
  dailyReadings: DailyReading[],
  days: number
): DailyReading[] {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  cutoff.setHours(0, 0, 0, 0);

  return dailyReadings.filter((dr) => {
    const date = new Date(dr.date);
    return date >= cutoff;
  });
}

/**
 * Calculate current streak from daily readings
 */
function calculateStreak(dailyReadings: DailyReading[]): {
  currentStreak: number;
  longestStreak: number;
} {
  if (dailyReadings.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Sort by date descending
  const sorted = [...dailyReadings]
    .filter((dr) => dr.sessions > 0)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (sorted.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const lastActiveDate = new Date(sorted[0].date);

  // Check if streak is current (today or yesterday)
  const isStreakCurrent =
    lastActiveDate.getTime() === today.getTime() ||
    lastActiveDate.getTime() === yesterday.getTime();

  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 1;

  for (let i = 0; i < sorted.length - 1; i++) {
    const current = new Date(sorted[i].date);
    const next = new Date(sorted[i + 1].date);

    const diffDays = Math.round(
      (current.getTime() - next.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 1) {
      tempStreak++;
    } else {
      if (i === 0 || currentStreak === 0) {
        currentStreak = isStreakCurrent ? tempStreak : 0;
      }
      longestStreak = Math.max(longestStreak, tempStreak);
      tempStreak = 1;
    }
  }

  // Handle final streak
  if (currentStreak === 0 && isStreakCurrent) {
    currentStreak = tempStreak;
  }
  longestStreak = Math.max(longestStreak, tempStreak);

  return { currentStreak, longestStreak };
}

/**
 * Get Monday of the week for a given date
 */
function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// ============================================================================
// Default Values
// ============================================================================

const defaultGoals: ReadingGoals = {
  dailyWordGoal: 5000,
  dailyTimeGoal: 30,
  targetWPM: 400,
  weeklyDaysGoal: 5,
  trackGoals: true,
};

const defaultGoalProgress: GoalProgress = {
  dailyWords: 0,
  dailyWordGoal: 5000,
  dailyWordProgress: 0,
  dailyTime: 0,
  dailyTimeGoal: 30,
  dailyTimeProgress: 0,
  currentWPM: 0,
  targetWPM: 400,
  wpmProgress: 0,
  weeklyDays: 0,
  weeklyDaysGoal: 5,
  weeklyDaysProgress: 0,
};

const defaultGlobalStats: GlobalStats = {
  totalDocuments: 0,
  documentsCompleted: 0,
  totalWordsRead: 0,
  totalReadingTime: 0,
  overallAverageWPM: 0,
  personalBestWPM: 0,
  totalSessions: 0,
  averageSessionDuration: 0,
  longestSession: 0,
  currentStreak: 0,
  longestStreak: 0,
  trackingSince: new Date(),
  lastActivity: new Date(),
};

// ============================================================================
// Achievement Definitions
// ============================================================================

const achievementDefinitions: Omit<Achievement, 'earned' | 'earnedAt' | 'progress'>[] = [
  // Words achievements
  { id: 'words-1k', name: 'Bookworm', description: 'Read 1,000 words', icon: 'book', category: 'words', threshold: 1000 },
  { id: 'words-10k', name: 'Avid Reader', description: 'Read 10,000 words', icon: 'book-open', category: 'words', threshold: 10000 },
  { id: 'words-100k', name: 'Word Devourer', description: 'Read 100,000 words', icon: 'library', category: 'words', threshold: 100000 },
  { id: 'words-1m', name: 'Million Words', description: 'Read 1,000,000 words', icon: 'trophy', category: 'words', threshold: 1000000 },

  // Speed achievements
  { id: 'speed-300', name: 'Speed Reader', description: 'Reach 300 WPM', icon: 'zap', category: 'speed', threshold: 300 },
  { id: 'speed-500', name: 'Lightning Fast', description: 'Reach 500 WPM', icon: 'bolt', category: 'speed', threshold: 500 },
  { id: 'speed-800', name: 'Supersonic', description: 'Reach 800 WPM', icon: 'rocket', category: 'speed', threshold: 800 },

  // Time achievements
  { id: 'time-1h', name: 'Getting Started', description: 'Read for 1 hour total', icon: 'clock', category: 'time', threshold: 3600 },
  { id: 'time-10h', name: 'Dedicated Reader', description: 'Read for 10 hours total', icon: 'clock', category: 'time', threshold: 36000 },
  { id: 'time-100h', name: 'Reading Marathon', description: 'Read for 100 hours total', icon: 'medal', category: 'time', threshold: 360000 },

  // Streak achievements
  { id: 'streak-3', name: 'Consistent', description: '3 day reading streak', icon: 'flame', category: 'streak', threshold: 3 },
  { id: 'streak-7', name: 'Week Warrior', description: '7 day reading streak', icon: 'fire', category: 'streak', threshold: 7 },
  { id: 'streak-30', name: 'Monthly Master', description: '30 day reading streak', icon: 'crown', category: 'streak', threshold: 30 },

  // Document achievements
  { id: 'docs-1', name: 'First Document', description: 'Complete your first document', icon: 'file', category: 'documents', threshold: 1 },
  { id: 'docs-10', name: 'Well Read', description: 'Complete 10 documents', icon: 'files', category: 'documents', threshold: 10 },
  { id: 'docs-50', name: 'Library Builder', description: 'Complete 50 documents', icon: 'library', category: 'documents', threshold: 50 },
];

// ============================================================================
// Types
// ============================================================================

export interface StatsStoreState {
  // State
  global: GlobalStats;
  documents: Record<string, DocumentStats>;
  dailyReadings: DailyReading[];
  goals: ReadingGoals;
  goalProgress: GoalProgress;
  achievements: Achievement[];
}

export interface StatsStoreActions {
  // Recording
  recordReading: (
    documentId: string,
    wordsRead: number,
    duration: number,
    averageWPM: number
  ) => void;
  recordSessionEnd: (session: SessionStatsData) => void;
  recordDocumentComplete: (documentId: string) => void;

  // Goals
  updateGoals: (goals: Partial<ReadingGoals>) => void;

  // Queries
  getDocumentStats: (documentId: string) => DocumentStats | null;
  getDailyReadings: (days: number) => DailyReading[];
  getWeeklyStats: () => WeeklyStats;
  getMonthlyStats: (month?: number, year?: number) => MonthlyStats;
  getChartData: (range: StatsTimeRange) => ChartDataPoint[];

  // Achievements
  checkAchievements: () => void;
  getAchievementsByCategory: (category: AchievementCategory) => Achievement[];

  // Import/Export
  exportStats: () => StatsExport;
  importStats: (stats: StatsExport) => void;

  // Reset
  resetDailyStats: () => void;
  clearAllStats: () => void;
}

export type StatsStore = StatsStoreState & StatsStoreActions;

// ============================================================================
// Store
// ============================================================================

export const useStatsStore = create<StatsStore>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        global: defaultGlobalStats,
        documents: {},
        dailyReadings: [],
        goals: defaultGoals,
        goalProgress: defaultGoalProgress,
        achievements: achievementDefinitions.map((a) => ({
          ...a,
          earned: false,
          progress: 0,
        })),

        // ========================================
        // Recording
        // ========================================

        recordReading: (documentId, wordsRead, duration, averageWPM) => {
          set((state) => {
            const today = getTodayString();
            const todayReading = getOrCreateTodayReading(
              state.dailyReadings,
              state.goals
            );

            // Update today's reading
            const updatedTodayReading: DailyReading = {
              ...todayReading,
              wordsRead: todayReading.wordsRead + wordsRead,
              readingTime: todayReading.readingTime + duration,
              sessions: todayReading.sessions + 1,
              averageWPM:
                todayReading.sessions > 0
                  ? (todayReading.averageWPM * todayReading.sessions + averageWPM) /
                    (todayReading.sessions + 1)
                  : averageWPM,
              documentsRead: todayReading.documentsRead.includes(documentId)
                ? todayReading.documentsRead
                : [...todayReading.documentsRead, documentId],
              goalMet:
                todayReading.wordsRead + wordsRead >= state.goals.dailyWordGoal,
            };

            // Update daily readings
            const existingIndex = state.dailyReadings.findIndex(
              (dr) => dr.date === today
            );
            const newDailyReadings =
              existingIndex >= 0
                ? state.dailyReadings.map((dr, i) =>
                    i === existingIndex ? updatedTodayReading : dr
                  )
                : [...state.dailyReadings, updatedTodayReading];

            // Keep only last 90 days
            const trimmedReadings = newDailyReadings.slice(-90);

            // Update global stats
            const newGlobal: GlobalStats = {
              ...state.global,
              totalWordsRead: state.global.totalWordsRead + wordsRead,
              totalReadingTime: state.global.totalReadingTime + duration,
              lastActivity: new Date(),
            };

            // Calculate streaks
            const { currentStreak, longestStreak } = calculateStreak(trimmedReadings);
            newGlobal.currentStreak = currentStreak;
            newGlobal.longestStreak = Math.max(
              longestStreak,
              state.global.longestStreak
            );

            // Calculate goal progress
            const weeklyReadings = getLastNDaysReadings(trimmedReadings, 7);
            const goalProgress = calculateGoalProgress(
              updatedTodayReading,
              weeklyReadings,
              state.goals,
              averageWPM
            );

            return {
              dailyReadings: trimmedReadings,
              global: newGlobal,
              goalProgress,
            };
          });

          // Check achievements after recording
          get().checkAchievements();
        },

        recordSessionEnd: (session) => {
          set((state) => {
            const { documentId, wordsRead, duration, averageWPM, maxWPM } = session;

            // Update document stats
            const existingDocStats = state.documents[documentId];
            const now = new Date();

            const newDocStats: DocumentStats = existingDocStats
              ? {
                  ...existingDocStats,
                  wordsRead: existingDocStats.wordsRead + wordsRead,
                  totalReadingTime: existingDocStats.totalReadingTime + duration,
                  sessionCount: existingDocStats.sessionCount + 1,
                  averageWPM:
                    (existingDocStats.averageWPM * existingDocStats.sessionCount +
                      averageWPM) /
                    (existingDocStats.sessionCount + 1),
                  fastestWPM: Math.max(existingDocStats.fastestWPM, maxWPM),
                  lastRead: now,
                  sessionTimes: [...existingDocStats.sessionTimes, duration],
                  wpmHistory: [
                    ...existingDocStats.wpmHistory,
                    { date: now, averageWPM, wordsRead },
                  ],
                }
              : {
                  documentId,
                  filename: documentId,
                  totalWords: 0,
                  wordsRead,
                  timesCompleted: 0,
                  totalReadingTime: duration,
                  averageWPM,
                  fastestWPM: maxWPM,
                  sessionCount: 1,
                  firstOpened: now,
                  lastRead: now,
                  sessionTimes: [duration],
                  wpmHistory: [{ date: now, averageWPM, wordsRead }],
                };

            // Update global stats
            const isNewDocument = !existingDocStats;
            const newGlobal: GlobalStats = {
              ...state.global,
              totalDocuments: isNewDocument
                ? state.global.totalDocuments + 1
                : state.global.totalDocuments,
              totalSessions: state.global.totalSessions + 1,
              totalWordsRead: state.global.totalWordsRead + wordsRead,
              totalReadingTime: state.global.totalReadingTime + duration,
              personalBestWPM: Math.max(state.global.personalBestWPM, maxWPM),
              personalBestDocument:
                maxWPM > state.global.personalBestWPM
                  ? documentId
                  : state.global.personalBestDocument,
              personalBestDate:
                maxWPM > state.global.personalBestWPM
                  ? now
                  : state.global.personalBestDate,
              longestSession: Math.max(state.global.longestSession, duration),
              averageSessionDuration:
                (state.global.averageSessionDuration * state.global.totalSessions +
                  duration) /
                (state.global.totalSessions + 1),
              lastActivity: now,
            };

            // Calculate overall average WPM
            const allWPMs = Object.values(state.documents)
              .map((d) => d.averageWPM)
              .filter((wpm) => wpm > 0);
            allWPMs.push(averageWPM);
            newGlobal.overallAverageWPM =
              allWPMs.reduce((sum, wpm) => sum + wpm, 0) / allWPMs.length;

            return {
              documents: {
                ...state.documents,
                [documentId]: newDocStats,
              },
              global: newGlobal,
            };
          });

          // Check achievements after session end
          get().checkAchievements();
        },

        recordDocumentComplete: (documentId) => {
          set((state) => {
            const docStats = state.documents[documentId];
            if (!docStats) return state;

            return {
              documents: {
                ...state.documents,
                [documentId]: {
                  ...docStats,
                  timesCompleted: docStats.timesCompleted + 1,
                },
              },
              global: {
                ...state.global,
                documentsCompleted: state.global.documentsCompleted + 1,
              },
            };
          });

          get().checkAchievements();
        },

        // ========================================
        // Goals
        // ========================================

        updateGoals: (newGoals) => {
          set((state) => {
            const goals = { ...state.goals, ...newGoals };
            const todayReading = getOrCreateTodayReading(state.dailyReadings, goals);
            const weeklyReadings = getLastNDaysReadings(state.dailyReadings, 7);
            const goalProgress = calculateGoalProgress(
              todayReading,
              weeklyReadings,
              goals,
              state.goalProgress.currentWPM
            );

            return { goals, goalProgress };
          });
        },

        // ========================================
        // Queries
        // ========================================

        getDocumentStats: (documentId) => {
          return get().documents[documentId] ?? null;
        },

        getDailyReadings: (days) => {
          return getLastNDaysReadings(get().dailyReadings, days);
        },

        getWeeklyStats: () => {
          const state = get();
          const weekStart = getWeekStart(new Date());
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekEnd.getDate() + 6);

          const weeklyReadings = state.dailyReadings.filter((dr) => {
            const date = new Date(dr.date);
            return date >= weekStart && date <= weekEnd;
          });

          const wordsRead = weeklyReadings.reduce((sum, dr) => sum + dr.wordsRead, 0);
          const readingTime = weeklyReadings.reduce(
            (sum, dr) => sum + dr.readingTime,
            0
          );
          const activeDays = weeklyReadings.filter((dr) => dr.sessions > 0).length;
          const averageWPM =
            weeklyReadings.length > 0
              ? weeklyReadings.reduce((sum, dr) => sum + dr.averageWPM, 0) /
                weeklyReadings.length
              : 0;

          return {
            weekStart,
            weekEnd,
            wordsRead,
            readingTime,
            averageDailyTime: activeDays > 0 ? readingTime / activeDays : 0,
            activeDays,
            averageWPM,
            dailyBreakdown: weeklyReadings,
          };
        },

        getMonthlyStats: (month, year) => {
          const now = new Date();
          const targetMonth = month ?? now.getMonth() + 1;
          const targetYear = year ?? now.getFullYear();

          const state = get();
          const monthlyReadings = state.dailyReadings.filter((dr) => {
            const date = new Date(dr.date);
            return (
              date.getMonth() + 1 === targetMonth && date.getFullYear() === targetYear
            );
          });

          const wordsRead = monthlyReadings.reduce(
            (sum, dr) => sum + dr.wordsRead,
            0
          );
          const readingTime = monthlyReadings.reduce(
            (sum, dr) => sum + dr.readingTime,
            0
          );
          const activeDays = monthlyReadings.filter((dr) => dr.sessions > 0).length;
          const documentsCompleted = monthlyReadings.reduce(
            (count, dr) => count + (dr.goalMet ? 1 : 0),
            0
          );
          const averageWPM =
            monthlyReadings.length > 0
              ? monthlyReadings.reduce((sum, dr) => sum + dr.averageWPM, 0) /
                monthlyReadings.length
              : 0;
          const bestWPM = Math.max(
            0,
            ...monthlyReadings.map((dr) => dr.averageWPM)
          );

          return {
            month: targetMonth,
            year: targetYear,
            wordsRead,
            readingTime,
            activeDays,
            documentsCompleted,
            averageWPM,
            bestWPM,
            weeklyBreakdown: [], // Could be computed if needed
          };
        },

        getChartData: (range) => {
          const state = get();
          let readings: DailyReading[];

          if (range === 'today') {
            readings = getLastNDaysReadings(state.dailyReadings, 1);
          } else if (range === 'week') {
            readings = getLastNDaysReadings(state.dailyReadings, 7);
          } else if (range === 'month') {
            readings = getLastNDaysReadings(state.dailyReadings, 30);
          } else if (range === 'year') {
            readings = getLastNDaysReadings(state.dailyReadings, 365);
          } else if (range === 'all-time') {
            readings = state.dailyReadings;
          } else {
            readings = state.dailyReadings.filter((dr) => {
              const date = new Date(dr.date);
              return date >= range.start && date <= range.end;
            });
          }

          return readings.map((dr) => ({
            label: dr.date,
            value: dr.wordsRead,
            secondaryValue: dr.averageWPM,
            metadata: {
              sessions: dr.sessions,
              readingTime: dr.readingTime,
            },
          }));
        },

        // ========================================
        // Achievements
        // ========================================

        checkAchievements: () => {
          set((state) => {
            const global = state.global;
            const updatedAchievements = state.achievements.map((achievement) => {
              if (achievement.earned) return achievement;

              let currentValue = 0;

              switch (achievement.category) {
                case 'words':
                  currentValue = global.totalWordsRead;
                  break;
                case 'speed':
                  currentValue = global.personalBestWPM;
                  break;
                case 'time':
                  currentValue = global.totalReadingTime;
                  break;
                case 'streak':
                  currentValue = global.longestStreak;
                  break;
                case 'documents':
                  currentValue = global.documentsCompleted;
                  break;
              }

              const progress = Math.min(
                100,
                (currentValue / achievement.threshold) * 100
              );
              const earned = currentValue >= achievement.threshold;

              return {
                ...achievement,
                progress,
                earned,
                earnedAt: earned ? new Date() : undefined,
              };
            });

            return { achievements: updatedAchievements };
          });
        },

        getAchievementsByCategory: (category) => {
          return get().achievements.filter((a) => a.category === category);
        },

        // ========================================
        // Import/Export
        // ========================================

        exportStats: () => {
          const state = get();
          return {
            version: 1,
            exportedAt: new Date(),
            global: state.global,
            documents: state.documents,
            dailyReadings: state.dailyReadings,
            goals: state.goals,
            achievements: state.achievements,
          };
        },

        importStats: (stats) => {
          set({
            global: stats.global,
            documents: stats.documents,
            dailyReadings: stats.dailyReadings,
            goals: stats.goals,
            achievements: stats.achievements,
          });
        },

        // ========================================
        // Reset
        // ========================================

        resetDailyStats: () => {
          set((state) => ({
            dailyReadings: state.dailyReadings.filter(
              (dr) => dr.date !== getTodayString()
            ),
            goalProgress: defaultGoalProgress,
          }));
        },

        clearAllStats: () => {
          set({
            global: { ...defaultGlobalStats, trackingSince: new Date() },
            documents: {},
            dailyReadings: [],
            goals: defaultGoals,
            goalProgress: defaultGoalProgress,
            achievements: achievementDefinitions.map((a) => ({
              ...a,
              earned: false,
              progress: 0,
            })),
          });
        },
      }),
      {
        name: 'rpdf:stats',
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({
          global: state.global,
          documents: state.documents,
          dailyReadings: state.dailyReadings,
          goals: state.goals,
          achievements: state.achievements,
        }),
      }
    ),
    { name: 'stats-store' }
  )
);

// ============================================================================
// Selectors
// ============================================================================

/**
 * Get global stats
 */
export const selectGlobalStats = (state: StatsStore): GlobalStats => state.global;

/**
 * Get goal progress
 */
export const selectGoalProgress = (state: StatsStore): GoalProgress =>
  state.goalProgress;

/**
 * Get current streak
 */
export const selectCurrentStreak = (state: StatsStore): number =>
  state.global.currentStreak;

/**
 * Get total words read
 */
export const selectTotalWordsRead = (state: StatsStore): number =>
  state.global.totalWordsRead;

/**
 * Get personal best WPM
 */
export const selectPersonalBestWPM = (state: StatsStore): number =>
  state.global.personalBestWPM;

/**
 * Get earned achievements count
 */
export const selectEarnedAchievementsCount = (state: StatsStore): number =>
  state.achievements.filter((a) => a.earned).length;

/**
 * Get recent achievements
 */
export const selectRecentAchievements = (state: StatsStore): Achievement[] =>
  state.achievements
    .filter((a) => a.earned && a.earnedAt)
    .sort((a, b) => (b.earnedAt?.getTime() ?? 0) - (a.earnedAt?.getTime() ?? 0))
    .slice(0, 5);

// ============================================================================
// Exports
// ============================================================================

export { defaultGoals, defaultGlobalStats };
