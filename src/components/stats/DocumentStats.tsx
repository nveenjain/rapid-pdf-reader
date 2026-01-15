"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";
import type { DocumentStats as DocumentStatsType } from "@/types/stats";
import {
  formatDurationSeconds,
  formatNumber,
  formatPercentage,
  formatRelativeDate,
} from "@/lib/utils/format";

interface DocumentStatsProps {
  stats: DocumentStatsType;
  className?: string;
}

/**
 * Stat item component for consistent styling
 */
interface StatItemProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: React.ReactNode;
  highlight?: boolean;
}

function StatItem({ label, value, subValue, icon, highlight }: StatItemProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 p-3 rounded-lg",
        highlight ? "bg-primary/10" : "bg-muted/50"
      )}
    >
      <div className="flex items-center gap-2">
        {icon && (
          <span className="text-muted-foreground w-4 h-4">{icon}</span>
        )}
        <span className="text-xs text-muted-foreground uppercase tracking-wide">
          {label}
        </span>
      </div>
      <div className="flex items-baseline gap-2">
        <span
          className={cn(
            "text-xl font-semibold",
            highlight && "text-primary"
          )}
        >
          {value}
        </span>
        {subValue && (
          <span className="text-xs text-muted-foreground">{subValue}</span>
        )}
      </div>
    </div>
  );
}

/**
 * Display statistics for current document:
 * - Total time
 * - Sessions count
 * - Words read
 * - Average WPM
 * - Completion percentage
 */
export function DocumentStats({ stats, className }: DocumentStatsProps) {
  const completionPercentage =
    stats.totalWords > 0
      ? Math.round((stats.wordsRead / stats.totalWords) * 100)
      : 0;

  const isComplete = completionPercentage >= 100;

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">
          Document Statistics
        </h3>
        {isComplete && (
          <span className="text-xs bg-green-500/20 text-green-600 px-2 py-0.5 rounded-full">
            Completed
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-medium">
            {formatPercentage(completionPercentage)}
          </span>
        </div>
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full transition-all duration-300",
              isComplete ? "bg-green-500" : "bg-primary"
            )}
            style={{ width: `${Math.min(100, completionPercentage)}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{formatNumber(stats.wordsRead)} words read</span>
          <span>{formatNumber(stats.totalWords)} total</span>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-2">
        <StatItem
          label="Total Time"
          value={formatDurationSeconds(stats.totalReadingTime)}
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

        <StatItem
          label="Sessions"
          value={formatNumber(stats.sessionCount)}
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
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          }
        />

        <StatItem
          label="Avg Speed"
          value={formatNumber(Math.round(stats.averageWPM))}
          subValue="WPM"
          highlight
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
              <path d="M12 20V10" />
              <path d="M18 20V4" />
              <path d="M6 20v-4" />
            </svg>
          }
        />

        <StatItem
          label="Best Speed"
          value={formatNumber(Math.round(stats.fastestWPM))}
          subValue="WPM"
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
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          }
        />
      </div>

      {/* Additional info */}
      <div className="pt-2 border-t border-border">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Times completed: {stats.timesCompleted}</span>
          <span>Last read: {formatRelativeDate(stats.lastRead)}</span>
        </div>
      </div>
    </div>
  );
}
