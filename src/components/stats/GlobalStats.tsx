"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { useStatistics } from "@/hooks/useStatistics";
import {
  formatDurationSeconds,
  formatNumber,
  formatNumberCompact,
  formatDate,
  formatRelativeDate,
} from "@/lib/utils/format";

interface GlobalStatsProps {
  className?: string;
}

/**
 * Large stat display for hero metrics
 */
interface HeroStatProps {
  label: string;
  value: string | number;
  subLabel?: string;
  icon: React.ReactNode;
}

function HeroStat({ label, value, subLabel, icon }: HeroStatProps) {
  return (
    <div className="flex flex-col items-center text-center p-4 rounded-xl bg-gradient-to-b from-muted/50 to-muted/30">
      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mb-2">
        <span className="w-5 h-5 text-primary">{icon}</span>
      </div>
      <span className="text-2xl font-bold">{value}</span>
      <span className="text-xs text-muted-foreground uppercase tracking-wide">
        {label}
      </span>
      {subLabel && (
        <span className="text-[10px] text-muted-foreground mt-1">
          {subLabel}
        </span>
      )}
    </div>
  );
}

/**
 * Small stat item
 */
interface StatRowProps {
  label: string;
  value: string | number;
  highlight?: boolean;
}

function StatRow({ label, value, highlight }: StatRowProps) {
  return (
    <div className="flex justify-between items-center py-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span
        className={cn(
          "text-sm font-medium",
          highlight && "text-primary"
        )}
      >
        {value}
      </span>
    </div>
  );
}

/**
 * Display global statistics:
 * - Documents read
 * - Total reading time
 * - Total words
 * - Max WPM achieved
 * - Current streak
 */
export function GlobalStats({ className }: GlobalStatsProps) {
  const { globalStats } = useStatistics();

  const {
    totalDocuments,
    documentsCompleted,
    totalWordsRead,
    totalReadingTime,
    overallAverageWPM,
    personalBestWPM,
    personalBestDocument,
    personalBestDate,
    totalSessions,
    averageSessionDuration,
    longestSession,
    currentStreak,
    longestStreak,
    trackingSince,
    lastActivity,
  } = globalStats;

  return (
    <div className={cn("space-y-6", className)}>
      {/* Hero stats */}
      <div className="grid grid-cols-2 gap-3">
        <HeroStat
          label="Documents"
          value={totalDocuments}
          subLabel={`${documentsCompleted} completed`}
          icon={
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          }
        />

        <HeroStat
          label="Total Time"
          value={formatDurationSeconds(totalReadingTime)}
          subLabel={`${totalSessions} sessions`}
          icon={
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          }
        />

        <HeroStat
          label="Words Read"
          value={formatNumberCompact(totalWordsRead)}
          icon={
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
          }
        />

        <HeroStat
          label="Current Streak"
          value={`${currentStreak} day${currentStreak !== 1 ? "s" : ""}`}
          subLabel={`Best: ${longestStreak} days`}
          icon={
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
            </svg>
          }
        />
      </div>

      {/* Speed stats */}
      <div className="bg-muted/30 rounded-lg p-4 space-y-1">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
          Reading Speed
        </h4>
        <StatRow
          label="Average WPM"
          value={`${formatNumber(Math.round(overallAverageWPM))} WPM`}
        />
        <StatRow
          label="Personal Best"
          value={`${formatNumber(Math.round(personalBestWPM))} WPM`}
          highlight
        />
        {personalBestDocument && (
          <div className="pt-2 mt-2 border-t border-border/50">
            <span className="text-[10px] text-muted-foreground">
              Best achieved{" "}
              {personalBestDate
                ? formatRelativeDate(personalBestDate)
                : "recently"}
            </span>
          </div>
        )}
      </div>

      {/* Session stats */}
      <div className="bg-muted/30 rounded-lg p-4 space-y-1">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
          Session Details
        </h4>
        <StatRow
          label="Total Sessions"
          value={formatNumber(totalSessions)}
        />
        <StatRow
          label="Avg. Session"
          value={formatDurationSeconds(averageSessionDuration)}
        />
        <StatRow
          label="Longest Session"
          value={formatDurationSeconds(longestSession)}
        />
      </div>

      {/* Footer */}
      <div className="text-center text-[10px] text-muted-foreground pt-2 border-t border-border">
        <p>Tracking since {formatDate(trackingSince)}</p>
        {lastActivity && (
          <p className="mt-1">
            Last activity: {formatRelativeDate(lastActivity)}
          </p>
        )}
      </div>
    </div>
  );
}
