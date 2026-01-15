"use client";

import { useMemo } from "react";
import { RSVPWord } from "./RSVPWord";
import { RSVPContext } from "./RSVPContext";
import { useReaderStore } from "@/stores/readerStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { calculateORP } from "@/lib/rsvp/orp";

/**
 * Main RSVP display area showing the current word with context.
 * Integrates RSVPWord and RSVPContext components.
 */
export function RSVPDisplay() {
  const { currentDocument, currentWordIndex, rsvpWords } = useReaderStore();
  const { settings } = useSettingsStore();

  // Extract relevant settings
  const fontSize = settings.display.font.size;
  const orpColor = settings.display.customColors.orp;
  const textColor = settings.display.customColors.text;
  const showContext = settings.display.contextOpacity > 0;
  const contextWords = 5; // Default context range

  // Get all word texts for context display
  const wordTexts = useMemo(() => {
    return rsvpWords.map((w) => w.text);
  }, [rsvpWords]);

  // Get the current word text
  const currentWord = useMemo(() => {
    if (rsvpWords.length === 0) {
      return "";
    }
    const index = Math.max(0, Math.min(currentWordIndex, rsvpWords.length - 1));
    return rsvpWords[index]?.text || "";
  }, [rsvpWords, currentWordIndex]);

  // Calculate ORP for current word
  const orpIndex = useMemo(() => calculateORP(currentWord), [currentWord]);

  // Handle empty state - no document loaded
  if (!currentDocument) {
    return (
      <div
        className="flex flex-col items-center justify-center h-full w-full p-8"
        data-testid="rsvp-display-empty"
      >
        <div className="text-muted-foreground text-center">
          <p className="text-lg mb-2">No document loaded</p>
          <p className="text-sm">Upload a PDF to start speed reading</p>
        </div>
      </div>
    );
  }

  // Handle empty words array
  if (rsvpWords.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center h-full w-full p-8"
        data-testid="rsvp-display-no-words"
      >
        <div className="text-muted-foreground text-center">
          <p className="text-lg">No text found in document</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-center justify-center h-full w-full p-8"
      data-testid="rsvp-display"
    >
      {/* Context words above (optional) */}
      {showContext && (
        <div className="mb-4 w-full max-w-2xl">
          <RSVPContext
            words={wordTexts}
            currentIndex={currentWordIndex}
            contextRange={contextWords}
          />
        </div>
      )}

      {/* Main focal word container */}
      <div
        className="relative flex items-center justify-center"
        data-testid="rsvp-display-focal"
      >
        {/* ORP guide line - vertical indicator */}
        <div
          className="absolute top-0 bottom-0 w-px bg-muted-foreground/30"
          style={{ left: "50%" }}
          aria-hidden="true"
        />

        {/* Focal word with ORP highlighting */}
        <div className="relative z-10 px-4">
          <RSVPWord
            word={currentWord}
            orpIndex={orpIndex}
            fontSize={fontSize}
            orpColor={orpColor}
            textColor={textColor}
          />
        </div>
      </div>

      {/* Progress indicator */}
      <div
        className="mt-8 text-sm text-muted-foreground"
        data-testid="rsvp-display-progress"
      >
        {currentWordIndex + 1} / {rsvpWords.length}
      </div>
    </div>
  );
}

export default RSVPDisplay;
