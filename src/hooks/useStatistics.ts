"use client";

import { useCallback, useMemo } from "react";
import { useStatsStore } from "@/stores/statsStore";
import { useProgressStore } from "@/stores/progressStore";
import type {
  DocumentStats,
  GlobalStats,
  DailyReading,
  GoalProgress,
  ChartDataPoint,
} from "@/types/stats";

/**
 * Statistics data and helpers
 */
interface UseStatisticsReturn {
  // Global stats
  globalStats: GlobalStats;

  // Goal tracking
  goalProgress: GoalProgress;

  // Document-specific
  getDocumentStats: (documentId: string) => DocumentStats | null;
  getCurrentDocumentStats: () => DocumentStats | null;

  // Daily readings
  getDailyReadings: (days: number) => DailyReading[];
  getChartData: (days: number) => ChartDataPoint[];

  // Actions
  recordReading: (
    documentId: string,
    wordsRead: number,
    durationSeconds: number,
    averageWPM: number
  ) => void;

  // Derived values
  todayReading: DailyReading | null;
  weeklyStats: {
    totalWords: number;
    totalTime: number;
    averageWPM: number;
    activeDays: number;
  };
}

/**
 * Hook for tracking and calculating statistics.
 * Provides access to global stats, document stats, and goal progress.
 */
export function useStatistics(): UseStatisticsReturn {
  const {
    global: globalStats,
    goalProgress,
    documents: _documentStats,
    dailyReadings,
    recordReading: storeRecordReading,
    getDocumentStats: storeGetDocumentStats,
    getDailyReadings: storeGetDailyReadings,
  } = useStatsStore();

  const { activeSession } = useProgressStore();

  // Get stats for a specific document
  const getDocumentStats = useCallback(
    (documentId: string): DocumentStats | null => {
      return storeGetDocumentStats(documentId);
    },
    [storeGetDocumentStats]
  );

  // Get stats for the current document being read
  const getCurrentDocumentStats = useCallback((): DocumentStats | null => {
    if (!activeSession) return null;
    return storeGetDocumentStats(activeSession.documentId);
  }, [activeSession, storeGetDocumentStats]);

  // Get daily readings for the last N days
  const getDailyReadings = useCallback(
    (days: number): DailyReading[] => {
      return storeGetDailyReadings(days);
    },
    [storeGetDailyReadings]
  );

  // Convert daily readings to chart data points
  const getChartData = useCallback(
    (days: number): ChartDataPoint[] => {
      const readings = storeGetDailyReadings(days);
      const result: ChartDataPoint[] = [];

      // Create a map of existing readings by date
      const readingsByDate = new Map<string, DailyReading>();
      for (const reading of readings) {
        readingsByDate.set(reading.date, reading);
      }

      // Generate data points for each day
      const today = new Date();
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);

        const dateStr = date.toISOString().split("T")[0];
        const reading = readingsByDate.get(dateStr);

        const dayLabel = date.toLocaleDateString("en-US", { weekday: "short" });

        result.push({
          label: dayLabel,
          value: reading ? reading.readingTime / 60 : 0, // Convert to minutes
          secondaryValue: reading?.wordsRead ?? 0,
          metadata: {
            date: dateStr,
            sessions: reading?.sessions ?? 0,
            averageWPM: reading?.averageWPM ?? 0,
          },
        });
      }

      return result;
    },
    [storeGetDailyReadings]
  );

  // Record reading activity
  const recordReading = useCallback(
    (
      documentId: string,
      wordsRead: number,
      durationSeconds: number,
      averageWPM: number
    ) => {
      storeRecordReading(documentId, wordsRead, durationSeconds, averageWPM);
    },
    [storeRecordReading]
  );

  // Get today's reading
  const todayReading = useMemo((): DailyReading | null => {
    const today = new Date().toISOString().split("T")[0];
    return dailyReadings.find((dr) => dr.date === today) ?? null;
  }, [dailyReadings]);

  // Calculate weekly stats
  const weeklyStats = useMemo(() => {
    const weekReadings = storeGetDailyReadings(7);

    const totalWords = weekReadings.reduce((sum, dr) => sum + dr.wordsRead, 0);
    const totalTime = weekReadings.reduce(
      (sum, dr) => sum + dr.readingTime,
      0
    );
    const activeDays = weekReadings.filter((dr) => dr.sessions > 0).length;

    const wpms = weekReadings
      .filter((dr) => dr.averageWPM > 0)
      .map((dr) => dr.averageWPM);
    const averageWPM =
      wpms.length > 0
        ? Math.round(wpms.reduce((sum, wpm) => sum + wpm, 0) / wpms.length)
        : 0;

    return {
      totalWords,
      totalTime,
      averageWPM,
      activeDays,
    };
  }, [storeGetDailyReadings]);

  return {
    globalStats,
    goalProgress,
    getDocumentStats,
    getCurrentDocumentStats,
    getDailyReadings,
    getChartData,
    recordReading,
    todayReading,
    weeklyStats,
  };
}
