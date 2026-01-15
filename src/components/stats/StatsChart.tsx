"use client";

import * as React from "react";
import { useMemo } from "react";
import { cn } from "@/lib/utils/cn";
import { useStatistics } from "@/hooks/useStatistics";
import { formatNumber } from "@/lib/utils/format";

interface StatsChartProps {
  /** Number of days to display (default: 7) */
  days?: number;
  /** Chart height in pixels (default: 120) */
  height?: number;
  className?: string;
}

/**
 * Simple bar chart showing reading time per day.
 * Last 7 days by default.
 */
export function StatsChart({
  days = 7,
  height = 120,
  className,
}: StatsChartProps) {
  const { getChartData } = useStatistics();

  const chartData = useMemo(() => getChartData(days), [getChartData, days]);

  // Find max value for scaling
  const maxValue = useMemo(() => {
    const max = Math.max(...chartData.map((d) => d.value), 1);
    // Round up to nice number
    if (max <= 10) return 10;
    if (max <= 30) return 30;
    if (max <= 60) return 60;
    return Math.ceil(max / 30) * 30;
  }, [chartData]);

  // Calculate bar dimensions
  const barPadding = 2; // percentage

  // Check if there's any data
  const hasData = chartData.some((d) => d.value > 0);

  return (
    <div className={cn("space-y-2", className)}>
      {/* Chart header */}
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Reading Activity
        </h4>
        <span className="text-xs text-muted-foreground">
          Last {days} days
        </span>
      </div>

      {/* Chart container */}
      <div
        className="relative bg-muted/30 rounded-lg p-3"
        style={{ height: `${height}px` }}
      >
        {!hasData ? (
          // Empty state
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-8 h-8 mx-auto text-muted-foreground/50 mb-2"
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
              <p className="text-xs text-muted-foreground">
                No reading activity yet
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Y-axis labels */}
            <div className="absolute left-0 top-0 bottom-6 w-8 flex flex-col justify-between text-right pr-1">
              <span className="text-[10px] text-muted-foreground">
                {maxValue}m
              </span>
              <span className="text-[10px] text-muted-foreground">
                {Math.round(maxValue / 2)}m
              </span>
              <span className="text-[10px] text-muted-foreground">0</span>
            </div>

            {/* Chart area */}
            <div className="absolute left-10 right-2 top-0 bottom-6">
              {/* Grid lines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                <div className="border-b border-border/30" />
                <div className="border-b border-border/30" />
                <div className="border-b border-border/30" />
              </div>

              {/* Bars */}
              <div className="relative h-full flex items-end">
                {chartData.map((data, index) => {
                  const barHeight =
                    data.value > 0
                      ? Math.max(4, (data.value / maxValue) * 100)
                      : 0;

                  const isToday = index === chartData.length - 1;

                  return (
                    <div
                      key={data.label}
                      className="flex-1 flex flex-col items-center group"
                      style={{
                        paddingLeft: `${barPadding}%`,
                        paddingRight: `${barPadding}%`,
                      }}
                    >
                      {/* Tooltip */}
                      <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                        <div className="bg-popover text-popover-foreground text-xs rounded-md px-2 py-1 shadow-md whitespace-nowrap">
                          <div className="font-medium">
                            {Math.round(data.value)} min
                          </div>
                          <div className="text-muted-foreground">
                            {formatNumber(data.secondaryValue ?? 0)} words
                          </div>
                        </div>
                      </div>

                      {/* Bar */}
                      <div
                        className={cn(
                          "w-full rounded-t-sm transition-all duration-200",
                          isToday ? "bg-primary" : "bg-primary/60",
                          "group-hover:bg-primary"
                        )}
                        style={{
                          height: `${barHeight}%`,
                          minHeight: data.value > 0 ? "4px" : "0",
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* X-axis labels */}
            <div className="absolute left-10 right-2 bottom-0 h-6 flex">
              {chartData.map((data, index) => {
                const isToday = index === chartData.length - 1;

                return (
                  <div
                    key={`label-${data.label}`}
                    className="flex-1 flex justify-center items-center"
                  >
                    <span
                      className={cn(
                        "text-[10px]",
                        isToday
                          ? "text-primary font-medium"
                          : "text-muted-foreground"
                      )}
                    >
                      {data.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Summary stats */}
      {hasData && (
        <div className="flex justify-between text-xs text-muted-foreground px-1">
          <span>
            Total:{" "}
            {formatNumber(
              Math.round(chartData.reduce((sum, d) => sum + d.value, 0))
            )}{" "}
            min
          </span>
          <span>
            Avg:{" "}
            {formatNumber(
              Math.round(
                chartData.reduce((sum, d) => sum + d.value, 0) / days
              )
            )}{" "}
            min/day
          </span>
        </div>
      )}
    </div>
  );
}
