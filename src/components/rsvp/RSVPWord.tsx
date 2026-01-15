"use client";

import { useMemo } from "react";
import { splitWordByORP } from "@/lib/rsvp";

interface RSVPWordProps {
  word: string;
  orpIndex: number;
  fontSize?: number;
  orpColor?: string;
  textColor?: string;
}

/**
 * Displays a single word with ORP (Optimal Recognition Point) highlighting.
 * The ORP letter is highlighted in a different color (red by default).
 * Uses CSS Grid to ensure the ORP character is always at exactly 50% (center).
 * 
 * Layout: |  before  |ORP|  after  |
 *         |<--1fr--->|auto|<--1fr-->|
 *                    ^
 *               50% center
 */
export function RSVPWord({
  word,
  orpIndex,
  fontSize = 48,
  orpColor = "#ef4444",
  textColor = "#ffffff",
}: RSVPWordProps) {
  // Split the word into parts based on ORP
  const { before, orp, after } = useMemo(
    () => splitWordByORP(word, orpIndex),
    [word, orpIndex]
  );

  // Handle empty word case
  if (!word || word.length === 0) {
    return (
      <div
        className="rsvp-word font-mono"
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          fontSize: `${fontSize}px`,
        }}
        aria-label="No word"
        data-testid="rsvp-word-empty"
      >
        <span></span>
        <span>&nbsp;</span>
        <span></span>
      </div>
    );
  }

  return (
    <div
      className="rsvp-word font-mono"
      style={{
        display: "grid",
        gridTemplateColumns: "1fr auto 1fr",
        fontSize: `${fontSize}px`,
        letterSpacing: "0.05em",
      }}
      aria-label={word}
      data-testid="rsvp-word"
    >
      {/* Before ORP section - right-aligned to meet the center */}
      <span
        style={{
          color: textColor,
          textAlign: "right",
          whiteSpace: "pre",
        }}
        data-testid="rsvp-word-before"
      >
        {before}
      </span>

      {/* ORP letter - highlighted, always at center */}
      <span
        className="rsvp-orp font-semibold"
        style={{ color: orpColor }}
        data-testid="rsvp-word-orp"
      >
        {orp}
      </span>

      {/* After ORP section - left-aligned from the center */}
      <span
        style={{
          color: textColor,
          textAlign: "left",
          whiteSpace: "pre",
        }}
        data-testid="rsvp-word-after"
      >
        {after}
      </span>
    </div>
  );
}

export default RSVPWord;
