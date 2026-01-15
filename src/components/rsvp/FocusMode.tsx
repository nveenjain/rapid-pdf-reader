"use client";

import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import {
  Play,
  Pause,
  X,
  ChevronLeft,
  ChevronRight,
  SkipBack,
  SkipForward,
  Minus,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  useReaderStore,
  MIN_WPM,
  MAX_WPM,
  WPM_STEP,
  selectCurrentWord,
} from "@/stores/readerStore";
import { RSVPWord } from "./RSVPWord";
import { RSVPProgress } from "./RSVPProgress";
import { calculateORP } from "@/lib/rsvp";
import { cn } from "@/lib/utils/cn";

const HIDE_CONTROLS_DELAY = 3000; // 3 seconds
const DEFAULT_FONT_SIZE = 48;

/**
 * Fullscreen RSVP display with minimal controls.
 * - Black background
 * - Auto-hiding controls overlay (show on mouse move)
 * - ESC to exit
 */
export function FocusMode() {
  // Store selectors
  const currentWordIndex = useReaderStore((state) => state.currentWordIndex);
  const isPlaying = useReaderStore((state) => state.isPlaying);
  const currentWPM = useReaderStore((state) => state.currentWPM);
  const rsvpWords = useReaderStore((state) => state.rsvpWords);
  const currentWord = useReaderStore(selectCurrentWord);

  // Store actions
  const togglePlayPause = useReaderStore((state) => state.togglePlayPause);
  const previousWord = useReaderStore((state) => state.previousWord);
  const nextWord = useReaderStore((state) => state.nextWord);
  const previousSentence = useReaderStore((state) => state.previousSentence);
  const nextSentence = useReaderStore((state) => state.nextSentence);
  const jumpToWord = useReaderStore((state) => state.jumpToWord);
  const setWPM = useReaderStore((state) => state.setWPM);
  const exitFocusMode = useReaderStore((state) => state.exitFocusMode);
  const increaseSpeed = useReaderStore((state) => state.increaseSpeed);
  const decreaseSpeed = useReaderStore((state) => state.decreaseSpeed);

  const [showControls, setShowControls] = useState(true);
  const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Get the display word text
  const displayWord = useMemo(() => {
    if (!currentWord) return "";
    return currentWord.text || "";
  }, [currentWord]);

  // Calculate ORP for current word
  const orpIndex = useMemo(
    () => calculateORP(displayWord),
    [displayWord]
  );

  // Total words count
  const totalWords = rsvpWords.length;

  // Reset hide timer
  const resetHideTimer = useCallback(() => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }

    setShowControls(true);

    // Only auto-hide if playing
    if (isPlaying) {
      hideTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, HIDE_CONTROLS_DELAY);
    }
  }, [isPlaying]);

  // Handle mouse movement - show controls
  const handleMouseMove = useCallback(() => {
    resetHideTimer();
  }, [resetHideTimer]);

  // Handle click on background - toggle play
  const handleBackgroundClick = useCallback(
    (e: React.MouseEvent) => {
      // Only toggle if clicking on the background itself, not controls
      if (e.target === e.currentTarget) {
        togglePlayPause();
      }
    },
    [togglePlayPause]
  );

  // Handle seek from progress bar
  const handleSeek = useCallback(
    (index: number) => {
      jumpToWord(index);
    },
    [jumpToWord]
  );

  // Handle WPM change
  const handleWPMChange = useCallback(
    (value: number[]) => {
      setWPM(value[0]);
    },
    [setWPM]
  );

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "Escape":
          e.preventDefault();
          exitFocusMode();
          break;
        case " ":
          e.preventDefault();
          togglePlayPause();
          break;
        case "ArrowLeft":
          e.preventDefault();
          if (e.shiftKey) {
            previousSentence();
          } else {
            previousWord();
          }
          break;
        case "ArrowRight":
          e.preventDefault();
          if (e.shiftKey) {
            nextSentence();
          } else {
            nextWord();
          }
          break;
        case "ArrowUp":
          e.preventDefault();
          increaseSpeed();
          break;
        case "ArrowDown":
          e.preventDefault();
          decreaseSpeed();
          break;
      }

      // Show controls when any key is pressed
      resetHideTimer();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    exitFocusMode,
    togglePlayPause,
    previousWord,
    nextWord,
    previousSentence,
    nextSentence,
    increaseSpeed,
    decreaseSpeed,
    resetHideTimer,
  ]);

  // Reset timer when playing state changes
  useEffect(() => {
    if (isPlaying) {
      resetHideTimer();
    } else {
      // Always show controls when paused
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
      setShowControls(true);
    }
  }, [isPlaying, resetHideTimer]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black"
      onMouseMove={handleMouseMove}
      onClick={handleBackgroundClick}
      data-testid="focus-mode"
    >
      {/* Top controls - exit button and WPM */}
      <div
        className={cn(
          "absolute top-0 left-0 right-0 p-4",
          "flex items-center justify-between",
          "bg-gradient-to-b from-black/80 to-transparent",
          "transition-opacity duration-300",
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Exit button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={exitFocusMode}
          className="text-white hover:bg-white/10"
          title="Exit focus mode (ESC)"
          aria-label="Exit focus mode"
        >
          <X className="h-6 w-6" />
        </Button>

        {/* WPM controls */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={decreaseSpeed}
            className="text-white hover:bg-white/10"
            title="Decrease speed (Down Arrow)"
            aria-label="Decrease speed"
          >
            <Minus className="h-5 w-5" />
          </Button>

          <div className="flex items-center gap-2 min-w-[200px]">
            <Slider
              value={[currentWPM]}
              min={MIN_WPM}
              max={MAX_WPM}
              step={WPM_STEP}
              onValueChange={handleWPMChange}
              className="flex-1"
              aria-label="Reading speed"
            />
            <span className="text-white text-sm font-medium tabular-nums min-w-[60px] text-right">
              {currentWPM} WPM
            </span>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={increaseSpeed}
            className="text-white hover:bg-white/10"
            title="Increase speed (Up Arrow)"
            aria-label="Increase speed"
          >
            <Plus className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Main word display - centered */}
      <div
        className="flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ORP guide line */}
        <div
          className="absolute top-1/3 bottom-1/3 w-px bg-white/20"
          style={{ left: "50%" }}
          aria-hidden="true"
        />

        {/* Word display */}
        <div className="relative z-10">
          {displayWord ? (
            <RSVPWord
              word={displayWord}
              orpIndex={orpIndex}
              fontSize={DEFAULT_FONT_SIZE * 1.5} // Larger in focus mode
              orpColor="#ef4444"
              textColor="#ffffff"
            />
          ) : (
            <span
              className="text-white/50 font-mono"
              style={{ fontSize: `${DEFAULT_FONT_SIZE}px` }}
            >
              No content
            </span>
          )}
        </div>
      </div>

      {/* Bottom controls - playback and progress */}
      <div
        className={cn(
          "absolute bottom-0 left-0 right-0 p-6",
          "flex flex-col gap-4",
          "bg-gradient-to-t from-black/80 to-transparent",
          "transition-opacity duration-300",
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Progress bar */}
        <div className="w-full max-w-2xl mx-auto">
          <RSVPProgress
            current={currentWordIndex}
            total={totalWords}
            onSeek={handleSeek}
          />
        </div>

        {/* Playback controls */}
        <div className="flex items-center justify-center gap-4">
          {/* Previous sentence */}
          <Button
            variant="ghost"
            size="icon"
            onClick={previousSentence}
            className="text-white hover:bg-white/10"
            title="Previous sentence (Shift + Left)"
            aria-label="Previous sentence"
          >
            <SkipBack className="h-5 w-5" />
          </Button>

          {/* Previous word */}
          <Button
            variant="ghost"
            size="icon"
            onClick={previousWord}
            className="text-white hover:bg-white/10"
            title="Previous word (Left Arrow)"
            aria-label="Previous word"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>

          {/* Play/Pause */}
          <Button
            variant="default"
            size="lg"
            className="h-16 w-16 rounded-full bg-white text-black hover:bg-white/90"
            onClick={togglePlayPause}
            title={isPlaying ? "Pause (Space)" : "Play (Space)"}
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <Pause className="h-7 w-7" />
            ) : (
              <Play className="h-7 w-7 ml-1" />
            )}
          </Button>

          {/* Next word */}
          <Button
            variant="ghost"
            size="icon"
            onClick={nextWord}
            className="text-white hover:bg-white/10"
            title="Next word (Right Arrow)"
            aria-label="Next word"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>

          {/* Next sentence */}
          <Button
            variant="ghost"
            size="icon"
            onClick={nextSentence}
            className="text-white hover:bg-white/10"
            title="Next sentence (Shift + Right)"
            aria-label="Next sentence"
          >
            <SkipForward className="h-5 w-5" />
          </Button>
        </div>

        {/* Keyboard hints */}
        <div className="flex justify-center gap-4 text-xs text-white/50">
          <span>
            <kbd className="px-1.5 py-0.5 bg-white/10 rounded">ESC</kbd> Exit
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-white/10 rounded">Space</kbd>{" "}
            Play/Pause
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-white/10 rounded">Arrows</kbd>{" "}
            Navigate
          </span>
        </div>
      </div>
    </div>
  );
}

export default FocusMode;
