/**
 * PDF Text Extraction Module
 * Extracts text content from PDF files using pdf.js
 */

import * as pdfjs from 'pdfjs-dist';
import type { TextItem, TextMarkedContent } from 'pdfjs-dist/types/src/display/api';
import type { ExtractedWord, BoundingBox, DocumentPage } from '@/types';

// Configure PDF.js worker
// Note: pdfjs.version returns the installed version (e.g., "4.10.38")
if (typeof window !== 'undefined') {
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
}

/**
 * Text item with position information from PDF.js
 */
interface PositionedTextItem {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontName: string;
}

/**
 * Extract text content from a PDF file
 * @param file - The PDF file to extract text from
 * @returns Promise resolving to array of document pages with extracted words
 */
export async function extractTextFromPDF(file: File): Promise<{
  pages: DocumentPage[];
  totalWords: number;
  pageCount: number;
}> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

  const pages: DocumentPage[] = [];
  let totalWords = 0;
  let globalSentenceIndex = 0;
  let globalParagraphIndex = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });
    const textContent = await page.getTextContent();

    // Extract positioned text items
    const positionedItems: PositionedTextItem[] = [];

    for (const item of textContent.items) {
      if (isTextItem(item)) {
        const transform = item.transform;
        // PDF Y coordinate is at text baseline from bottom of page
        // We need to flip and adjust for text height to get top of text box
        const textHeight = item.height || 12; // Default height if not available
        positionedItems.push({
          text: item.str,
          x: transform[4],
          y: viewport.height - transform[5] - textHeight, // Flip Y and adjust for text height
          width: item.width,
          height: textHeight,
          fontName: item.fontName,
        });
      }
    }

    // Group items into lines based on Y position
    const lines = groupIntoLines(positionedItems);

    // Extract words from lines
    const extractedWords: ExtractedWord[] = [];
    let lastY = -1;

    for (const line of lines) {
      // Detect paragraph breaks (significant Y gap)
      if (lastY !== -1 && Math.abs(line[0].y - lastY) > 20) {
        globalParagraphIndex++;
      }

      // Process each text item in the line
      for (const item of line) {
        // Split text into words
        const words = item.text.trim().split(/\s+/).filter(w => w.length > 0);

        for (const word of words) {
          const isSentenceEnd = /[.!?]$/.test(word);

          const extractedWord: ExtractedWord = {
            text: word,
            pageNumber: pageNum,
            sentenceIndex: globalSentenceIndex,
            paragraphIndex: globalParagraphIndex,
            boundingBox: {
              x: item.x,
              y: item.y,
              width: item.width / Math.max(words.length, 1),
              height: item.height,
            },
            isEquation: isLikelyEquation(word),
          };

          extractedWords.push(extractedWord);
          totalWords++;

          if (isSentenceEnd) {
            globalSentenceIndex++;
          }
        }
      }

      lastY = line[0].y;
    }

    // Calculate page bounding box
    const pageBoundingBox: BoundingBox = {
      x: 0,
      y: 0,
      width: viewport.width,
      height: viewport.height,
    };

    pages.push({
      pageNumber: pageNum,
      words: extractedWords,
      sentences: [], // Will be populated by parser
      boundingBox: pageBoundingBox,
      originalWidth: viewport.width,
      originalHeight: viewport.height,
    });
  }

  return {
    pages,
    totalWords,
    pageCount: pdf.numPages,
  };
}

/**
 * Type guard to check if an item is a TextItem
 */
function isTextItem(item: TextItem | TextMarkedContent): item is TextItem {
  return 'str' in item && typeof item.str === 'string';
}

/**
 * Group positioned text items into lines based on Y position
 */
function groupIntoLines(items: PositionedTextItem[]): PositionedTextItem[][] {
  if (items.length === 0) return [];

  // Sort by Y position (top to bottom), then X (left to right)
  const sorted = [...items].sort((a, b) => {
    const yDiff = a.y - b.y;
    if (Math.abs(yDiff) > 5) return yDiff; // 5pt tolerance for same line
    return a.x - b.x;
  });

  const lines: PositionedTextItem[][] = [];
  let currentLine: PositionedTextItem[] = [sorted[0]];
  let currentY = sorted[0].y;

  for (let i = 1; i < sorted.length; i++) {
    const item = sorted[i];
    if (Math.abs(item.y - currentY) <= 5) {
      // Same line
      currentLine.push(item);
    } else {
      // New line
      // Sort current line by X before saving
      currentLine.sort((a, b) => a.x - b.x);
      lines.push(currentLine);
      currentLine = [item];
      currentY = item.y;
    }
  }

  // Don't forget the last line
  currentLine.sort((a, b) => a.x - b.x);
  lines.push(currentLine);

  return lines;
}

/**
 * Check if a word is likely a mathematical equation
 */
function isLikelyEquation(word: string): boolean {
  // LaTeX patterns
  if (/\$[^$]+\$|\\\([^)]+\\\)/.test(word)) return true;

  // Mathematical symbols
  if (/[∑∏∫∂∇∆∞≈≠≤≥±×÷∈∉⊂⊃∪∩αβγδεζηθικλμνξπρστυφχψω]/.test(word)) return true;

  // Equation-like pattern (letter = expression)
  if (/^[A-Za-z]\s*=\s*[^=]+$/.test(word)) return true;

  // Math notation
  if (/[\w]+[\^_]\{?[\w]+\}?/.test(word)) return true;

  return false;
}

/**
 * Get all text from a PDF as a single string
 */
export async function getFullTextFromPDF(file: File): Promise<string> {
  const { pages } = await extractTextFromPDF(file);

  return pages
    .map(page => page.words.map(w => w.text).join(' '))
    .join('\n\n');
}
