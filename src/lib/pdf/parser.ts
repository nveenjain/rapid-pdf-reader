/**
 * PDF Parser Utilities
 * Provides multi-column layout detection and reading order sorting for research papers.
 */

import type { ExtractedWord, BoundingBox, Sentence } from '@/types';

/**
 * Configuration for column detection
 */
export interface ColumnDetectionConfig {
  /** Minimum gap width (in PDF points) to consider as column separator */
  minColumnGap?: number;
  /** Minimum number of words in a column to be considered valid */
  minWordsPerColumn?: number;
  /** Maximum number of columns to detect */
  maxColumns?: number;
}

/**
 * Default column detection configuration
 */
const DEFAULT_COLUMN_CONFIG: Required<ColumnDetectionConfig> = {
  minColumnGap: 20,
  minWordsPerColumn: 5,
  maxColumns: 4,
};

/**
 * Detect and sort words by reading order.
 * Handles multi-column layouts commonly found in research papers.
 *
 * Algorithm:
 * 1. Group words by page
 * 2. Detect columns on each page
 * 3. Sort words within each column top-to-bottom
 * 4. Process columns left-to-right
 *
 * @param words - Array of extracted words with bounding boxes
 * @param config - Optional column detection configuration
 * @returns Words sorted in reading order
 *
 * @example
 * ```typescript
 * const extractedWords = await extractWordsFromPDF(pdfDocument);
 * const sortedWords = sortByReadingOrder(extractedWords);
 * ```
 */
export function sortByReadingOrder(
  words: ExtractedWord[],
  config: ColumnDetectionConfig = {}
): ExtractedWord[] {
  if (!words || words.length === 0) {
    return [];
  }

  const mergedConfig = { ...DEFAULT_COLUMN_CONFIG, ...config };

  // Group words by page
  const wordsByPage = groupWordsByPage(words);
  const sortedWords: ExtractedWord[] = [];

  // Process each page
  for (const pageWords of wordsByPage.values()) {
    // Detect columns for this page
    const columns = detectColumns(pageWords, mergedConfig);

    if (columns.length <= 1) {
      // Single column: simple top-to-bottom, left-to-right sort
      const sorted = sortWordsSimple(pageWords);
      sortedWords.push(...sorted);
    } else {
      // Multi-column: sort within each column, then process columns left-to-right
      const sorted = sortWordsMultiColumn(pageWords, columns);
      sortedWords.push(...sorted);
    }
  }

  return sortedWords;
}

/**
 * Detect column boundaries from word positions.
 * Uses gap analysis to find vertical separators between columns.
 *
 * @param words - Array of extracted words from a single page
 * @param config - Column detection configuration
 * @returns Array of bounding boxes representing column boundaries
 *
 * @example
 * ```typescript
 * const pageWords = words.filter(w => w.pageNumber === 1);
 * const columns = detectColumns(pageWords);
 * console.log(`Found ${columns.length} columns`);
 * ```
 */
export function detectColumns(
  words: ExtractedWord[],
  config: ColumnDetectionConfig = {}
): BoundingBox[] {
  if (!words || words.length === 0) {
    return [];
  }

  const mergedConfig = { ...DEFAULT_COLUMN_CONFIG, ...config };

  // Get page bounds
  const minX = Math.min(...words.map((w) => w.boundingBox.x));
  const maxX = Math.max(...words.map((w) => w.boundingBox.x + w.boundingBox.width));
  const minY = Math.min(...words.map((w) => w.boundingBox.y));
  const maxY = Math.max(...words.map((w) => w.boundingBox.y + w.boundingBox.height));

  // Find vertical gaps (potential column separators)
  const gaps = findVerticalGaps(words, mergedConfig.minColumnGap);

  if (gaps.length === 0) {
    // No significant gaps found - single column
    return [
      {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
      },
    ];
  }

  // Limit number of columns
  const significantGaps = gaps.slice(0, mergedConfig.maxColumns - 1);

  // Create column boundaries
  const columns: BoundingBox[] = [];
  let currentX = minX;

  for (const gap of significantGaps) {
    columns.push({
      x: currentX,
      y: minY,
      width: gap.start - currentX,
      height: maxY - minY,
    });
    currentX = gap.end;
  }

  // Add final column
  columns.push({
    x: currentX,
    y: minY,
    width: maxX - currentX,
    height: maxY - minY,
  });

  // Filter out columns with too few words
  return columns.filter((col) => {
    const colWords = words.filter((w) => isWordInColumn(w, col));
    return colWords.length >= mergedConfig.minWordsPerColumn;
  });
}

/**
 * Group words into sentences based on punctuation and position.
 *
 * @param words - Array of extracted words in reading order
 * @returns Array of sentences with word indices
 *
 * @example
 * ```typescript
 * const sortedWords = sortByReadingOrder(words);
 * const sentences = groupIntoSentences(sortedWords);
 * ```
 */
