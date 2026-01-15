"use client";

import * as Progress from "@radix-ui/react-progress";

interface WarmupIndicatorProps {
  progress: number;
  currentWPM: number;
  targetWPM: number;
}

/**
 * Shows warm-up progress during speed ramp-up phase.
 * Displays a progress bar and current/target WPM values.
 */
export function WarmupIndicator({
  progress,
  currentWPM,
  targetWPM,
}: WarmupIndicatorProps) {
  // Clamp progress between 0 and 1
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const percentComplete = Math.round(clampedProgress * 100);

  return (
    <div
      className="flex flex-col gap-2 rounded-lg bg-muted/50 px-4 py-3"
      role="region"
      aria-label="Warm-up progress"
    >
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-muted-foreground">
          Warming up...
        </span>
        <span className="tabular-nums text-muted-foreground">
          {percentComplete}%
        </span>
      </div>

      <Progress.Root
        className="relative h-2 w-full overflow-hidden rounded-full bg-secondary"
        value={clampedProgress * 100}
      >
        <Progress.Indicator
          className="h-full bg-primary transition-transform duration-200 ease-out"
          style={{ transform: `translateX(-${100 - percentComplete}%)` }}
        />
      </Progress.Root>

      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          Current:{" "}
          <span className="font-semibold tabular-nums text-foreground">
            {Math.round(currentWPM)} WPM
          </span>
        </span>
        <span className="text-muted-foreground">
          Target:{" "}
          <span className="font-semibold tabular-nums text-foreground">
            {Math.round(targetWPM)} WPM
          </span>
        </span>
      </div>
    </div>
  );
}

export default WarmupIndicator;
