/**
 * Text Tokenization Module for RSVP Display
 *
 * This module handles the parsing and tokenization of text for
 * Rapid Serial Visual Presentation (RSVP) reading systems.
 * It processes text into individual words while preserving
 * metadata about punctuation, equations, and paragraph structure.
 */

/**
 * Represents a tokenized word with metadata for RSVP display
 */
export interface TokenizedWord {
  /** The word text including any attached punctuation */
  text: string;
  /** Whether this token represents a mathematical equation or formula */
  isEquation: boolean;
  /** Whether this word starts a new paragraph */
  isParagraphStart: boolean;
  /** Whether the word has trailing punctuation */
  hasTrailingPunctuation: boolean;
  /** The type of punctuation following this word */
  punctuationType: "sentence" | "clause" | "none";
}

/**
 * Regular expressions for detecting various patterns
 */

// LaTeX inline math: $...$ or \(...\)
const LATEX_INLINE_REGEX = /\$[^$]+\$|\\\([^)]+\\\)/;

// LaTeX display math: $$...$$ or \[...\]
const LATEX_DISPLAY_REGEX = /\$\$[^$]+\$\$|\\\[[^\]]+\\\]/;

// Common math symbols and operators
const MATH_SYMBOLS_REGEX =
  /[+\-*/=<>^√∑∏∫∂∇∆∞≈≠≤≥±×÷∈∉⊂⊃∪∩∧∨¬∀∃αβγδεζηθικλμνξπρστυφχψω]/;

// Mathematical function names
const MATH_FUNCTIONS_REGEX =
  /\b(sin|cos|tan|cot|sec|csc|log|ln|exp|sqrt|lim|sum|prod|int|diff|max|min)\b/i;

// Numbers with mathematical notation (fractions, exponents, etc.)
// Matches: 2^3, x^{10}, 2_1, 1/2, 1.5e10, etc.
const MATH_NOTATION_REGEX = /[\w]+[\^_]\{?[\w]+\}?|\d+\/\d+|\d+\.\d+e[+-]?\d+/;

// Sentence-ending punctuation
const SENTENCE_PUNCTUATION_REGEX = /[.!?]+$/;

// Clause punctuation (comma, semicolon, colon)
const CLAUSE_PUNCTUATION_REGEX = /[,;:]+$/;

// Any trailing punctuation
const TRAILING_PUNCTUATION_REGEX =
  /[.,;:!?"'"\u2018\u2019\u201C\u201D\u00AB\u00BB)\]}>…\-\u2013\u2014]+$/;

// Paragraph boundaries (multiple newlines or specific markers) - reserved for future use
const _PARAGRAPH_BOUNDARY_REGEX = /\n\s*\n|\r\n\s*\r\n/;

// Hyphenated word detection
const HYPHENATED_WORD_REGEX = /\w+-\w+/;

/**
 * Check if a token represents a mathematical equation or formula
 *
 * @param text - The text to check
 * @returns true if the text appears to be an equation
 */
export function isEquation(text: string): boolean {
  // Check for LaTeX patterns
  if (LATEX_INLINE_REGEX.test(text) || LATEX_DISPLAY_REGEX.test(text)) {
    return true;
  }

  // Check for math function names
  if (MATH_FUNCTIONS_REGEX.test(text)) {
    return true;
  }

  // Check for mathematical notation
  if (MATH_NOTATION_REGEX.test(text)) {
    return true;
  }

  // Check for presence of math symbols
  // Only consider it an equation if there are multiple math symbols
  // or a mix of numbers and operators
  const mathSymbolMatches = text.match(MATH_SYMBOLS_REGEX);
  if (mathSymbolMatches) {
    // If it contains = sign with numbers/variables on both sides, it's an equation
    if (/\S+\s*=\s*\S+/.test(text)) {
      return true;
    }
    // If it has multiple math symbols, likely an equation
    const symbolCount = (text.match(new RegExp(MATH_SYMBOLS_REGEX, "g")) || [])
      .length;
    if (symbolCount >= 2) {
      return true;
    }
  }

  return false;
}

/**
 * Determine the punctuation type for a word
 *
 * @param text - The word text to analyze
 * @returns The punctuation type
 */
export function getPunctuationType(
  text: string
): "sentence" | "clause" | "none" {
  if (SENTENCE_PUNCTUATION_REGEX.test(text)) {
    return "sentence";
  }
  if (CLAUSE_PUNCTUATION_REGEX.test(text)) {
    return "clause";
  }
  return "none";
}

/**
 * Check if a word has trailing punctuation
 *
 * @param text - The word text to check
 * @returns true if the word has trailing punctuation
 */
export function hasTrailingPunctuation(text: string): boolean {
  return TRAILING_PUNCTUATION_REGEX.test(text);
}

/**
 * Normalize whitespace in text
 * - Collapse multiple spaces into single space
 * - Preserve paragraph boundaries (double newlines)
 * - Trim leading and trailing whitespace
 *
 * @param text - The text to normalize
 * @returns Normalized text
 */
export function normalizeWhitespace(text: string): string {
  // Replace tabs and other whitespace with spaces
  let normalized = text.replace(/[\t\f\v]/g, " ");

  // Normalize different newline styles to \n
  normalized = normalized.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  // Preserve paragraph boundaries by using a placeholder
  const paragraphPlaceholder = "\u0000PARA\u0000";
  normalized = normalized.replace(/\n\s*\n/g, paragraphPlaceholder);

  // Collapse multiple spaces into single space
  normalized = normalized.replace(/ +/g, " ");

  // Collapse multiple single newlines into space (within paragraphs)
  normalized = normalized.replace(/\n/g, " ");

  // Restore paragraph boundaries (and collapse any surrounding spaces)
  normalized = normalized.replace(
    new RegExp(` *${paragraphPlaceholder} *`, "g"),
    "\n\n"
  );

  // Trim
  normalized = normalized.trim();

  return normalized;
}

