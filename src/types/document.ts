/**
 * PDF Document Types
 * Types for PDF document representation, extraction, and structure
 */

/**
 * Represents a bounding box for positioning elements on a PDF page
 */
export interface BoundingBox {
  /** X coordinate (left edge) in PDF points */
  x: number;
  /** Y coordinate (top edge) in PDF points */
  y: number;
  /** Width in PDF points */
  width: number;
  /** Height in PDF points */
  height: number;
}

/**
 * Represents a single extracted word from a PDF
 */
export interface ExtractedWord {
  /** The word text content */
  text: string;
  /** Page number where the word appears (1-indexed) */
  pageNumber: number;
  /** Index of the sentence this word belongs to */
  sentenceIndex: number;
  /** Index of the paragraph this word belongs to */
  paragraphIndex: number;
  /** Position and dimensions on the page */
  boundingBox: BoundingBox;
  /** Whether this word is part of a mathematical equation */
  isEquation: boolean;
}

/**
 * Represents a sentence extracted from the PDF
 */
export interface Sentence {
  /** Unique index of the sentence within the document */
  index: number;
  /** Index of the first word in this sentence */
  startWordIndex: number;
  /** Index of the last word in this sentence */
  endWordIndex: number;
  /** Page number where the sentence starts */
  pageNumber: number;
  /** Full text content of the sentence */
  text: string;
  /** Bounding box encompassing the entire sentence */
  boundingBox: BoundingBox;
}

/**
 * Represents a paragraph in the document
 */
export interface Paragraph {
  /** Unique index of the paragraph within the document */
  index: number;
  /** Index of the first sentence in this paragraph */
  startSentenceIndex: number;
  /** Index of the last sentence in this paragraph */
  endSentenceIndex: number;
  /** Page number where the paragraph starts */
  pageNumber: number;
  /** Indentation level (0 = no indent) */
  indentLevel: number;
}

/**
 * Represents a single page of the PDF document
 */
export interface DocumentPage {
  /** Page number (1-indexed) */
  pageNumber: number;
  /** All words extracted from this page */
  words: ExtractedWord[];
  /** All sentences on this page */
  sentences: Sentence[];
  /** Page dimensions and position */
  boundingBox: BoundingBox;
  /** Original page width in PDF points */
  originalWidth: number;
  /** Original page height in PDF points */
  originalHeight: number;
}

/**
 * Represents a complete PDF document with all extracted content
 */
export interface PDFDocument {
  /** Unique identifier (UUID v4) */
  id: string;
  /** SHA-256 hash of the PDF content for deduplication */
  hash: string;
  /** Original filename of the PDF */
  filename: string;
  /** Total number of pages */
  pageCount: number;
  /** Total word count across all pages */
  totalWords: number;
  /** Timestamp when the document was extracted */
  extractedAt: Date;
  /** Whether OCR was used for extraction */
  isOCR: boolean;
  /** File size in bytes */
  fileSize?: number;
  /** Document title from PDF metadata (if available) */
  title?: string;
  /** Document author from PDF metadata (if available) */
  author?: string;
}

/**
 * Complete document data including pages and content
 */
export interface DocumentData {
  /** Document metadata */
  document: PDFDocument;
  /** Array of all pages with their content */
  pages: DocumentPage[];
  /** All words in reading order */
  words: ExtractedWord[];
  /** All sentences in the document */
  sentences: Sentence[];
  /** All paragraphs in the document */
  paragraphs: Paragraph[];
}

/**
 * Document loading state
 */
export type DocumentLoadingState =
  | { status: 'idle' }
  | { status: 'loading'; progress: number; message: string }
  | { status: 'extracting'; progress: number; currentPage: number }
  | { status: 'ready'; document: PDFDocument }
  | { status: 'error'; error: string };

/**
 * Extraction options for PDF processing
 */
export interface ExtractionOptions {
  /** Whether to attempt OCR for scanned documents */
  enableOCR: boolean;
  /** Language hint for OCR (e.g., 'eng', 'fra') */
  ocrLanguage?: string;
  /** Whether to preserve original formatting */
  preserveFormatting: boolean;
  /** Whether to extract equation regions separately */
  detectEquations: boolean;
}

/**
 * Result of a document search operation
 */
export interface DocumentSearchResult {
  /** The word that matched */
  word: ExtractedWord;
  /** Global index of the word in the document */
  wordIndex: number;
  /** Sentence containing the match */
  sentence: Sentence;
  /** Context text around the match */
  context: string;
}
