"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { useResizable } from "@/hooks/useResizable";
import { GripVertical } from "lucide-react";

interface SplitPanelProps {
  leftPanel: React.ReactNode;
  rightPanel: React.ReactNode;
  defaultRatio?: number;
  minLeftWidth?: number;
  minRightWidth?: number;
  className?: string;
}

/**
 * Resizable horizontal split panel.
 * - Draggable divider
 * - Double-click to collapse
 * - Preset ratios (30/70, 50/50, 70/30)
 * - Persists ratio
 */
export function SplitPanel({
  leftPanel,
  rightPanel,
  defaultRatio = 0.5,
  minLeftWidth = 200,
  minRightWidth = 300,
  className,
}: SplitPanelProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = React.useState(0);

  // Calculate min ratios based on pixel constraints
  const minLeftRatio = containerWidth > 0 ? minLeftWidth / containerWidth : 0.2;
  const minRightRatio = containerWidth > 0 ? minRightWidth / containerWidth : 0.2;

  const {
    ratio,
    isDragging,
    handleMouseDown,
    handleDoubleClick,
    presetRatios,
    applyPreset,
  } = useResizable(defaultRatio, {
    minLeftRatio: Math.max(0.1, minLeftRatio),
    minRightRatio: Math.max(0.1, minRightRatio),
    persist: true,
  });

  // Track container width for min width calculations
  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateWidth = () => {
      setContainerWidth(container.offsetWidth);
    };

    updateWidth();

    const resizeObserver = new ResizeObserver(updateWidth);
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  const leftWidth = `${ratio * 100}%`;
  const rightWidth = `${(1 - ratio) * 100}%`;

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex h-full w-full relative",
        isDragging && "select-none cursor-col-resize",
        className
      )}
    >
      {/* Left Panel */}
      <div
        className="h-full overflow-hidden"
        style={{ width: leftWidth }}
      >
        {leftPanel}
      </div>

      {/* Divider */}
      <div
        className={cn(
          "relative flex-shrink-0 w-1 group cursor-col-resize",
          "bg-border hover:bg-primary/50 transition-colors",
          isDragging && "bg-primary"
        )}
        onMouseDown={handleMouseDown}
        onDoubleClick={handleDoubleClick}
        role="separator"
        aria-orientation="vertical"
        aria-valuenow={Math.round(ratio * 100)}
        tabIndex={0}
        onKeyDown={(e) => {
          // Keyboard accessibility for resizing
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            applyPreset(Math.max(0.1, ratio - 0.05));
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            applyPreset(Math.min(0.9, ratio + 0.05));
          }
        }}
      >
        {/* Drag handle indicator */}
        <div
          className={cn(
            "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
            "flex items-center justify-center",
            "w-4 h-8 rounded bg-muted border opacity-0 group-hover:opacity-100 transition-opacity",
            isDragging && "opacity-100"
          )}
        >
          <GripVertical className="w-3 h-3 text-muted-foreground" />
        </div>

        {/* Preset ratio buttons (shown on hover) */}
        <div
          className={cn(
            "absolute top-2 left-1/2 -translate-x-1/2 z-10",
            "flex flex-col gap-1 p-1 rounded-md bg-popover border shadow-md",
            "opacity-0 group-hover:opacity-100 transition-opacity",
            isDragging && "opacity-0"
          )}
        >
          {presetRatios.map((preset) => (
            <button
              key={preset.value}
              onClick={(e) => {
                e.stopPropagation();
                applyPreset(preset.value);
              }}
              className={cn(
                "px-2 py-0.5 text-xs rounded whitespace-nowrap",
                "hover:bg-accent hover:text-accent-foreground transition-colors",
                Math.abs(ratio - preset.value) < 0.05 && "bg-accent text-accent-foreground"
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Right Panel */}
      <div
        className="h-full overflow-hidden"
        style={{ width: rightWidth }}
      >
        {rightPanel}
      </div>

      {/* Overlay during drag to prevent iframe interaction issues */}
      {isDragging && (
        <div className="absolute inset-0 z-50" />
      )}
    </div>
  );
}
