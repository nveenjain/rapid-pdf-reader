"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { X, FileText } from "lucide-react";

interface TabProps {
  hash: string;
  title: string;
  isActive: boolean;
  onClose: () => void;
  onClick: () => void;
}

/**
 * Individual tab component for document tabs.
 * Shows document title with close button on hover/active.
 */
export function Tab({ hash, title, isActive, onClose, onClick }: TabProps) {
  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClose();
  };

  // Handle middle-click to close
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1) {
      // Middle click
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      role="tab"
      aria-selected={isActive}
      tabIndex={isActive ? 0 : -1}
      data-hash={hash}
      onClick={onClick}
      onMouseDown={handleMouseDown}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        } else if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          onClose();
        }
      }}
      className={cn(
        "group relative flex items-center gap-2 px-3 py-2 cursor-pointer",
        "border-r border-border min-w-[120px] max-w-[200px]",
        "transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        isActive
          ? "bg-background text-foreground"
          : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      {/* Document icon */}
      <FileText className="w-4 h-4 flex-shrink-0 text-muted-foreground" />

      {/* Title */}
      <span className="truncate text-sm font-medium flex-1" title={title}>
        {title}
      </span>

      {/* Close button */}
      <button
        type="button"
        onClick={handleClose}
        aria-label={`Close ${title}`}
        className={cn(
          "flex-shrink-0 p-0.5 rounded-sm",
          "opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity",
          "hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isActive && "opacity-60"
        )}
      >
        <X className="w-3 h-3" />
      </button>

      {/* Active indicator */}
      {isActive && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
      )}
    </div>
  );
}
