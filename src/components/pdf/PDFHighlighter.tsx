"use client";

import * as React from "react";
import type { BoundingBox } from "@/types/document";

export interface PDFHighlighterProps {
  /** Page number where the highlight should appear */
  pageNumber: number;
  /** Bounding box of the sentence to highlight */
  sentenceBounds: BoundingBox;
  /** Current scale/zoom level of the PDF viewer */
  scale: number;
}

/**
 * Overlay component for highlighting the current sentence being read.
 * Renders a yellow semi-transparent overlay positioned over the sentence bounds.
 *
 * The component uses absolute positioning and transforms the PDF coordinate
 * system to screen coordinates based on the current scale.
 */
export function PDFHighlighter({
  pageNumber,
  sentenceBounds,
  scale,
}: PDFHighlighterProps) {
  // Calculate scaled dimensions
  const scaledX = sentenceBounds.x * scale;
  const scaledY = sentenceBounds.y * scale;
  const scaledWidth = sentenceBounds.width * scale;
  const scaledHeight = sentenceBounds.height * scale;

  // Don't render if bounds are invalid
  if (scaledWidth <= 0 || scaledHeight <= 0) {
    return null;
  }

  return (
    <div
      className="absolute pointer-events-none transition-all duration-150 ease-out"
      style={{
        left: scaledX,
        top: scaledY,
        width: scaledWidth,
        height: scaledHeight,
        backgroundColor: "rgba(255, 255, 0, 0.5)",
        borderRadius: 2,
      }}
      role="presentation"
      aria-hidden="true"
      data-page={pageNumber}
      data-testid="pdf-highlighter"
    />
  );
}

/**
 * Multi-line sentence highlighter for sentences that span multiple lines.
 * Renders multiple highlight boxes for each line of the sentence.
 */
export interface MultiLineHighlighterProps {
  pageNumber: number;
  /** Array of bounding boxes, one for each line of the sentence */
  lineBounds: BoundingBox[];
  scale: number;
}

export function MultiLineHighlighter({
  pageNumber,
  lineBounds,
  scale,
}: MultiLineHighlighterProps) {
  if (lineBounds.length === 0) {
    return null;
  }

  return (
    <>
      {lineBounds.map((bounds, index) => (
        <PDFHighlighter
          key={`${pageNumber}-${index}`}
          pageNumber={pageNumber}
          sentenceBounds={bounds}
          scale={scale}
        />
      ))}
    </>
  );
}

/**
 * Word-level highlighter for the current word being read.
 * Uses a more prominent red/orange color to distinguish from sentence highlight.
 */
export interface WordHighlighterProps {
  /** Page number where the highlight should appear */
  pageNumber: number;
  /** Bounding box of the word to highlight */
  wordBounds: BoundingBox;
  /** Current scale/zoom level of the PDF viewer */
  scale: number;
}

export function WordHighlighter({
  pageNumber,
  wordBounds,
  scale,
}: WordHighlighterProps) {
  // Calculate scaled dimensions
  const scaledX = wordBounds.x * scale;
  const scaledY = wordBounds.y * scale;
  const scaledWidth = wordBounds.width * scale;
  const scaledHeight = wordBounds.height * scale;

  // Don't render if bounds are invalid
  if (scaledWidth <= 0 || scaledHeight <= 0) {
    return null;
  }

  return (
    <div
      className="absolute pointer-events-none transition-all duration-75 ease-out"
      style={{
        left: scaledX,
        top: scaledY,
        width: scaledWidth,
        height: scaledHeight,
        backgroundColor: "rgba(239, 68, 68, 0.35)",
        border: "2px solid rgba(239, 68, 68, 0.8)",
        borderRadius: 2,
      }}
      role="presentation"
      aria-hidden="true"
      data-page={pageNumber}
      data-testid="pdf-word-highlighter"
    />
  );
}
