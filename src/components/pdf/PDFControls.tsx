"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ZoomIn,
  ZoomOut,
  Maximize,
  Maximize2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface PDFControlsProps {
  /** Current zoom scale (1 = 100%) */
  scale: number;
  /** Callback when zoom changes */
  onScaleChange: (scale: number) => void;
  /** Current page number (1-indexed) */
  currentPage: number;
  /** Total number of pages */
  totalPages: number;
  /** Callback when page changes */
  onPageChange: (page: number) => void;
  /** Callback to fit document to width */
  onFitWidth?: () => void;
  /** Callback to fit entire page in view */
  onFitPage?: () => void;
  /** Optional additional class names */
  className?: string;
  /** Minimum allowed scale */
  minScale?: number;
  /** Maximum allowed scale */
  maxScale?: number;
}

/** Zoom step increment */
const ZOOM_STEP = 0.1;

/**
 * PDF viewer controls providing zoom and navigation functionality.
 *
 * Features:
 * - Zoom in/out buttons (50-200% range)
 * - Fit to width and fit to page buttons
 * - Page number input with validation
 * - Previous/next page navigation
 * - Total pages display
 */
export function PDFControls({
  scale,
  onScaleChange,
  currentPage,
  totalPages,
  onPageChange,
  onFitWidth,
  onFitPage,
  className,
  minScale = 0.5,
  maxScale = 2.0,
}: PDFControlsProps) {
  const [pageInput, setPageInput] = React.useState(String(currentPage));

  // Sync page input with current page when it changes externally
  React.useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  const handleZoomIn = React.useCallback(() => {
    const newScale = Math.min(scale + ZOOM_STEP, maxScale);
    onScaleChange(Math.round(newScale * 100) / 100);
  }, [scale, maxScale, onScaleChange]);

  const handleZoomOut = React.useCallback(() => {
    const newScale = Math.max(scale - ZOOM_STEP, minScale);
    onScaleChange(Math.round(newScale * 100) / 100);
  }, [scale, minScale, onScaleChange]);

  const handlePreviousPage = React.useCallback(() => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  }, [currentPage, onPageChange]);

  const handleNextPage = React.useCallback(() => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  }, [currentPage, totalPages, onPageChange]);

  const handlePageInputChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setPageInput(e.target.value);
    },
    []
  );

  const handlePageInputBlur = React.useCallback(() => {
    const parsed = parseInt(pageInput, 10);
    if (isNaN(parsed) || parsed < 1) {
      onPageChange(1);
      setPageInput("1");
    } else if (parsed > totalPages) {
      onPageChange(totalPages);
      setPageInput(String(totalPages));
    } else {
      onPageChange(parsed);
      setPageInput(String(parsed));
    }
  }, [pageInput, totalPages, onPageChange]);

  const handlePageInputKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        handlePageInputBlur();
        (e.target as HTMLInputElement).blur();
      }
    },
    [handlePageInputBlur]
  );

  const zoomPercentage = Math.round(scale * 100);

  return (
    <div
      className={cn(
        "flex items-center gap-2 p-2 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border rounded-lg",
        className
      )}
      role="toolbar"
      aria-label="PDF controls"
    >
      {/* Zoom controls */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleZoomOut}
          disabled={scale <= minScale}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <ZoomOut className="h-4 w-4" />
        </Button>

        <span
          className="min-w-[4rem] text-center text-sm font-medium tabular-nums"
          aria-label={`Zoom level: ${zoomPercentage}%`}
        >
          {zoomPercentage}%
        </span>

        <Button
          variant="ghost"
          size="icon"
          onClick={handleZoomIn}
          disabled={scale >= maxScale}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <ZoomIn className="h-4 w-4" />
        </Button>
      </div>

      {/* Divider */}
      <div className="h-6 w-px bg-border" />

      {/* Fit controls */}
      {(onFitWidth || onFitPage) && (
        <>
          <div className="flex items-center gap-1">
            {onFitWidth && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onFitWidth}
                aria-label="Fit to width"
                title="Fit to width"
              >
                <Maximize className="h-4 w-4" />
              </Button>
            )}
            {onFitPage && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onFitPage}
                aria-label="Fit to page"
                title="Fit entire page"
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Divider */}
          <div className="h-6 w-px bg-border" />
        </>
      )}

      {/* Page navigation */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={handlePreviousPage}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          title="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <div className="flex items-center gap-1">
          <Input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={pageInput}
            onChange={handlePageInputChange}
            onBlur={handlePageInputBlur}
            onKeyDown={handlePageInputKeyDown}
            className="w-12 h-8 text-center text-sm tabular-nums"
            aria-label="Current page number"
          />
          <span className="text-sm text-muted-foreground">
            / {totalPages}
          </span>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={handleNextPage}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          title="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