export function groupIntoSentences(words: ExtractedWord[]): Sentence[] {
  if (!words || words.length === 0) {
    return [];
  }

  const sentences: Sentence[] = [];
  let currentSentenceStart = 0;
  let currentPageNumber = words[0].pageNumber;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const isSentenceEnd = isSentenceEndingWord(word.text);
    const isLastWord = i === words.length - 1;
    const isPageChange = word.pageNumber !== currentPageNumber;

    // End sentence on sentence-ending punctuation, last word, or page change
    if (isSentenceEnd || isLastWord || isPageChange) {
      // If page change, don't include this word in current sentence
      const endIndex = isPageChange && !isSentenceEnd ? i - 1 : i;

      if (endIndex >= currentSentenceStart) {
        const sentenceWords = words.slice(currentSentenceStart, endIndex + 1);
        const sentenceText = sentenceWords.map((w) => w.text).join(' ');

        sentences.push({
          index: sentences.length,
          startWordIndex: currentSentenceStart,
          endWordIndex: endIndex,
          pageNumber: words[currentSentenceStart].pageNumber,
          text: sentenceText,
          boundingBox: calculateBoundingBox(sentenceWords.map((w) => w.boundingBox)),
        });
      }

      currentSentenceStart = isPageChange && !isSentenceEnd ? i : i + 1;
      currentPageNumber = word.pageNumber;
    }
  }

  return sentences;
}

/**
 * Detect if text represents a mathematical equation.
 * Checks for LaTeX patterns, math symbols, and common equation markers.
 *
 * @param text - The text to analyze
 * @returns True if the text appears to be an equation
 *
 * @example
 * ```typescript
 * isEquation("E = mc^2"); // true
 * isEquation("The quick brown fox"); // false
 * isEquation("\\frac{1}{2}"); // true
 * ```
 */
export function isEquation(text: string): boolean {
  if (!text || text.trim().length === 0) {
    return false;
  }

  // LaTeX command patterns
  const latexPatterns = [
    /\\(frac|sqrt|sum|int|prod|lim|partial|nabla|infty)\b/,
    /\\(alpha|beta|gamma|delta|theta|lambda|sigma|omega|pi)\b/i,
    /\\(begin|end)\{(equation|align|matrix|cases)\}/,
    /\$[^$]+\$/,
    /\\\[[\s\S]*\\\]/,
    /\\\([\s\S]*\\\)/,
  ];

  // Mathematical operator patterns
  const mathPatterns = [
    /[=+\-*/^]{2,}/, // Multiple operators
    /\d+\s*[=<>]\s*\d+/, // Comparisons
    /\^\{?\d+\}?/, // Exponents
    /_\{?[a-zA-Z0-9]+\}?/, // Subscripts
    /\([^)]*[+\-*/^][^)]*\)/, // Parenthetical expressions with operators
  ];

  // Mathematical symbols
  const mathSymbols = [
    '\u2208', // element of
    '\u2209', // not element of
    '\u2211', // sum
    '\u220F', // product
    '\u222B', // integral
    '\u221E', // infinity
    '\u2202', // partial derivative
    '\u2207', // nabla
    '\u00B1', // plus-minus
    '\u2264', // less than or equal
    '\u2265', // greater than or equal
    '\u2260', // not equal
    '\u2248', // approximately equal
    '\u221A', // square root
    '\u03C0', // pi
    '\u03B1', // alpha
    '\u03B2', // beta
    '\u03B3', // gamma
    '\u03B4', // delta
    '\u03B8', // theta
    '\u03BB', // lambda
    '\u03C3', // sigma
    '\u03C9', // omega
  ];

  // Check for LaTeX patterns
  for (const pattern of latexPatterns) {
    if (pattern.test(text)) {
      return true;
    }
  }

  // Check for math patterns
  for (const pattern of mathPatterns) {
    if (pattern.test(text)) {
      return true;
    }
  }

  // Check for mathematical symbols
  for (const symbol of mathSymbols) {
    if (text.includes(symbol)) {
      return true;
    }
  }

  // Check for equation-like structure (letter = expression)
  if (/^[A-Za-z]\s*=\s*[^=]+$/.test(text.trim())) {
    return true;
  }

  return false;
}

/**
 * Detect if a word or line is likely a heading/title.
 *
 * @param text - The text to analyze
 * @param fontSize - Optional font size for comparison
 * @param averageFontSize - Optional average font size of document
 * @returns True if the text appears to be a heading
 */
