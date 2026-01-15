/**
 * OCR (Optical Character Recognition) Utilities
 * Provides Tesseract.js wrapper for extracting text from scanned PDF pages.
 */

import Tesseract, { type Worker, type RecognizeResult } from 'tesseract.js';

/**
 * Progress information during OCR processing
 */
export interface OCRProgress {
  /** Current status message (e.g., "recognizing text", "loading language") */
  status: string;
  /** Progress value from 0 to 1 */
  progress: number;
}

/**
 * Result of OCR text extraction
 */
export interface OCRResult {
  /** The extracted text content */
  text: string;
  /** Confidence score from 0 to 100 */
  confidence: number;
}

/**
 * Configuration options for OCR processing
 */
export interface OCROptions {
  /** Language code for OCR (default: 'eng') */
  language?: string;
  /** Worker pool size for parallel processing */
  workerCount?: number;
}

// Singleton worker instance for reuse
let cachedWorker: Worker | null = null;
let cachedLanguage: string | null = null;

/**
 * Get or create a Tesseract worker instance.
 * Reuses existing worker if language matches.
 *
 * @param language - The language code for OCR
 * @returns Promise resolving to a Tesseract worker
 */
async function getWorker(language: string = 'eng'): Promise<Worker> {
  // Reuse existing worker if language matches
  if (cachedWorker && cachedLanguage === language) {
    return cachedWorker;
  }

  // Terminate existing worker if language changed
  if (cachedWorker) {
    await cachedWorker.terminate();
    cachedWorker = null;
    cachedLanguage = null;
  }

  // Create new worker
  const worker = await Tesseract.createWorker(language, 1, {
    logger: () => {
      // Silent logger - progress is handled via recognize callback
    },
  });

  cachedWorker = worker;
  cachedLanguage = language;

  return worker;
}

/**
 * Perform OCR on an image or canvas element.
 * Uses Tesseract.js for text recognition.
 *
 * @param image - The image source (ImageBitmap, HTMLCanvasElement, HTMLImageElement, or data URL)
 * @param onProgress - Optional callback for progress updates
 * @param options - Optional OCR configuration
 * @returns Promise resolving to the OCR result with text and confidence
 *
 * @example
 * ```typescript
 * const canvas = document.createElement('canvas');
 * // ... draw PDF page to canvas ...
 *
 * const result = await performOCR(canvas, (progress) => {
 *   console.log(`OCR ${progress.status}: ${(progress.progress * 100).toFixed(1)}%`);
 * });
 *
 * console.log(result.text);
 * console.log(`Confidence: ${result.confidence}%`);
 * ```
 */
export async function performOCR(
  image: ImageBitmap | HTMLCanvasElement | HTMLImageElement | string,
  onProgress?: (progress: OCRProgress) => void,
  options: OCROptions = {}
): Promise<OCRResult> {
  const { language = 'eng' } = options;

  // Validate input
  if (!image) {
    throw new Error('No image provided for OCR');
  }

  try {
    // Convert ImageBitmap to canvas if needed (Tesseract doesn't support ImageBitmap directly)
    let imageSource: HTMLCanvasElement | HTMLImageElement | string = image as
      | HTMLCanvasElement
      | HTMLImageElement
      | string;

    if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) {
      imageSource = imageBitmapToCanvas(image);
    }

    // Get or create worker
    const worker = await getWorker(language);

    // Perform recognition
    const result: RecognizeResult = await worker.recognize(imageSource, {}, {
      progress: (p: { status?: string; progress?: number }) => {
        if (onProgress && p.status) {
          onProgress({
            status: formatStatus(p.status),
            progress: p.progress ?? 0,
          });
        }
      },
    } as Parameters<Worker['recognize']>[2]);

    return {
      text: result.data.text.trim(),
      confidence: result.data.confidence,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`OCR failed: ${message}`);
  }
}

/**
 * Perform OCR on multiple images in sequence.
 * Useful for processing multiple PDF pages.
 *
 * @param images - Array of images to process
 * @param onProgress - Optional callback for overall progress
 * @param options - Optional OCR configuration
 * @returns Promise resolving to array of OCR results
 */
