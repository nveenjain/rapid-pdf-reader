/**
 * PDF Position Utilities
 * Utilities for mapping screen coordinates to text positions in PDFs
 */

import type { RSVPWord } from '@/types/rsvp';

/**
 * Find the word at a given position in the PDF
 * 
 * @param rsvpWords - Array of RSVP words with position information
 * @param pageNumber - The page number where the click occurred
 * @param x - X coordinate in PDF space
 * @param y - Y coordinate in PDF space
 * @returns The index of the first word on the clicked line, or null if not found
 */
export function findWordAtPosition(
  rsvpWords: RSVPWord[],
  pageNumber: number,
  x: number,
  y: number
): number | null {
  if (rsvpWords.length === 0) {
    return null;
  }

  // Filter words on the target page
  const pageWords = rsvpWords.filter(
    (word) => word.originalWord?.pageNumber === pageNumber
  );

  if (pageWords.length === 0) {
    return null;
  }

  // Find typical line height from the first word with valid dimensions
  const sampleWord = pageWords.find(
    (w) => w.originalWord?.boundingBox && w.originalWord.boundingBox.height > 0
  );
  const lineHeight = sampleWord?.originalWord?.boundingBox.height || 12;

  // Y tolerance: allow clicking within ~1.5 line heights of text
  const yTolerance = lineHeight * 1.5;

  // Find words that are on or near the clicked Y position
  const wordsNearY = pageWords.filter((word) => {
    const box = word.originalWord?.boundingBox;
    if (!box) return false;

    // Check if the click Y is within the word's vertical bounds (with tolerance)
    const wordTop = box.y - yTolerance;
    const wordBottom = box.y + box.height + yTolerance;

    return y >= wordTop && y <= wordBottom;
  });

  if (wordsNearY.length === 0) {
    // No words at that exact Y - find the closest line
    let closestWord: RSVPWord | null = null;
    let closestDistance = Infinity;

    for (const word of pageWords) {
      const box = word.originalWord?.boundingBox;
      if (!box) continue;

      const wordCenterY = box.y + box.height / 2;
      const distance = Math.abs(y - wordCenterY);

      if (distance < closestDistance) {
        closestDistance = distance;
        closestWord = word;
      }
    }

    if (closestWord) {
      // Return the first word of the closest line
      return findFirstWordOnLine(rsvpWords, pageWords, closestWord);
    }

    return null;
  }

  // Sort words by X position to find the leftmost (start of line)
  const sortedByX = [...wordsNearY].sort((a, b) => {
    const boxA = a.originalWord?.boundingBox;
    const boxB = b.originalWord?.boundingBox;
    if (!boxA || !boxB) return 0;
    return boxA.x - boxB.x;
  });

  // Find the first word on this line (the one with smallest X)
  const firstWordOnLine = sortedByX[0];

  // Return the global index of this word
  return firstWordOnLine.index;
}

/**
 * Find the first word on the same line as the reference word
 */
function findFirstWordOnLine(
  allWords: RSVPWord[],
  pageWords: RSVPWord[],
  referenceWord: RSVPWord
): number {
  const refBox = referenceWord.originalWord?.boundingBox;
  if (!refBox) {
    return referenceWord.index;
  }

  const lineHeight = refBox.height || 12;
  const yTolerance = lineHeight * 0.5;

  // Find all words on the same line (similar Y position)
  const lineWords = pageWords.filter((word) => {
    const box = word.originalWord?.boundingBox;
    if (!box) return false;

    return Math.abs(box.y - refBox.y) <= yTolerance;
  });

  if (lineWords.length === 0) {
    return referenceWord.index;
  }

  // Find the leftmost word on this line
  let firstWord = lineWords[0];
  let minX = firstWord.originalWord?.boundingBox?.x ?? Infinity;

  for (const word of lineWords) {
    const wordX = word.originalWord?.boundingBox?.x ?? Infinity;
    if (wordX < minX) {
      minX = wordX;
      firstWord = word;
    }
  }

  return firstWord.index;
}

/**
 * Find the word closest to a given position
 * 
 * @param rsvpWords - Array of RSVP words
 * @param pageNumber - The page number
 * @param x - X coordinate in PDF space
 * @param y - Y coordinate in PDF space
 * @returns The index of the closest word, or null if not found
 */
export function findClosestWord(
  rsvpWords: RSVPWord[],
  pageNumber: number,
  x: number,
  y: number
): number | null {
  if (rsvpWords.length === 0) {
    return null;
  }

  // Filter words on the target page
  const pageWords = rsvpWords.filter(
    (word) => word.originalWord?.pageNumber === pageNumber
  );

  if (pageWords.length === 0) {
    return null;
  }

  let closestWord: RSVPWord | null = null;
  let closestDistance = Infinity;

  for (const word of pageWords) {
    const box = word.originalWord?.boundingBox;
    if (!box) continue;

    // Calculate center of the word's bounding box
    const centerX = box.x + box.width / 2;
    const centerY = box.y + box.height / 2;

    // Euclidean distance from click to word center
    const distance = Math.sqrt(
      Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2)
    );

    if (distance < closestDistance) {
      closestDistance = distance;
      closestWord = word;
    }
  }

  return closestWord?.index ?? null;
}
