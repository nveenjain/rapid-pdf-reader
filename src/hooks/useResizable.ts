"use client";

import { useState, useCallback, useRef, useEffect } from "react";

const STORAGE_KEY = "rpdf:split-panel-ratio";

interface UseResizableOptions {
  minLeftRatio?: number;
  minRightRatio?: number;
  persist?: boolean;
}

interface UseResizableReturn {
  ratio: number;
  setRatio: (ratio: number) => void;
  isDragging: boolean;
  handleMouseDown: (e: React.MouseEvent) => void;
  handleDoubleClick: () => void;
  presetRatios: { label: string; value: number }[];
  applyPreset: (value: number) => void;
}

/**
 * Hook for managing resizable panel state.
 * Handles drag interactions, persistence, and preset ratios.
 */
export function useResizable(
  initialRatio: number = 0.5,
  options: UseResizableOptions = {}
): UseResizableReturn {
  const {
    minLeftRatio = 0.2,
    minRightRatio = 0.2,
    persist = true,
  } = options;

  // Load persisted ratio or use initial
  const [ratio, setRatioState] = useState<number>(() => {
    if (typeof window === "undefined" || !persist) {
      return initialRatio;
    }
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = parseFloat(stored);
        if (!isNaN(parsed) && parsed >= minLeftRatio && parsed <= 1 - minRightRatio) {
          return parsed;
        }
      }
    } catch {
      // Ignore localStorage errors
    }
    return initialRatio;
  });

  const [isDragging, setIsDragging] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const previousRatioRef = useRef<number>(ratio);

  // Persist ratio changes
  const setRatio = useCallback(
    (newRatio: number) => {
      const clampedRatio = Math.max(minLeftRatio, Math.min(1 - minRightRatio, newRatio));
      setRatioState(clampedRatio);

      if (persist && typeof window !== "undefined") {
        try {
          localStorage.setItem(STORAGE_KEY, clampedRatio.toString());
        } catch {
          // Ignore localStorage errors
        }
      }
    },
    [minLeftRatio, minRightRatio, persist]
  );

  // Handle mouse down on divider
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setIsDragging(true);
      containerRef.current = e.currentTarget.parentElement as HTMLDivElement;
    },
    []
  );

  // Handle double-click to collapse/expand
  const handleDoubleClick = useCallback(() => {
    if (isCollapsed) {
      // Restore previous ratio
      setRatio(previousRatioRef.current);
      setIsCollapsed(false);
    } else {
      // Save current ratio and collapse
      previousRatioRef.current = ratio;
      setRatio(minLeftRatio);
      setIsCollapsed(true);
    }
  }, [isCollapsed, ratio, minLeftRatio, setRatio]);

  // Handle mouse move during drag
  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const newRatio = (e.clientX - rect.left) / rect.width;
      setRatio(newRatio);
      setIsCollapsed(false);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      containerRef.current = null;
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, setRatio]);

  // Preset ratios
  const presetRatios = [
    { label: "30/70", value: 0.3 },
    { label: "50/50", value: 0.5 },
    { label: "70/30", value: 0.7 },
  ];

  const applyPreset = useCallback(
    (value: number) => {
      setRatio(value);
      setIsCollapsed(false);
    },
    [setRatio]
  );

  return {
    ratio,
    setRatio,
    isDragging,
    handleMouseDown,
    handleDoubleClick,
    presetRatios,
    applyPreset,
  };
}