export function isHeading(
  text: string,
  fontSize?: number,
  averageFontSize?: number
): boolean {
  if (!text || text.trim().length === 0) {
    return false;
  }

  const trimmedText = text.trim();

  // Check for numbered headings (e.g., "1. Introduction", "2.1 Methods")
  if (/^\d+(\.\d+)*\.?\s+[A-Z]/.test(trimmedText)) {
    return true;
  }

  // Check for all caps short text (likely a heading)
  if (
    trimmedText.length < 100 &&
    trimmedText === trimmedText.toUpperCase() &&
    /[A-Z]{2,}/.test(trimmedText)
  ) {
    return true;
  }

  // Check for larger font size
  if (fontSize && averageFontSize && fontSize > averageFontSize * 1.2) {
    return true;
  }

  // Common heading keywords
  const headingKeywords = [
    /^(abstract|introduction|background|methods?|results?|discussion|conclusion|references|acknowledgements?|appendix)/i,
  ];

  for (const pattern of headingKeywords) {
    if (pattern.test(trimmedText)) {
      return true;
    }
  }

  return false;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Group words by page number.
 */
function groupWordsByPage(words: ExtractedWord[]): Map<number, ExtractedWord[]> {
  const pageMap = new Map<number, ExtractedWord[]>();

  for (const word of words) {
    const pageWords = pageMap.get(word.pageNumber) || [];
    pageWords.push(word);
    pageMap.set(word.pageNumber, pageWords);
  }

  return pageMap;
}

/**
 * Gap representation for column detection.
 */
interface VerticalGap {
  start: number; // Left edge of gap
  end: number; // Right edge of gap
  width: number; // Gap width
}

/**
 * Find vertical gaps in word positions that may indicate column boundaries.
 */
function findVerticalGaps(words: ExtractedWord[], minGapWidth: number): VerticalGap[] {
  // Sort words by x position
  const sortedByX = [...words].sort((a, b) => a.boundingBox.x - b.boundingBox.x);

  // Collect all horizontal spans
  const spans: Array<{ start: number; end: number }> = sortedByX.map((w) => ({
    start: w.boundingBox.x,
    end: w.boundingBox.x + w.boundingBox.width,
  }));

  // Merge overlapping spans
  const mergedSpans: Array<{ start: number; end: number }> = [];
  let currentSpan = { ...spans[0] };

  for (let i = 1; i < spans.length; i++) {
    if (spans[i].start <= currentSpan.end + minGapWidth / 2) {
      // Overlapping or close - extend current span
      currentSpan.end = Math.max(currentSpan.end, spans[i].end);
    } else {
      // Gap found - save current span and start new one
      mergedSpans.push(currentSpan);
      currentSpan = { ...spans[i] };
    }
  }
  mergedSpans.push(currentSpan);

  // Find gaps between merged spans
  const gaps: VerticalGap[] = [];
  for (let i = 0; i < mergedSpans.length - 1; i++) {
    const gapStart = mergedSpans[i].end;
    const gapEnd = mergedSpans[i + 1].start;
    const gapWidth = gapEnd - gapStart;

    if (gapWidth >= minGapWidth) {
      gaps.push({
        start: gapStart,
        end: gapEnd,
        width: gapWidth,
      });
    }
  }

  // Sort gaps by width (largest first)
  return gaps.sort((a, b) => b.width - a.width);
}

/**
 * Check if a word is within a column boundary.
 */
function isWordInColumn(word: ExtractedWord, column: BoundingBox): boolean {
  const wordCenterX = word.boundingBox.x + word.boundingBox.width / 2;
  return wordCenterX >= column.x && wordCenterX <= column.x + column.width;
}

/**
 * Simple sort for single-column layout (top-to-bottom, left-to-right).
 */
function sortWordsSimple(words: ExtractedWord[]): ExtractedWord[] {
  return [...words].sort((a, b) => {
    // Primary: sort by Y position (top to bottom)
    const yDiff = a.boundingBox.y - b.boundingBox.y;
    if (Math.abs(yDiff) > 5) {
      // 5pt tolerance for same line
      return yDiff;
    }
    // Secondary: sort by X position (left to right)
    return a.boundingBox.x - b.boundingBox.x;
  });
}

/**
 * Sort words in multi-column layout.
 */
function sortWordsMultiColumn(
  words: ExtractedWord[],
  columns: BoundingBox[]
): ExtractedWord[] {
  const result: ExtractedWord[] = [];

  // Sort columns left-to-right
  const sortedColumns = [...columns].sort((a, b) => a.x - b.x);

  // Process each column
  for (const column of sortedColumns) {
    const columnWords = words.filter((w) => isWordInColumn(w, column));
    const sortedColumnWords = sortWordsSimple(columnWords);
    result.push(...sortedColumnWords);
  }

  // Handle any words that didn't fit in columns
  const usedWords = new Set(result);
  const remainingWords = words.filter((w) => !usedWords.has(w));
  if (remainingWords.length > 0) {
    result.push(...sortWordsSimple(remainingWords));
  }

  return result;
}

/**
 * Check if a word ends a sentence.
 */
function isSentenceEndingWord(text: string): boolean {
  if (!text) return false;
  const lastChar = text.trim().slice(-1);
  return ['.', '!', '?'].includes(lastChar);
}

/**
 * Calculate bounding box that encompasses all given boxes.
 */
function calculateBoundingBox(boxes: BoundingBox[]): BoundingBox {
  if (boxes.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.width));
  const maxY = Math.max(...boxes.map((b) => b.y + b.height));

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}