/**
 * Split text into raw tokens (words and equations)
 *
 * @param text - The text to split
 * @returns Array of token strings with paragraph markers
 */
function splitIntoRawTokens(
  text: string
): Array<{ token: string; isParagraphStart: boolean }> {
  const normalized = normalizeWhitespace(text);
  const tokens: Array<{ token: string; isParagraphStart: boolean }> = [];

  // Split by paragraph boundaries first
  const paragraphs = normalized.split(/\n\n+/);

  paragraphs.forEach((paragraph, paragraphIndex) => {
    if (!paragraph.trim()) {
      return;
    }

    // Split paragraph into words
    const words = paragraph.split(/\s+/).filter((word) => word.length > 0);

    words.forEach((word, wordIndex) => {
      tokens.push({
        token: word,
        isParagraphStart: paragraphIndex > 0 && wordIndex === 0,
      });
    });
  });

  // Mark first token as paragraph start if it exists
  if (tokens.length > 0 && !tokens[0].isParagraphStart) {
    tokens[0].isParagraphStart = true;
  }

  return tokens;
}

/**
 * Handle hyphenated words by optionally splitting them
 *
 * @param word - The word to check
 * @param splitHyphens - Whether to split hyphenated words
 * @returns Array of words (may be single element if not hyphenated or not splitting)
 */
export function handleHyphenation(
  word: string,
  splitHyphens: boolean = false
): string[] {
  if (!splitHyphens) {
    return [word];
  }

  // Check if it's a hyphenated compound word (not just a dash)
  if (HYPHENATED_WORD_REGEX.test(word)) {
    // Split on hyphens but preserve trailing punctuation on last part
    const parts = word.split(/-/);
    return parts.filter((part) => part.length > 0);
  }

  return [word];
}

/**
 * Options for tokenization
 */
export interface TokenizeOptions {
  /** Whether to split hyphenated words into separate tokens */
  splitHyphens?: boolean;
  /** Whether to detect and mark equations */
  detectEquations?: boolean;
}

/**
 * Tokenize text into words for RSVP display
 *
 * This function processes text into individual tokens suitable for
 * RSVP (Rapid Serial Visual Presentation) display. It handles:
 * - Punctuation attached to words
 * - Detection and marking of equations (LaTeX patterns, math symbols)
 * - Hyphenation
 * - Whitespace normalization
 * - Paragraph detection
 *
 * @param text - The text to tokenize
 * @param options - Tokenization options
 * @returns Array of tokenized words with metadata
 */
export function tokenize(
  text: string,
  options: TokenizeOptions = {}
): TokenizedWord[] {
  const { splitHyphens = false, detectEquations = true } = options;

  if (!text || text.trim().length === 0) {
    return [];
  }

  const rawTokens = splitIntoRawTokens(text);
  const result: TokenizedWord[] = [];

  rawTokens.forEach((rawToken, _index) => {
    const words = handleHyphenation(rawToken.token, splitHyphens);

    words.forEach((word, wordIndex) => {
      const tokenizedWord: TokenizedWord = {
        text: word,
        isEquation: detectEquations ? isEquation(word) : false,
        isParagraphStart: rawToken.isParagraphStart && wordIndex === 0,
        hasTrailingPunctuation: hasTrailingPunctuation(word),
        punctuationType: getPunctuationType(word),
      };

      result.push(tokenizedWord);
    });
  });

  return result;
}

/**
 * Extract equations from text as separate entities
 * Useful when equations need special handling in display
 *
 * @param text - The text to extract equations from
 * @returns Object with equations and remaining text
 */
export function extractEquations(text: string): {
  equations: string[];
  textWithoutEquations: string;
} {
  const equations: string[] = [];
  let remaining = text;

  // Extract display math ($$...$$ or \[...\])
  const displayMathRegex = /\$\$[^$]+\$\$|\\\[[^\]]+\\\]/g;
  let match;
  while ((match = displayMathRegex.exec(remaining)) !== null) {
    equations.push(match[0]);
  }
  remaining = remaining.replace(displayMathRegex, " ");

  // Extract inline math ($...$ or \(...\))
  const inlineMathRegex = /\$[^$]+\$|\\\([^)]+\\\)/g;
  while ((match = inlineMathRegex.exec(remaining)) !== null) {
    equations.push(match[0]);
  }
  remaining = remaining.replace(inlineMathRegex, " ");

  // Normalize whitespace in remaining text
  remaining = normalizeWhitespace(remaining);

  return {
    equations,
    textWithoutEquations: remaining,
  };
}

/**
 * Get word count from text
 *
 * @param text - The text to count words in
 * @returns Number of words
 */
export function getWordCount(text: string): number {
  return tokenize(text).length;
}

/**
 * Estimate reading time based on word count and WPM
 *
 * @param text - The text to estimate reading time for
 * @param wpm - Words per minute (default: 250)
 * @returns Estimated reading time in seconds
 */
export function estimateReadingTime(text: string, wpm: number = 250): number {
  const wordCount = getWordCount(text);
  return Math.ceil((wordCount / wpm) * 60);
}
