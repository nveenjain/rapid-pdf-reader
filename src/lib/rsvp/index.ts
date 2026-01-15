/**
 * RSVP (Rapid Serial Visual Presentation) utilities
 * Includes ORP (Optimal Recognition Point) calculation for efficient word recognition
 */

// Re-export types
export * from './types';

// Re-export warmup module
export {
  calculateWarmupWPM,
  isWarmupComplete,
  getWarmupProgress,
  getDefaultWarmupSettings,
  applyEasing,
  createWarmupSettings,
  validateWarmupSettings,
  calculateWarmupWordDuration,
} from './warmup';

// Re-export engine module
export {
  RSVPEngine,
  getDefaultSmartPauseSettings,
  createRSVPEngine,
} from './engine';

/**
 * Calculates the Optimal Recognition Point (ORP) index for a word.
 * Returns the center character index to keep the eye focused at a fixed position.
 *
 * Examples:
 * - "hi" (2 chars) -> index 0
 * - "hello" (5 chars) -> index 2
 * - "premises." (9 chars) -> index 4
 * - "extraordinary" (13 chars) -> index 6
 *
 * @param word - The word to calculate ORP for
 * @returns The index of the center letter (0-based)
 */
export function calculateORP(word: string): number {
  if (!word || word.length === 0) return 0;
  return Math.floor((word.length - 1) / 2);
}

/**
 * Tokenizes text into individual words, preserving punctuation attached to words.
 *
 * @param text - The text to tokenize
 * @returns Array of word tokens
 */
export function tokenizeText(text: string): string[] {
  if (!text || typeof text !== "string") {
    return [];
  }

  // Split on whitespace and filter out empty strings
  return text
    .split(/\s+/)
    .filter((word) => word.length > 0);
}

/**
 * Calculates reading time for a word based on its complexity.
 * Longer words and words with punctuation get slightly more display time.
 *
 * @param word - The word to calculate time for
 * @param baseWPM - Base words per minute
 * @returns Display time in milliseconds
 */
export function calculateWordTime(word: string, baseWPM: number): number {
  const baseTime = 60000 / baseWPM; // Base time per word in ms

  // Add extra time for longer words
  const lengthFactor = word.length > 8 ? 1.2 : word.length > 5 ? 1.1 : 1.0;

  // Add extra time for words ending in punctuation (sentence boundaries)
  const punctuationFactor = /[.!?;:]$/.test(word) ? 1.5 : /[,]$/.test(word) ? 1.2 : 1.0;

  return Math.round(baseTime * lengthFactor * punctuationFactor);
}

/**
 * Splits a word into three parts based on the ORP index.
 *
 * @param word - The word to split
 * @param orpIndex - The ORP index
 * @returns Object containing before, orp (the focal letter), and after parts
 */
export function splitWordByORP(
  word: string,
  orpIndex: number
): { before: string; orp: string; after: string } {
  if (!word || word.length === 0) {
    return { before: "", orp: "", after: "" };
  }

  const safeIndex = Math.max(0, Math.min(orpIndex, word.length - 1));

  return {
    before: word.slice(0, safeIndex),
    orp: word[safeIndex] || "",
    after: word.slice(safeIndex + 1),
  };
}

import type { RSVPWord, PunctuationType } from '@/types/rsvp';
import type { ExtractedWord } from '@/types/document';

/**
 * Detect punctuation type from word
 */
function detectPunctuationType(word: string): PunctuationType | undefined {
  if (/\.$/.test(word)) return 'period';
  if (/\?$/.test(word)) return 'question';
  if (/!$/.test(word)) return 'exclamation';
  if (/,$/.test(word)) return 'comma';
  if (/;$/.test(word)) return 'semicolon';
  if (/:$/.test(word)) return 'colon';
  if (/…$/.test(word)) return 'ellipsis';
  if (/[-–—]$/.test(word)) return 'dash';
  return undefined;
}

/**
 * Convert extracted words to RSVP words ready for display
 * @param extractedWords - Array of words extracted from PDF
 * @param wpm - Words per minute for calculating display duration
 * @returns Array of RSVP words ready for display
 */
export function convertToRSVPWords(
  extractedWords: ExtractedWord[],
  wpm: number = 300
): RSVPWord[] {
  const rsvpWords: RSVPWord[] = [];
  let lastSentenceIndex = -1;
  let lastParagraphIndex = -1;

  for (let i = 0; i < extractedWords.length; i++) {
    const word = extractedWords[i];
    const orpIndex = calculateORP(word.text);
    const parts = splitWordByORP(word.text, orpIndex);
    const displayDuration = calculateWordTime(word.text, wpm);
    const punctuationType = detectPunctuationType(word.text);
    const isSentenceEnd = /[.!?]$/.test(word.text);
    const isParagraphEnd = i < extractedWords.length - 1 &&
      extractedWords[i + 1].paragraphIndex !== word.paragraphIndex;

    // Track sentence/paragraph changes
    if (word.sentenceIndex !== lastSentenceIndex) {
      lastSentenceIndex = word.sentenceIndex;
    }
    if (word.paragraphIndex !== lastParagraphIndex) {
      lastParagraphIndex = word.paragraphIndex;
    }

    const rsvpWord: RSVPWord = {
      text: word.text,
      index: i,
      originalWord: word,
      displayDuration,
      orpIndex,
      prefix: parts.before,
      orp: parts.orp,
      suffix: parts.after,
      isSentenceEnd,
      isParagraphEnd,
      hasPunctuation: !!punctuationType,
      punctuationType,
      length: word.text.length,
      sourcePosition: {
        pageNumber: word.pageNumber,
        lineNumber: 0, // Not tracked in extraction
      },
    };

    rsvpWords.push(rsvpWord);
  }

  return rsvpWords;
}
