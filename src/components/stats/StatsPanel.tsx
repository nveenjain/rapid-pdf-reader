"use client";

import * as React from "react";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DocumentStats } from "./DocumentStats";
import { GlobalStats } from "./GlobalStats";
import { StatsChart } from "./StatsChart";
import { useStatistics } from "@/hooks/useStatistics";
import { useReaderStore } from "@/stores/readerStore";

interface StatsPanelProps {
  className?: string;
  /** Default tab to show */
  defaultTab?: "document" | "global";
}

/**
 * Statistics dashboard showing:
 * - Document stats (current document)
 * - Global stats (all-time)
 * - Reading history chart
 */
export function StatsPanel({
  className,
  defaultTab = "document",
}: StatsPanelProps) {
  const [activeTab, setActiveTab] = useState(defaultTab);

  const { currentDocument } = useReaderStore();
  const { getDocumentStats, goalProgress, todayReading } = useStatistics();

  // Get stats for current document
  const documentStats = currentDocument
    ? getDocumentStats(currentDocument.id)
    : null;

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="text-sm font-semibold">Statistics</h2>

        {/* Today's summary badge */}
        {todayReading && todayReading.sessions > 0 && (
          <div className="flex items-center gap-1.5 text-xs bg-muted px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
            <span className="text-muted-foreground">
              {todayReading.sessions} session
              {todayReading.sessions !== 1 ? "s" : ""} today
            </span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "document" | "global")}
        className="flex-1 flex flex-col"
      >
        <TabsList className="mx-4 mt-3 grid w-auto grid-cols-2">
          <TabsTrigger value="document" className="text-xs">
            Document
          </TabsTrigger>
          <TabsTrigger value="global" className="text-xs">
            All Time
          </TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-y-auto">
          {/* Document Stats Tab */}
          <TabsContent value="document" className="p-4 m-0 space-y-6">
            {documentStats ? (
              <DocumentStats stats={documentStats} />
            ) : (
              <EmptyDocumentState />
            )}

            {/* Goal progress for current session */}
            <GoalProgressSection progress={goalProgress} />
          </TabsContent>

          {/* Global Stats Tab */}
          <TabsContent value="global" className="p-4 m-0 space-y-6">
            <GlobalStats />

            {/* Reading chart */}
            <StatsChart days={7} height={140} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

/**
 * Empty state when no document is loaded
 */
function EmptyDocumentState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-8 h-8 text-muted-foreground"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="12" y1="18" x2="12" y2="12" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
      </div>
      <h3 className="text-sm font-medium mb-1">No Document Open</h3>
      <p className="text-xs text-muted-foreground max-w-[200px]">
        Open a PDF document to view reading statistics
      </p>
    </div>
  );
}

/**
 * Goal progress section component
 */
interface GoalProgressSectionProps {
  progress: {
    dailyWords: number;
    dailyWordGoal: number;
    dailyWordProgress: number;
    dailyTime: number;
    dailyTimeGoal: number;
    dailyTimeProgress: number;
  };
}

function GoalProgressSection({ progress }: GoalProgressSectionProps) {
  const hasActivity =
    progress.dailyWords > 0 || progress.dailyTime > 0;

  return (
    <div className="space-y-3">
      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
        Today&apos;s Goals
      </h4>

      {/* Words goal */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Words</span>
          <span>
            {progress.dailyWords.toLocaleString()} /{" "}
            {progress.dailyWordGoal.toLocaleString()}
          </span>
        </div>
        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full transition-all duration-300 rounded-full",
              progress.dailyWordProgress >= 100
                ? "bg-green-500"
                : "bg-primary"
            )}
            style={{
              width: `${Math.min(100, progress.dailyWordProgress)}%`,
            }}
          />
        </div>
      </div>

      {/* Time goal */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Time</span>
          <span>
            {Math.round(progress.dailyTime)} / {progress.dailyTimeGoal} min
          </span>
        </div>
        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full transition-all duration-300 rounded-full",
              progress.dailyTimeProgress >= 100
                ? "bg-green-500"
                : "bg-primary"
            )}
            style={{
              width: `${Math.min(100, progress.dailyTimeProgress)}%`,
            }}
          />
        </div>
      </div>

      {/* Achievement badges */}
      {progress.dailyWordProgress >= 100 && progress.dailyTimeProgress >= 100 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <span className="text-xs bg-green-500/20 text-green-600 px-2 py-1 rounded-full flex items-center gap-1">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-3 h-3"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            Goals Complete!
          </span>
        </div>
      )}

      {!hasActivity && (
        <p className="text-[10px] text-muted-foreground text-center pt-2">
          Start reading to track your progress
        </p>
      )}
    </div>
  );
}
