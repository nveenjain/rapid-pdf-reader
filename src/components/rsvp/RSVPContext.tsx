"use client";

import { useMemo } from "react";

interface RSVPContextProps {
  words: string[];
  currentIndex: number;
  contextRange?: number;
}

/**
 * Displays surrounding words as readable text.
 * Current word is highlighted, neighboring words are muted.
 * No blur or opacity effects - all words remain fully readable.
 */
export function RSVPContext({
  words,
  currentIndex,
  contextRange = 5,
}: RSVPContextProps) {
  const contextWords = useMemo(() => {
    const result: Array<{
      word: string;
      index: number;
      distance: number;
    }> = [];

    if (words.length === 0) {
      return result;
    }

    // Clamp current index to valid range for calculations
    const clampedCurrentIndex = Math.max(0, Math.min(words.length - 1, currentIndex));

    // Calculate start and end indices with bounds checking
    const startIndex = Math.max(0, clampedCurrentIndex - contextRange);
    const endIndex = Math.min(words.length - 1, clampedCurrentIndex + contextRange);

    for (let i = startIndex; i <= endIndex; i++) {
      const distance = Math.abs(i - clampedCurrentIndex);

      result.push({
        word: words[i],
        index: i,
        distance,
      });
    }

    return result;
  }, [words, currentIndex, contextRange]);

  if (words.length === 0) {
    return null;
  }

  return (
    <div
      className="flex items-center justify-center gap-3 overflow-hidden py-2"
      role="region"
      aria-label="Reading context"
    >
      {contextWords.map(({ word, index, distance }) => (
        <span
          key={`${index}-${word}`}
          className={`
            whitespace-nowrap text-sm font-medium
            transition-all duration-150 ease-out
            ${distance === 0 ? "text-foreground" : "text-muted-foreground"}
          `}
          aria-current={distance === 0 ? "true" : undefined}
          data-distance={distance}
        >
          {word}
        </span>
      ))}
    </div>
  );
}

export default RSVPContext;
