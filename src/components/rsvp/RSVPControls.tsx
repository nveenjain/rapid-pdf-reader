"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Bookmark,
  BookmarkPlus,
  ChevronDown,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import {
  useReaderStore,
  MIN_WPM,
  MAX_WPM,
  WPM_STEP,
  selectIsReady,
} from "@/stores/readerStore";
import { useProgressStore } from "@/stores/progressStore";
import { cn } from "@/lib/utils/cn";

/**
 * RSVP playback controls including:
 * - Play/Pause button (large, centered)
 * - Speed slider (50-1500 WPM)
 * - Speed numeric input
 * - Previous/Next word buttons
 * - Previous/Next sentence buttons
 * - Focus mode button
 */
export function RSVPControls() {
  const isPlaying = useReaderStore((state) => state.isPlaying);
  const currentWPM = useReaderStore((state) => state.currentWPM);
  const isReady = useReaderStore(selectIsReady);
  const currentDocument = useReaderStore((state) => state.currentDocument);
  const currentWordIndex = useReaderStore((state) => state.currentWordIndex);
  const currentPageIndex = useReaderStore((state) => state.currentPageIndex);
  const rsvpWords = useReaderStore((state) => state.rsvpWords);

  const togglePlayPause = useReaderStore((state) => state.togglePlayPause);
  const setWPM = useReaderStore((state) => state.setWPM);
  const previousWord = useReaderStore((state) => state.previousWord);
  const nextWord = useReaderStore((state) => state.nextWord);
  const previousSentence = useReaderStore((state) => state.previousSentence);
  const nextSentence = useReaderStore((state) => state.nextSentence);
  const toggleFocusMode = useReaderStore((state) => state.toggleFocusMode);
  const increaseSpeed = useReaderStore((state) => state.increaseSpeed);
  const decreaseSpeed = useReaderStore((state) => state.decreaseSpeed);
  const jumpToWord = useReaderStore((state) => state.jumpToWord);

  const { addBookmark, removeBookmark, getBookmarks } = useProgressStore();

  const [showBookmarks, setShowBookmarks] = useState(false);

  // Get bookmarks for current document
  const bookmarks = currentDocument ? getBookmarks(currentDocument.hash) : [];

  // Handle WPM change from slider
  const handleSliderChange = useCallback(
    (value: number[]) => {
      const newWPM = value[0];
      setWPM(newWPM);
    },
    [setWPM]
  );

  // Handle WPM change from input
  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = parseInt(e.target.value, 10);
      if (!isNaN(value)) {
        const clampedWPM = Math.max(MIN_WPM, Math.min(MAX_WPM, value));
        setWPM(clampedWPM);
      }
    },
    [setWPM]
  );

  // Handle input blur to ensure valid value
  const handleInputBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      const value = parseInt(e.target.value, 10);
      if (isNaN(value) || value < MIN_WPM) {
        setWPM(MIN_WPM);
      } else if (value > MAX_WPM) {
        setWPM(MAX_WPM);
      }
    },
    [setWPM]
  );

  // Handle adding a bookmark at current position
  const handleAddBookmark = useCallback(() => {
    if (!currentDocument || rsvpWords.length === 0) return;

    const currentWord = rsvpWords[currentWordIndex];
    if (!currentWord) return;

    // Get context text (surrounding words)
    const startIdx = Math.max(0, currentWordIndex - 3);
    const endIdx = Math.min(rsvpWords.length, currentWordIndex + 4);
    const contextText = rsvpWords
      .slice(startIdx, endIdx)
      .map((w) => w.text)
      .join(" ");

    addBookmark(currentDocument.hash, {
      wordIndex: currentWordIndex,
      pageNumber: currentPageIndex,
      contextText,
    });
  }, [currentDocument, currentWordIndex, currentPageIndex, rsvpWords, addBookmark]);

  // Handle removing a bookmark
  const handleRemoveBookmark = useCallback(
    (bookmarkId: string) => {
      if (!currentDocument) return;
      removeBookmark(currentDocument.hash, bookmarkId);
    },
    [currentDocument, removeBookmark]
  );

  // Handle jumping to a bookmark
  const handleJumpToBookmark = useCallback(
    (wordIndex: number) => {
      jumpToWord(wordIndex);
      setShowBookmarks(false);
    },
    [jumpToWord]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if focus is on an input element
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (e.key) {
        case " ": // Space - play/pause
          e.preventDefault();
          togglePlayPause();
          break;
        case "ArrowLeft": // Left arrow - previous word
          e.preventDefault();
          if (e.shiftKey) {
            previousSentence();
          } else {
            previousWord();
          }
          break;
        case "ArrowRight": // Right arrow - next word
          e.preventDefault();
          if (e.shiftKey) {
            nextSentence();
          } else {
            nextWord();
          }
          break;
        case "ArrowUp": // Up arrow - increase speed
          e.preventDefault();
          increaseSpeed();
          break;
        case "ArrowDown": // Down arrow - decrease speed
          e.preventDefault();
          decreaseSpeed();
          break;
        case "f": // F - toggle focus mode
        case "F":
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            toggleFocusMode();
          }
          break;
        case "b": // B - add bookmark
        case "B":
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            handleAddBookmark();
          }
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    togglePlayPause,
    previousWord,
    nextWord,
    previousSentence,
    nextSentence,
    toggleFocusMode,
    increaseSpeed,
    decreaseSpeed,
    handleAddBookmark,
  ]);

  // Close bookmarks dropdown when clicking outside
  useEffect(() => {
    if (!showBookmarks) return;

    const handleClickOutside = () => setShowBookmarks(false);
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [showBookmarks]);

  const isDisabled = !isReady;

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-lg border border-border bg-card p-4",
        isDisabled && "opacity-50"
      )}
      role="region"
      aria-label="RSVP Controls"
    >
      {/* Main controls row */}
      <div className="flex items-center justify-center gap-3">
        {/* Previous sentence */}
        <Button
          variant="ghost"
          size="icon"
          onClick={previousSentence}
          disabled={isDisabled}
          title="Previous sentence (Shift + Left Arrow)"
          aria-label="Previous sentence"
        >
          <SkipBack className="h-5 w-5" />
        </Button>

        {/* Previous word */}
        <Button
          variant="ghost"
          size="icon"
          onClick={previousWord}
          disabled={isDisabled}
          title="Previous word (Left Arrow)"
          aria-label="Previous word"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>

        {/* Play/Pause button (large) */}
        <Button
          variant="default"
          size="lg"
          className="h-14 w-14 rounded-full"
          onClick={togglePlayPause}
          disabled={isDisabled}
          title={isPlaying ? "Pause (Space)" : "Play (Space)"}
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <Pause className="h-6 w-6" />
          ) : (
            <Play className="h-6 w-6 ml-0.5" />
          )}
        </Button>

        {/* Next word */}
        <Button
          variant="ghost"
          size="icon"
          onClick={nextWord}
          disabled={isDisabled}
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
          disabled={isDisabled}
          title="Next sentence (Shift + Right Arrow)"
          aria-label="Next sentence"
        >
          <SkipForward className="h-5 w-5" />
        </Button>

        {/* Bookmark and Focus mode buttons */}
        <div className="ml-4 border-l border-border pl-4 flex items-center gap-2">
          {/* Add bookmark button */}
          <Button
            variant="outline"
            size="icon"
            onClick={handleAddBookmark}
            disabled={isDisabled}
            title="Bookmark current position (B)"
            aria-label="Bookmark current position"
          >
            <BookmarkPlus className="h-5 w-5" />
          </Button>

          {/* Bookmarks dropdown */}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowBookmarks(!showBookmarks)}
              disabled={isDisabled || bookmarks.length === 0}
              title="View bookmarks"
              aria-label="View bookmarks"
              className="flex items-center gap-1"
            >
              <Bookmark className="h-4 w-4" />
              {bookmarks.length > 0 && (
                <span className="text-xs">{bookmarks.length}</span>
              )}
              <ChevronDown className="h-3 w-3" />
            </Button>

            {/* Bookmarks dropdown menu */}
            {showBookmarks && bookmarks.length > 0 && (
              <div className="absolute bottom-full mb-2 right-0 bg-popover border border-border rounded-md shadow-lg py-1 min-w-[250px] max-h-[300px] overflow-y-auto z-50">
                <div className="px-3 py-2 border-b border-border">
                  <span className="text-sm font-medium">Bookmarks</span>
                </div>
                {bookmarks.map((bookmark) => (
                  <div
                    key={bookmark.id}
                    className="flex items-center justify-between px-3 py-2 hover:bg-muted group"
                  >
                    <button
                      onClick={() => handleJumpToBookmark(bookmark.wordIndex)}
                      className="flex-1 text-left"
                    >
                      <div className="text-sm">
                        {bookmark.label || `Page ${bookmark.pageNumber}`}
                      </div>
                      <div className="text-xs text-muted-foreground truncate max-w-[180px]">
                        {bookmark.contextText}
                      </div>
                    </button>
                    <button
                      onClick={() => handleRemoveBookmark(bookmark.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:text-destructive transition-opacity"
                      title="Remove bookmark"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Focus mode button */}
          <Button
            variant="outline"
            size="icon"
            onClick={toggleFocusMode}
            disabled={isDisabled}
            title="Focus mode (F)"
            aria-label="Enter focus mode"
          >
            <Maximize2 className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Speed controls row */}
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">
          Speed
        </span>

        {/* Speed slider */}
        <div className="flex-1">
          <Slider
            value={[currentWPM]}
            min={MIN_WPM}
            max={MAX_WPM}
            step={WPM_STEP}
            onValueChange={handleSliderChange}
            disabled={isDisabled}
            aria-label="Reading speed"
          />
        </div>

        {/* WPM input */}
        <div className="flex items-center gap-1">
          <Input
            type="number"
            value={currentWPM}
            onChange={handleInputChange}
            onBlur={handleInputBlur}
            min={MIN_WPM}
            max={MAX_WPM}
            step={WPM_STEP}
            disabled={isDisabled}
            className="w-20 text-center tabular-nums"
            inputSize="sm"
            aria-label="Words per minute"
          />
          <span className="text-sm text-muted-foreground">WPM</span>
        </div>
      </div>

      {/* Keyboard shortcuts hint */}
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>
          <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
            Space
          </kbd>{" "}
          Play/Pause
        </span>
        <span>
          <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
            ←→
          </kbd>{" "}
          Word
        </span>
        <span>
          <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
            Shift+←→
          </kbd>{" "}
          Sentence
        </span>
        <span>
          <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
            ↑↓
          </kbd>{" "}
          Speed
        </span>
        <span>
          <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
            B
          </kbd>{" "}
          Bookmark
        </span>
        <span>
          <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
            F
          </kbd>{" "}
          Focus
        </span>
      </div>
    </div>
  );
}

export default RSVPControls;
