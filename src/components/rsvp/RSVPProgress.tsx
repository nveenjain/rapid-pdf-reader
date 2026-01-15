"use client";

import { useCallback, useState, useRef, useMemo } from "react";
import * as Progress from "@radix-ui/react-progress";
import { cn } from "@/lib/utils/cn";

interface RSVPProgressProps {
  /** Current word index */
  current: number;
  /** Total words */
  total: number;
  /** Callback when user clicks to seek */
  onSeek?: (index: number) => void;
}

/**
 * Progress bar showing reading position.
 * Clickable to seek to different position.
 */
export function RSVPProgress({ current, total, onSeek }: RSVPProgressProps) {
  const [hoverPosition, setHoverPosition] = useState<number | null>(null);
  const [isHovering, setIsHovering] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);

  // Calculate percentage complete
  const percentComplete = useMemo(() => {
    if (total <= 0) return 0;
    return Math.min(100, Math.round((current / total) * 100));
  }, [current, total]);

  // Calculate the actual progress value (slightly different from percentage for display)
  const progressValue = useMemo(() => {
    if (total <= 0) return 0;
    // Add 1 to current because we want to show "read X words" (1-indexed for display)
    return Math.min(100, ((current + 1) / total) * 100);
  }, [current, total]);

  // Format number with commas for display
  const formatNumber = useCallback((num: number): string => {
    return num.toLocaleString();
  }, []);

  // Calculate index from mouse position
  const calculateIndexFromPosition = useCallback(
    (clientX: number): number => {
      if (!progressRef.current || total <= 0) return 0;

      const rect = progressRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, x / rect.width));
      return Math.round(percentage * (total - 1));
    },
    [total]
  );

  // Handle mouse move for hover preview
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      const index = calculateIndexFromPosition(e.clientX);
      setHoverPosition(index);
    },
    [calculateIndexFromPosition]
  );

  // Handle click to seek
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (!onSeek || total <= 0) return;

      const index = calculateIndexFromPosition(e.clientX);
      onSeek(index);
    },
    [onSeek, total, calculateIndexFromPosition]
  );

  // Handle keyboard navigation on progress bar
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!onSeek || total <= 0) return;

      let newIndex = current;
      const step = Math.max(1, Math.floor(total / 100)); // 1% steps

      switch (e.key) {
        case "ArrowLeft":
          newIndex = Math.max(0, current - step);
          break;
        case "ArrowRight":
          newIndex = Math.min(total - 1, current + step);
          break;
        case "Home":
          newIndex = 0;
          break;
        case "End":
          newIndex = total - 1;
          break;
        default:
          return;
      }

      e.preventDefault();
      onSeek(newIndex);
    },
    [onSeek, current, total]
  );

  // Calculate hover percentage for tooltip positioning
  const hoverPercentage = useMemo(() => {
    if (hoverPosition === null || total <= 0) return 0;
    return (hoverPosition / (total - 1)) * 100;
  }, [hoverPosition, total]);

  const isSeekable = typeof onSeek === "function" && total > 0;

  return (
    <div
      className="flex flex-col gap-2"
      role="region"
      aria-label="Reading progress"
    >
      {/* Progress bar container */}
      <div
        ref={progressRef}
        className={cn(
          "relative w-full",
          isSeekable && "cursor-pointer"
        )}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => {
          setIsHovering(false);
          setHoverPosition(null);
        }}
        onMouseMove={handleMouseMove}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        tabIndex={isSeekable ? 0 : undefined}
        role={isSeekable ? "slider" : "progressbar"}
        aria-valuenow={current}
        aria-valuemin={0}
        aria-valuemax={total - 1}
        aria-valuetext={`${formatNumber(current + 1)} of ${formatNumber(total)} words (${percentComplete}%)`}
      >
        {/* Main progress bar */}
        <Progress.Root
          className={cn(
            "relative h-2 w-full overflow-hidden rounded-full bg-secondary",
            isSeekable && "hover:h-3 transition-all duration-150"
          )}
          value={progressValue}
        >
          <Progress.Indicator
            className="h-full bg-primary transition-transform duration-200 ease-out"
            style={{ transform: `translateX(-${100 - progressValue}%)` }}
          />
        </Progress.Root>

        {/* Hover indicator and tooltip */}
        {isHovering && hoverPosition !== null && isSeekable && (
          <>
            {/* Hover position indicator */}
            <div
              className="absolute top-0 h-full w-0.5 bg-foreground/50 pointer-events-none"
              style={{ left: `${hoverPercentage}%` }}
            />

            {/* Hover tooltip */}
            <div
              className={cn(
                "absolute -top-8 px-2 py-1 rounded bg-popover text-popover-foreground",
                "text-xs font-medium shadow-md pointer-events-none",
                "transform -translate-x-1/2 whitespace-nowrap"
              )}
              style={{ left: `${hoverPercentage}%` }}
            >
              {formatNumber(hoverPosition + 1)} / {formatNumber(total)}
              <span className="ml-1 text-muted-foreground">
                ({Math.round((hoverPosition / (total - 1)) * 100)}%)
              </span>
            </div>
          </>
        )}
      </div>

      {/* Progress info */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        {/* Word count */}
        <span className="tabular-nums">
          {formatNumber(current + 1)} / {formatNumber(total)} words
        </span>

        {/* Percentage */}
        <span className="tabular-nums font-medium text-foreground">
          {percentComplete}%
        </span>
      </div>
    </div>
  );
}

export default RSVPProgress;