export async function performBatchOCR(
  images: Array<ImageBitmap | HTMLCanvasElement | HTMLImageElement | string>,
  onProgress?: (progress: OCRProgress & { pageIndex: number; totalPages: number }) => void,
  options: OCROptions = {}
): Promise<OCRResult[]> {
  const results: OCRResult[] = [];
  const totalPages = images.length;

  for (let i = 0; i < images.length; i++) {
    const result = await performOCR(
      images[i],
      (progress) => {
        if (onProgress) {
          onProgress({
            ...progress,
            pageIndex: i,
            totalPages,
            progress: (i + progress.progress) / totalPages,
          });
        }
      },
      options
    );
    results.push(result);
  }

  return results;
}

/**
 * Check if a PDF page needs OCR based on its text content.
 * Returns true if the text content is empty or very sparse.
 *
 * @param textContent - The extracted text content from the PDF
 * @param threshold - Minimum character count to consider text valid (default: 10)
 * @returns True if OCR should be performed on this page
 *
 * @example
 * ```typescript
 * const extractedText = pdfPage.getTextContent();
 * if (needsOCR(extractedText)) {
 *   const canvas = renderPageToCanvas(pdfPage);
 *   const ocrResult = await performOCR(canvas);
 * }
 * ```
 */
export function needsOCR(textContent: string, threshold: number = 10): boolean {
  if (!textContent) {
    return true;
  }

  // Remove whitespace and count actual characters
  const cleanedText = textContent.replace(/\s+/g, '');

  // Check if text is below threshold
  if (cleanedText.length < threshold) {
    return true;
  }

  // Check if text is mostly non-printable or placeholder characters
  const printableChars = cleanedText.replace(/[^\x20-\x7E]/g, '');
  const printableRatio = printableChars.length / cleanedText.length;

  // If less than 50% of characters are printable ASCII, likely needs OCR
  return printableRatio < 0.5;
}

/**
 * Convert an ImageBitmap to a canvas element.
 * Required because Tesseract.js doesn't directly support ImageBitmap.
 *
 * @param bitmap - The ImageBitmap to convert
 * @returns HTMLCanvasElement containing the image
 */
function imageBitmapToCanvas(bitmap: ImageBitmap): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to get 2D canvas context');
  }

  ctx.drawImage(bitmap, 0, 0);
  return canvas;
}

/**
 * Format Tesseract status messages for display.
 *
 * @param status - The raw status string from Tesseract
 * @returns Formatted status string
 */
function formatStatus(status: string): string {
  const statusMap: Record<string, string> = {
    loading: 'Loading OCR engine',
    'loading tesseract core': 'Loading OCR core',
    'initializing tesseract': 'Initializing OCR',
    'initialized tesseract': 'OCR initialized',
    'loading language traineddata': 'Loading language data',
    'loaded language traineddata': 'Language data loaded',
    'initializing api': 'Preparing OCR',
    'initialized api': 'OCR ready',
    'recognizing text': 'Recognizing text',
  };

  return statusMap[status.toLowerCase()] || status;
}

/**
 * Terminate the cached OCR worker to free resources.
 * Call this when OCR processing is complete.
 */
export async function terminateOCRWorker(): Promise<void> {
  if (cachedWorker) {
    await cachedWorker.terminate();
    cachedWorker = null;
    cachedLanguage = null;
  }
}

/**
 * Get supported OCR languages.
 * Note: Additional languages may require downloading language data.
 *
 * @returns Array of commonly supported language codes
 */
export function getSupportedLanguages(): Array<{ code: string; name: string }> {
  return [
    { code: 'eng', name: 'English' },
    { code: 'fra', name: 'French' },
    { code: 'deu', name: 'German' },
    { code: 'spa', name: 'Spanish' },
    { code: 'ita', name: 'Italian' },
    { code: 'por', name: 'Portuguese' },
    { code: 'rus', name: 'Russian' },
    { code: 'jpn', name: 'Japanese' },
    { code: 'chi_sim', name: 'Chinese (Simplified)' },
    { code: 'chi_tra', name: 'Chinese (Traditional)' },
    { code: 'kor', name: 'Korean' },
    { code: 'ara', name: 'Arabic' },
  ];
}
